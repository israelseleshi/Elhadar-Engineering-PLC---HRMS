<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\ReinstateEmployeeRequest;
use App\Http\Requests\StoreSeparationRequest;
use App\Models\AuditLog;
use App\Models\Department;
use App\Models\Employee;
use App\Models\LeaveBalance;
use App\Models\Separation;
use App\Models\Workplace;
use App\Services\AnnualLeaveCalculationService;
use App\Services\EthiopianCalendarService;
use App\Services\ProbationCalculationService;
use App\Services\SeveranceCalculationService;
use App\Support\TableFilter;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class SeparationController extends Controller
{
    public function __construct(
        protected SeveranceCalculationService $severanceService,
        protected AnnualLeaveCalculationService $leaveService,
        protected ProbationCalculationService $probationService
    ) {}

    /**
     * Display the employee separations roster and severance ledger.
     */
    public function index(Request $request): Response
    {
        $query = Separation::with([
            'employee.department',
            'employee.currentSalary',
            'reinstatedBy:id,name',
        ]);

        if ($search = $request->input('search')) {
            $query->whereHas('employee', function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                    ->orWhere('file_no', 'like', "%{$search}%");
            });
        }

        if ($departmentIds = TableFilter::values($request, 'department_id')) {
            $query->whereHas('employee', function ($q) use ($departmentIds) {
                $q->whereIn('department_id', $departmentIds);
            });
        }

        if ($types = TableFilter::values($request, 'separation_type')) {
            $query->whereIn('separation_type', $types);
        }

        $paymentStatuses = TableFilter::values($request, 'payment_status');
        if ($paymentStatuses !== []) {
            $paid = in_array('paid', $paymentStatuses, true);
            $unpaid = in_array('unpaid', $paymentStatuses, true);

            if ($paid !== $unpaid) {
                $query->where('severance_paid', $paid);
            }
        }

        $employeeSort = static fn (string $column): \Closure => static function ($builder, string $direction) use ($column): void {
            $builder->orderBy(
                Employee::select($column)->whereColumn('employees.id', 'separations.employee_id')->limit(1),
                $direction
            );
        };

        TableFilter::applySort($query, $request, [
            'file_no' => $employeeSort('file_no'),
            'full_name' => $employeeSort('full_name'),
            'department_id' => $employeeSort('department_id'),
            'separation_type' => 'separation_type',
            'effective_date' => 'effective_date',
            'payment_status' => 'severance_paid',
        ], 'effective_date', 'desc');

        $separations = $query->paginate(15)->withQueryString();

        $activeSeparationsQuery = Separation::notRescinded();

        $stats = [
            'total_separations' => (clone $activeSeparationsQuery)->count(),
            'total_severance_paid' => (float) (clone $activeSeparationsQuery)->where('severance_paid', true)->sum('severance_amount'),
            'pending_severance_liability' => (float) (clone $activeSeparationsQuery)->where('severance_paid', false)->sum('severance_amount'),
            'total_leave_paid' => (float) (clone $activeSeparationsQuery)->where('severance_paid', true)->sum('leave_payout_amount'),
            'pending_leave_liability' => (float) (clone $activeSeparationsQuery)->where('severance_paid', false)->sum('leave_payout_amount'),
        ];

        $activeEmployees = Employee::active()
            ->with(['currentSalary', 'currentLeaveBalance'])
            ->orderBy('file_no')
            ->get(['id', 'file_no', 'full_name', 'employment_date']);

        return Inertia::render('Separations/Index', [
            'separations' => $separations,
            'filters' => $request->only(['search', 'separation_type', 'department_id', 'payment_status', 'sort_by', 'sort_direction']),
            'stats' => $stats,
            'activeEmployees' => $activeEmployees,
            'separationTypes' => [
                'Resignation',
                'Termination_Without_Cause',
                'Termination_With_Cause',
                'Layoff',
                'Retirement',
                'Probation_Failed',
                'Contract_Expired',
            ],
            'departments' => Department::active()->orderBy('name')->get(['id', 'name']),
            'workplaces' => Workplace::selectableOptions(),
        ]);
    }

    /**
     * Preview statutory severance and unused leave calculation for an employee prior to submission.
     */
    public function calculate(Employee $employee, Request $request): JsonResponse
    {
        $dateStr = $request->input('effective_date', now()->toDateString());
        $separationDate = Carbon::parse($dateStr);

        $calculation = $this->severanceService->calculateSeverance($employee, $separationDate);
        $leaveCalculation = $this->leaveService->calculateSeparationLeavePayout($employee, $separationDate);

        $isEligible = in_array($request->input('separation_type'), [
            'Termination_Without_Cause',
            'Layoff',
            'Retirement',
        ], true);

        $severanceAmount = $isEligible ? $calculation['final_payout'] : 0.00;
        $leavePayout = $leaveCalculation['leave_payout'];

        $calculation['unused_leave_days'] = $leaveCalculation['unused_leave_days'];
        $calculation['daily_rate'] = $leaveCalculation['daily_rate'];
        $calculation['leave_payout'] = $leavePayout;
        $calculation['leave_payout_amount'] = $leavePayout;
        $calculation['severance_amount'] = $severanceAmount;
        $calculation['total_settlement'] = round($severanceAmount + $leavePayout, 2);

        return response()->json($calculation);
    }

    /**
     * Record an employee separation, statutory severance, and wages in lieu of unused annual leave.
     */
    public function store(StoreSeparationRequest $request): RedirectResponse
    {
        $employee = Employee::with(['currentSalary', 'currentLeaveBalance', 'user'])
            ->findOrFail($request->validated('employee_id'));
        $effectiveDate = Carbon::parse($request->validated('effective_date'));

        $calculation = $this->severanceService->calculateSeverance($employee, $effectiveDate);
        $leaveCalculation = $this->leaveService->calculateSeparationLeavePayout($employee, $effectiveDate);

        $isEligible = in_array($request->validated('separation_type'), [
            'Termination_Without_Cause',
            'Layoff',
            'Retirement',
        ], true);

        $severanceAmount = $isEligible ? $calculation['final_payout'] : 0.00;
        $leavePayout = $leaveCalculation['leave_payout'];
        $priorStatus = $employee->status;
        $termDateEc = EthiopianCalendarService::toEthiopian($effectiveDate)['formatted'];

        DB::transaction(function () use ($employee, $request, $effectiveDate, $termDateEc, $calculation, $leaveCalculation, $severanceAmount, $leavePayout, $priorStatus) {
            $separation = Separation::create([
                'employee_id' => $employee->id,
                'prior_employee_status' => $priorStatus,
                'separation_type' => $request->validated('separation_type'),
                'effective_date' => $effectiveDate->toDateString(),
                'termination_date_ec' => $termDateEc,
                'reason' => $request->validated('reason'),
                'basic_salary_at_separation' => $calculation['basic_salary'],
                'completed_years_service' => $calculation['years_service'],
                'severance_amount' => $severanceAmount,
                'unused_leave_days' => $leaveCalculation['unused_leave_days'],
                'leave_payout_amount' => $leavePayout,
                'severance_paid' => $request->boolean('severance_paid'),
            ]);

            $employee->update(['status' => 'Separated']);

            if ($employee->user) {
                $employee->user->update(['is_active' => false]);
            }

            AuditLog::create([
                'user_id' => auth()->id(),
                'action' => 'EMPLOYEE_SEPARATED',
                'auditable_type' => Employee::class,
                'auditable_id' => $employee->id,
                'old_values' => ['status' => $priorStatus],
                'new_values' => [
                    'status' => 'Separated',
                    'separation_id' => $separation->id,
                    'separation_type' => $separation->separation_type,
                    'effective_date' => $effectiveDate->toDateString(),
                    'severance_amount' => $severanceAmount,
                    'leave_payout_amount' => $leavePayout,
                ],
                'ip_address' => request()->ip(),
                'user_agent' => request()->userAgent(),
            ]);
        });

        return back()->with('success', "Separation recorded for {$employee->full_name} ({$employee->file_no}).");
    }

    /**
     * Reinstate or rehire a separated employee while preserving the historical separation ledger.
     */
    public function reinstate(ReinstateEmployeeRequest $request, Employee $employee): RedirectResponse
    {
        if ($employee->status !== 'Separated') {
            return back()->with('error', "{$employee->full_name} ({$employee->file_no}) is already active and does not require reinstatement.");
        }

        $validated = $request->validated();
        $mode = $validated['mode'];
        $reason = $validated['reason'];
        $oldValues = [
            'status' => $employee->status,
            'department_id' => $employee->department_id,
            'position' => $employee->position,
            'work_place' => $employee->work_place,
            'rehire_date' => $employee->rehire_date?->toDateString(),
            'continuous_service_date' => $employee->continuous_service_date?->toDateString(),
        ];

        DB::transaction(function () use ($request, $validated, $employee, $mode, $reason, $oldValues) {
            $latestSeparation = $employee->separations()
                ->whereNull('reinstated_at')
                ->latest('effective_date')
                ->latest('id')
                ->first();

            if ($mode === 'rescind') {
                $restoredStatus = $latestSeparation?->prior_employee_status;
                if (! in_array($restoredStatus, ['Probation', 'Permanent', 'Contract'], true)) {
                    $restoredStatus = $employee->contract_type === 'Contract' ? 'Contract' : 'Permanent';
                }

                if ($latestSeparation) {
                    $latestSeparation->update([
                        'reinstated_at' => now(),
                        'reinstatement_type' => 'Rescinded',
                        'reinstatement_effective_date' => now()->toDateString(),
                        'reinstatement_effective_date_ec' => EthiopianCalendarService::toEthiopian(now())['formatted'],
                        'reinstatement_reason' => $reason,
                        'reinstated_by_user_id' => auth()->id(),
                    ]);
                }

                $employee->update([
                    'status' => $restoredStatus,
                ]);
            } else {
                $rehireDate = Carbon::parse($validated['rehire_date']);
                $rehireDateEc = ! empty($validated['rehire_date_ec'])
                    ? trim((string) $validated['rehire_date_ec'])
                    : EthiopianCalendarService::toEthiopian($rehireDate)['formatted'];

                $targetStatus = $validated['status'];
                $employmentType = $validated['employment_type'];
                $bridgeTenure = $request->boolean('bridge_prior_tenure');

                if ($latestSeparation) {
                    $latestSeparation->update([
                        'reinstated_at' => now(),
                        'reinstatement_type' => 'Rehire',
                        'reinstatement_effective_date' => $rehireDate->toDateString(),
                        'reinstatement_effective_date_ec' => $rehireDateEc,
                        'reinstatement_reason' => $reason,
                        'reinstated_by_user_id' => auth()->id(),
                    ]);
                }

                $employeeUpdates = [
                    'status' => $targetStatus,
                    'department_id' => (int) $validated['department_id'],
                    'position' => $validated['position'],
                    'work_place' => $validated['work_place'],
                    'employment_type' => $employmentType,
                    'contract_type' => $validated['contract_type'],
                    'rehire_date' => $rehireDate->toDateString(),
                    'rehire_date_ec' => $rehireDateEc,
                    'continuous_service_date' => $bridgeTenure
                        ? ($employee->employment_date?->toDateString() ?? $rehireDate->toDateString())
                        : $rehireDate->toDateString(),
                ];

                if ($targetStatus === 'Probation') {
                    $employeeUpdates['probation_status'] = 'Pending';
                    $employeeUpdates['probation_end_date'] = $this->probationService
                        ->computeTargetEndDate($rehireDate, $employmentType)
                        ->toDateString();
                    $employeeUpdates['permanent_status_date'] = null;
                    $employeeUpdates['contract_end_date'] = null;
                } elseif ($targetStatus === 'Contract') {
                    $employeeUpdates['probation_status'] = 'Passed';
                    $employeeUpdates['probation_end_date'] = null;
                    $employeeUpdates['permanent_status_date'] = null;
                    $employeeUpdates['contract_end_date'] = $validated['contract_end_date'] ?? null;
                } else {
                    $employeeUpdates['probation_status'] = 'Passed';
                    $employeeUpdates['probation_end_date'] = null;
                    $employeeUpdates['permanent_status_date'] = $rehireDate->toDateString();
                    $employeeUpdates['contract_end_date'] = null;
                }

                $employee->update($employeeUpdates);

                if ($request->boolean('update_salary')) {
                    $basic = (float) $validated['basic_salary'];
                    $resp = (float) ($validated['responsibility_allowance'] ?? 0);
                    $proj = (float) ($validated['project_allowance'] ?? 0);
                    $pos = (float) ($validated['position_allowance'] ?? 0);
                    $trans = (float) ($validated['transport_allowance'] ?? 0);
                    $house = (float) ($validated['house_allowance'] ?? 0);
                    $mobile = (float) ($validated['mobile_allowance'] ?? 0);
                    $totalGross = $basic + $resp + $proj + $pos + $trans + $house + $mobile;

                    $employee->salaries()->where('is_current', true)->update(['is_current' => false]);
                    $employee->salaries()->create([
                        'basic_salary' => $basic,
                        'responsibility_allowance' => $resp,
                        'project_allowance' => $proj,
                        'position_allowance' => $pos,
                        'transport_allowance' => $trans,
                        'house_allowance' => $house,
                        'mobile_allowance' => $mobile,
                        'total_salary' => $totalGross,
                        'pension_employee' => round($basic * 0.07, 2),
                        'pension_company' => round($basic * 0.11, 2),
                        'effective_date' => $rehireDate->toDateString(),
                        'is_current' => true,
                    ]);
                }

                if ($request->boolean('reset_leave_balance', true)) {
                    $freshEmployee = $employee->fresh();
                    $proratedEntitlement = $this->leaveService->calculateAnnualEntitlement($freshEmployee, ! $bridgeTenure);
                    LeaveBalance::updateOrCreate(
                        [
                            'employee_id' => $employee->id,
                            'leave_year' => (int) date('Y'),
                        ],
                        [
                            'entitled_days' => $proratedEntitlement,
                            'carried_over_days' => 0.0,
                            'taken_days' => 0.0,
                            'remaining_days' => $proratedEntitlement,
                        ]
                    );
                }
            }

            if ($request->boolean('reactivate_user', true) && $employee->user) {
                $employee->user->update([
                    'is_active' => true,
                    'name' => $employee->full_name,
                ]);
            }

            AuditLog::create([
                'user_id' => auth()->id(),
                'action' => $mode === 'rescind' ? 'EMPLOYEE_SEPARATION_RESCINDED' : 'EMPLOYEE_REHIRED',
                'auditable_type' => Employee::class,
                'auditable_id' => $employee->id,
                'old_values' => $oldValues,
                'new_values' => array_merge(
                    $employee->fresh()->only([
                        'status',
                        'department_id',
                        'position',
                        'work_place',
                        'rehire_date',
                        'continuous_service_date',
                    ]),
                    [
                        'mode' => $mode,
                        'reason' => $reason,
                        'separation_id' => $latestSeparation?->id,
                    ]
                ),
                'ip_address' => request()->ip(),
                'user_agent' => request()->userAgent(),
            ]);
        });

        $label = $mode === 'rescind' ? 'rescinded and restored' : 'reinstated (rehired)';

        return back()->with('success', "{$employee->full_name} ({$employee->file_no}) successfully {$label}.");
    }

    /**
     * Mark an accrued severance payment as disbursed.
     */
    public function markPaid(Separation $separation): RedirectResponse
    {
        $separation->update(['severance_paid' => true]);

        return back()->with('success', 'Severance payment marked as disbursed.');
    }
}
