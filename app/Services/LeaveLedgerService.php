<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Department;
use App\Models\Employee;
use App\Models\LeaveBalance;
use App\Models\LeaveRequest;
use App\Models\User;
use App\Models\Workplace;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

/**
 * Builds the data for the annual leave ledger and the managerial review dashboard.
 */
class LeaveLedgerService
{
    public function __construct(
        protected AnnualLeaveCalculationService $leaveService
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function indexData(Request $request): array
    {
        $year = (int) date('Y');

        $query = Employee::active()
            ->with(['department', 'currentLeaveBalance']);

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                    ->orWhere('file_no', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('position', 'like', "%{$search}%");
            });
        }

        if ($deptId = $request->input('department_id')) {
            $query->where('department_id', $deptId);
        }

        if ($workPlace = $request->input('work_place')) {
            if ($workPlace === 'Head Office' || $workPlace === 'H.O') {
                $query->whereIn('work_place', ['Head Office', 'H.O']);
            } elseif ($workPlace === 'Project') {
                $query->whereNotIn('work_place', ['Head Office', 'H.O']);
            } else {
                $query->where('work_place', $workPlace);
            }
        }

        if ($status = $request->input('status')) {
            if ($status !== 'Separated' && in_array($status, ['Permanent', 'Probation', 'Contract'], true)) {
                $query->where('status', $status);
            }
        }

        $employees = $query->orderBy('file_no')->paginate(15)->withQueryString();

        // Ensure statutory entitlements, capped carryovers, and balances are accurate
        $employees->getCollection()->transform(function ($emp) {
            $statutory = $this->leaveService->calculateAnnualEntitlement($emp);
            $maxCarryover = $this->leaveService->getMaximumAllowedCarryover($emp);
            $emp->statutory_entitlement = $statutory;
            $emp->max_carryover = $maxCarryover;

            $balance = $emp->currentLeaveBalance;
            if (! $balance) {
                $emp->carried_over_days = 0.0;
                $emp->display_entitlement = $statutory;
                $emp->total_available = $statutory;
                $emp->display_taken = 0.0;
                $emp->display_remaining = $statutory;
            } else {
                $emp->carried_over_days = (float) $balance->carried_over_days;
                $emp->display_entitlement = (float) $balance->entitled_days;
                $emp->total_available = (float) ($balance->entitled_days + $balance->carried_over_days);
                $emp->display_taken = (float) $balance->taken_days;
                $emp->display_remaining = (float) $balance->remaining_days;
            }

            return $emp;
        });

        $stats = [
            'total_leave_liability_days' => (float) LeaveBalance::where('leave_year', $year)
                ->whereHas('employee', fn ($q) => $q->active())
                ->sum('remaining_days'),
            'average_entitlement' => $this->averageEntitlement($year),
            'staff_tracked_count' => Employee::active()->count(),
        ];

        $pendingRequests = LeaveRequest::with(['employee.department', 'handoverEmployee:id,full_name,file_no,position', 'assignedApprover:id,name'])
            ->whereHas('employee', fn ($q) => $q->active())
            ->where('status', 'Pending')
            ->orderBy('created_at')
            ->paginate(10, ['*'], 'pending_page')
            ->withQueryString();

        $recentRequests = LeaveRequest::with(['employee.department', 'handoverEmployee:id,full_name,file_no,position', 'reviewer:id,name', 'assignedApprover:id,name'])
            ->whereHas('employee', fn ($q) => $q->active())
            ->where('status', '!=', 'Pending')
            ->orderByDesc('reviewed_at')
            ->limit(50)
            ->get();

