<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\ExecuteImportRequest;
use App\Http\Requests\PreviewImportRequest;
use App\Models\AuditLog;
use App\Models\Employee;
use App\Models\SystemSetting;
use App\Services\EmployeeMasterWorkbookService;
use App\Services\EmployeeRosterPreviewService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ExcelImportExportController extends Controller
{
    public function __construct(
        protected EmployeeMasterWorkbookService $workbookService,
        protected EmployeeRosterPreviewService $previewService,
    ) {}

    /**
     * Display the Excel Import & Reconciliation Center (Consolidated into Staff Directory).
     */
    public function index(): RedirectResponse
    {
        return redirect()->route('employees.index', ['openImport' => 'true']);
    }

    /**
     * Preview and dry-run validate uploaded spreadsheet before committing.
     */
    public function preview(PreviewImportRequest $request): JsonResponse|RedirectResponse
    {
        $payload = $this->previewService->buildPreview($request->file('file')->getRealPath());

        if ($payload === null) {
            return back()->withErrors(['file' => 'Uploaded spreadsheet contains no data rows.']);
        }

        return response()->json($payload);
    }

    /**
     * Commit verified spreadsheet records to database.
     */
    public function execute(ExecuteImportRequest $request): RedirectResponse
    {
        $records = $request->input('records');
        $createdCount = 0;
        $updatedCount = 0;

        DB::transaction(function () use ($records, &$createdCount, &$updatedCount) {
            foreach ($records as $item) {
                $employee = Employee::where('file_no', $item['file_no'])->first();

                if ($employee) {
                    $oldValues = $employee->toArray();
                    $employee->update([
                        'full_name' => $item['full_name'],
                        'department_id' => $item['department_id'],
                        'position' => $item['position'],
                        'work_place' => $item['work_place'],
                        'gender' => $item['gender'],
                    ]);
                    $updatedCount++;

                    AuditLog::create([
                        'user_id' => auth()->id(),
                        'action' => 'IMPORT_UPDATE',
                        'auditable_type' => Employee::class,
                        'auditable_id' => $employee->id,
                        'old_values' => $oldValues,
                        'new_values' => $employee->fresh()->toArray(),
                        'ip_address' => request()->ip(),
                        'user_agent' => request()->userAgent(),
                    ]);
                } else {
                    $employee = Employee::create([
                        'file_no' => $item['file_no'],
                        'full_name' => $item['full_name'],
                        'department_id' => $item['department_id'],
                        'position' => $item['position'],
                        'work_place' => $item['work_place'],
                        'gender' => $item['gender'],
                        'employment_type' => $item['employment_type'] ?? 'Non-Managerial',
                        'contract_type' => $item['contract_type'] ?? 'Permanent',
                        'status' => $item['status'] ?? 'Permanent',
                        'employment_date' => $item['employment_date'] ?? now()->toDateString(),
                        'employment_date_ec' => $item['employment_date_ec'] ?? '2017-01-01',
                    ]);

                    $basic = (float) $item['basic_salary'];
                    $employee->salaries()->create([
                        'basic_salary' => $basic,
                        'total_salary' => $basic,
                        'pension_employee' => round($basic * 0.07, 2),
                        'pension_company' => round($basic * 0.11, 2),
                        'effective_date' => $employee->employment_date,
                        'is_current' => true,
                    ]);

                    $employee->leaveBalances()->create([
                        'leave_year' => (int) date('Y'),
                        'entitled_days' => 16.0,
                        'carried_over_days' => 0.0,
                        'taken_days' => 0.0,
                        'remaining_days' => 16.0,
                    ]);

                    $createdCount++;

                    AuditLog::create([
                        'user_id' => auth()->id(),
                        'action' => 'IMPORT_CREATE',
                        'auditable_type' => Employee::class,
                        'auditable_id' => $employee->id,
                        'old_values' => null,
                        'new_values' => $employee->fresh()->toArray(),
                        'ip_address' => request()->ip(),
                        'user_agent' => request()->userAgent(),
                    ]);
                }
            }
        });

        return redirect()->route('employees.index')->with(
            'success',
            "Reconciliation complete: {$createdCount} new employees registered, {$updatedCount} profiles updated."
        );
    }

    /**
     * Download standard Excel (.xlsx) onboarding template matching Tikemet Active manPower layout.
     */
    public function downloadTemplate(): StreamedResponse
    {
        $spreadsheet = $this->workbookService->buildBlankTemplate();

        return $this->streamSpreadsheet($spreadsheet, 'Elhadar_HRMS_Import_Template.xlsx');
    }

    /**
     * Export 3-sheet HR master roster (.xlsx): Active Manpower, Separated Employees, and New Employees.
     */
    public function export(Request $request): StreamedResponse
    {
        $relations = ['department', 'currentSalary', 'separation', 'trainingRecords'];
        $cutoff = (string) SystemSetting::get('new_hire_cutoff_date', '2026-07-08');

        $activeQuery = Employee::with($relations)->active()->orderBy('file_no');
        if ($status = $request->input('status')) {
            $statuses = is_array($status) ? $status : explode(',', (string) $status);
            $statuses = array_values(array_filter(array_map('trim', $statuses)));
            if (! empty($statuses)) {
                $activeQuery->whereIn('status', $statuses);
            }
        }
        $this->applyExportFilters($activeQuery, $request);

        $separatedQuery = Employee::with($relations)->where('status', 'Separated')->orderBy('file_no');
        $this->applyExportFilters($separatedQuery, $request);

        $newEmployeesQuery = Employee::with($relations)
            ->active()
            ->where('employment_date', '>=', $cutoff)
            ->orderByDesc('employment_date')
            ->orderBy('file_no');
        $this->applyExportFilters($newEmployeesQuery, $request);

        $spreadsheet = $this->workbookService->buildRosterWorkbook(
            $activeQuery->get(),
            $separatedQuery->get(),
            $newEmployeesQuery->get(),
        );

        $dateStr = now()->format('Y-m-d');

        return $this->streamSpreadsheet($spreadsheet, "Elhadar_Staff_Roster_{$dateStr}.xlsx");
    }

    /**
     * Apply directory search, department, workplace, position, and selected-ID filters to an export query.
     *
     * @param  Builder<Employee>  $query
     */
    protected function applyExportFilters(Builder $query, Request $request): void
    {
        if ($idsInput = $request->input('ids')) {
            $ids = is_array($idsInput) ? $idsInput : explode(',', (string) $idsInput);
            $ids = array_values(array_filter(array_map('intval', $ids)));
            if (! empty($ids)) {
                $query->whereIn('id', $ids);
            }
        }

        if ($search = trim((string) $request->input('search', ''))) {
            $query->where(function (Builder $q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                    ->orWhere('file_no', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('position', 'like', "%{$search}%")
                    ->orWhere('tin_no', 'like', "%{$search}%")
                    ->orWhere('poessa_no', 'like', "%{$search}%")
                    ->orWhere('psssa_no', 'like', "%{$search}%");
            });
        }

        if ($deptInput = $request->input('department_id')) {
            $deptIds = is_array($deptInput) ? $deptInput : explode(',', (string) $deptInput);
            $deptIds = array_values(array_filter(array_map('trim', $deptIds)));
            if (! empty($deptIds)) {
                $query->whereIn('department_id', $deptIds);
            }
        }

        if ($workPlaceInput = $request->input('work_place')) {
            $workPlaces = is_array($workPlaceInput) ? $workPlaceInput : explode(',', (string) $workPlaceInput);
            $workPlaces = array_values(array_filter(array_map('trim', $workPlaces)));
            if (! empty($workPlaces)) {
                $query->where(function (Builder $q) use ($workPlaces) {
                    $hasHO = in_array('Head Office', $workPlaces, true) || in_array('H.O', $workPlaces, true);
                    $hasProject = in_array('Project', $workPlaces, true);
                    $regularPlaces = array_diff($workPlaces, ['Head Office', 'H.O', 'Project']);

                    if ($hasHO) {
                        $q->orWhereIn('work_place', ['Head Office', 'H.O']);
                    }
                    if ($hasProject) {
                        $q->orWhereNotIn('work_place', ['Head Office', 'H.O']);
                    }
                    if (! empty($regularPlaces)) {
                        $q->orWhereIn('work_place', $regularPlaces);
                    }
                });
            }
        }

        if ($positionInput = $request->input('position')) {
            $positions = is_array($positionInput) ? $positionInput : explode(',', (string) $positionInput);
            $positions = array_values(array_filter(array_map('trim', $positions)));
            if (! empty($positions)) {
                $query->whereIn('position', $positions);
            }
        }
    }

    /**
     * Stream a PhpSpreadsheet instance as an XLSX download.
     */
    protected function streamSpreadsheet(Spreadsheet $spreadsheet, string $fileName): StreamedResponse
    {
        return response()->streamDownload(function () use ($spreadsheet) {
            $writer = new Xlsx($spreadsheet);
            $writer->save('php://output');
        }, $fileName, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Cache-Control' => 'max-age=0',
        ]);
    }
}