        return [
            'employees' => $employees,
            'filters' => $request->only(['search', 'department_id', 'work_place', 'status']),
            'stats' => $stats,
            'departments' => Department::orderBy('name')->get(['id', 'name']),
            'workplaces' => Workplace::allDistinctNames(),
            'currentYear' => $year,
            'pendingRequests' => $pendingRequests,
            'recentRequests' => $recentRequests,
            'pendingCount' => $pendingRequests->total(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function managerialData(User $user): array
    {
        $employee = $user->employee;
        $scope = $user->getManagerialScope();
        $managerLevel = $employee?->getManagerialLevel() ?? ($user->isHRAdmin() ? 'Executive / HR Admin' : 'Manager');

        $pendingQuery = LeaveRequest::with([
            'employee.department',
            'employee.currentLeaveBalance',
            'handoverEmployee:id,full_name,file_no,position',
            'assignedApprover:id,name',
        ])
            ->whereHas('employee', fn ($q) => $q->active())
            ->where('status', 'Pending');

        $historyQuery = LeaveRequest::with([
            'employee.department',
            'employee.currentLeaveBalance',
            'handoverEmployee:id,full_name,file_no,position',
            'reviewer:id,name',
            'assignedApprover:id,name',
        ])
            ->whereHas('employee', fn ($q) => $q->active())
            ->whereIn('status', ['Approved', 'Rejected', 'Cancelled']);

        // Exclude manager's own requests (they cannot approve their own leave)
        if ($employee) {
            $pendingQuery->where('employee_id', '!=', $employee->id);
            $historyQuery->where('employee_id', '!=', $employee->id);
        }

        // Apply department scope if applicable
        if ($scope === 'department' && $employee?->department_id) {
            $deptId = $employee->department_id;
            $pendingQuery->where(function ($q) use ($deptId, $user) {
                $q->whereHas('employee', fn ($empQ) => $empQ->where('department_id', $deptId))
                    ->orWhere('assigned_to_user_id', $user->id);
            });
            $historyQuery->where(function ($q) use ($deptId, $user) {
                $q->whereHas('employee', fn ($empQ) => $empQ->where('department_id', $deptId))
                    ->orWhere('assigned_to_user_id', $user->id);
            });
        }

        $pendingRequests = $pendingQuery->orderBy('created_at')
            ->paginate(10, ['*'], 'pending_page')
            ->withQueryString();
        $recentReviews = $historyQuery->orderByDesc('reviewed_at')->limit(50)->get();

        $enrichEmployeeBalance = function ($req) {
            if ($req->employee) {
                $statutory = $this->leaveService->calculateAnnualEntitlement($req->employee);
                $req->employee->statutory_entitlement = $statutory;
                $balance = $req->employee->currentLeaveBalance;
                $req->employee->available_annual_days = $balance ? (float) $balance->remaining_days : (float) $statutory;
            }
        };

        $pendingRequests->each($enrichEmployeeBalance);
        $recentReviews->each($enrichEmployeeBalance);

        $year = (int) date('Y');
        $departmentId = $scope === 'department' ? $employee?->department_id : null;

        $approvedCount = LeaveRequest::where('status', 'Approved')
            ->whereYear('reviewed_at', $year)
            ->when($departmentId !== null, function ($q) use ($departmentId) {
                $q->whereHas('employee', fn ($empQ) => $empQ->where('department_id', $departmentId));
            })
            ->count();

        $rejectedCount = LeaveRequest::where('status', 'Rejected')
            ->whereYear('reviewed_at', $year)
            ->when($departmentId !== null, function ($q) use ($departmentId) {
                $q->whereHas('employee', fn ($empQ) => $empQ->where('department_id', $departmentId));
            })
            ->count();

        return [
            'managerInfo' => [
                'name' => $user->name,
                'position' => $employee?->position ?? $user->role,
                'level' => $managerLevel,
                'scope' => $scope,
                'department' => $employee?->department?->name ?? 'All Departments (Company-wide)',
            ],
            'pendingRequests' => $pendingRequests,
            'recentReviews' => $recentReviews,
            'stats' => [
                'pending_count' => $pendingRequests->total(),
                'approved_this_year' => $approvedCount,
                'rejected_this_year' => $rejectedCount,
            ],
        ];
    }

    private function averageEntitlement(int $year): float
    {
        return Cache::remember(
            'leave.average_entitlement.'.$year,
            now()->addMinutes(10),
            function (): float {
                $leaveService = $this->leaveService;
                $total = 0.0;
                $count = 0;

                Employee::active()->lazyById(500)->each(function (Employee $employee) use ($leaveService, &$total, &$count): void {
                    $total += $leaveService->calculateAnnualEntitlement($employee);
                    $count++;
                });

                return $count > 0 ? round($total / $count, 1) : 16.0;
            }
        );
    }
}
