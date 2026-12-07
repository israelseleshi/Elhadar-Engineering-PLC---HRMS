<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Department;
use App\Models\Employee;
use App\Models\SystemSetting;
use App\Services\EmployeeMasterWorkbookService;
use App\Services\EthiopianCalendarService;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Shared\Date as ExcelDate;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ExcelImportExportController extends Controller
{
    public function __construct(
        protected EmployeeMasterWorkbookService $workbookService,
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
    public function preview(Request $request)
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,xls,csv', 'max:10240'],
        ]);

        $file = $request->file('file');
        $spreadsheet = IOFactory::load($file->getRealPath());
        $sheet = $spreadsheet->getActiveSheet();
        $rows = $sheet->toArray(null, true, true, true);

        if (empty($rows)) {
            return back()->withErrors(['file' => 'Uploaded spreadsheet contains no data rows.']);
        }

        $headerRow = array_shift($rows);
        $firstCell = strtoupper(trim((string) ($headerRow['A'] ?? '')));
        $rowNumber = 1;
        if (str_contains($firstCell, 'PERSONAL IDENTIFICATION') && ! empty($rows)) {
            $headerRow = array_shift($rows);
            $rowNumber = 2;
        }

        $headerMap = [];
        foreach ($headerRow as $colLetter => $headerText) {
            if ($headerText) {
                $clean = strtolower(trim(preg_replace('/[^A-Za-z0-9]/', '', (string) $headerText)));
                $headerMap[$colLetter] = $clean;
            }
        }

        $newRecords = [];
        $updateRecords = [];
        $errorRecords = [];

        $departments = Department::pluck('id', 'name')->toArray();
        $existingFileNos = Employee::pluck('id', 'file_no')->toArray();

        foreach ($rows as $row) {
            $rowNumber++;

            // Extract fields based on fuzzy header matching or positional defaults
            $fileNo = null;
            $fullName = null;
            $deptName = null;
            $position = null;
            $workPlace = 'Project';
            $gender = 'Male';
            $basicSalary = 0.0;
            $employmentDate = null;
            $employmentDateEc = null;

            foreach ($row as $col => $val) {
                $h = $headerMap[$col] ?? '';
                $valStr = is_string($val) ? trim($val) : (string) $val;

                if (in_array($h, ['fileno', 'idno', 'empno', 'filenumber', 'id'], true)) {
                    $fileNo = $valStr;
                } elseif (in_array($h, ['fullname', 'fullnamewithgrandfather', 'name', 'employeename'], true)) {
                    $fullName = $valStr;
                } elseif (in_array($h, ['department', 'dept'], true)) {
                    $deptName = $valStr;
                } elseif (in_array($h, ['position', 'jobtitle', 'title'], true)) {
                    $position = $valStr;
                } elseif (in_array($h, ['workplace', 'worksite', 'site', 'location'], true)) {
                    $workPlace = stripos($valStr, 'head') !== false || strtoupper($valStr) === 'H.O' ? 'Head Office' : ($valStr ?: 'Project');
                } elseif (in_array($h, ['gender', 'sex', 'male', 'female', 'gendersex'], true)) {
                    $gender = (stripos($valStr, 'f') === 0 || strtolower($valStr) === 'female') ? 'Female' : 'Male';
                } elseif (in_array($h, ['basicsalary', 'grossbasicsalary', 'salary', 'basicwage', 'basic'], true)) {
                    $basicSalary = (float) preg_replace('/[^0-9.]/', '', $valStr);
                } elseif (in_array($h, ['employmentdate', 'dateofemploymentdmygc', 'hiredate', 'startdate'], true)) {
                    if (is_numeric($val) && (float) $val > 10000) {
                        $employmentDate = ExcelDate::excelToDateTimeObject((float) $val)->format('Y-m-d');
                    } else {
                        $employmentDate = $valStr;
                    }
                } elseif (in_array($h, ['employmentdateec', 'dateofemploymentdmyec', 'hiredateec', 'startdateec'], true)) {
                    $employmentDateEc = $valStr;
                }
            }

            // Positional fallback if headers did not match standard keywords
            if (! $fileNo && ! empty($row['A'])) {
                $fileNo = trim((string) $row['A']);
            }
            if (! $fullName && ! empty($row['B'])) {
                $fullName = trim((string) $row['B']);
            }
            if ($gender === 'Male' && ! empty($row['E'])) {
                $eVal = strtolower(trim((string) $row['E']));
                if (in_array($eVal, ['female', 'f']) || str_starts_with($eVal, 'f')) {
                    $gender = 'Female';
                }
            }

            // Skip completely empty spacer rows
            if (! $fileNo && ! $fullName) {
                continue;
            }

            $errors = [];
            if (! $fileNo) {
                $errors[] = 'Missing File No';
            }
            if (! $fullName) {
                $errors[] = 'Missing Full Name';
            }

            // Resolve or create department
            $deptId = null;
            if ($deptName) {
                $deptId = $departments[$deptName] ?? null;
                if (! $deptId) {
                    $d = Department::firstOrCreate(['name' => $deptName]);
                    $deptId = $d->id;
                    $departments[$deptName] = $deptId;
                }
            } else {
                $deptId = array_values($departments)[0] ?? Department::firstOrCreate(['name' => 'General Operations'])->id;
            }

            // Normalize employment date
            $parsedDate = now()->toDateString();
            if ($employmentDate) {
                try {
                    $parsedDate = Carbon::parse($employmentDate)->toDateString();
                } catch (\Throwable) {
                    $parsedDate = now()->toDateString();
                }
            }

            if (! $employmentDateEc) {
                $conv = EthiopianCalendarService::toEthiopian(Carbon::parse($parsedDate));
                $employmentDateEc = $conv['formatted'];
            }

            $recordData = [
                'row' => $rowNumber,
                'file_no' => $fileNo,
                'full_name' => $fullName,
                'department_id' => $deptId,
                'department_name' => $deptName ?: 'General Operations',
                'position' => $position ?: 'General Staff',
                'work_place' => $workPlace,
                'gender' => $gender,
                'employment_type' => 'Non-Managerial',
                'contract_type' => 'Permanent',
                'status' => 'Permanent',
                'employment_date' => $parsedDate,
                'employment_date_ec' => $employmentDateEc,
                'basic_salary' => $basicSalary > 0 ? $basicSalary : 10000.0,
            ];

            if (! empty($errors)) {
                $recordData['errors'] = $errors;
                $errorRecords[] = $recordData;
            } elseif (isset($existingFileNos[$fileNo])) {
                $recordData['employee_id'] = $existingFileNos[$fileNo];
                $updateRecords[] = $recordData;
            } else {
                $newRecords[] = $recordData;
            }
        }

        return response()->json([
            'summary' => [
                'total_scanned' => count($newRecords) + count($updateRecords) + count($errorRecords),
                'new_count' => count($newRecords),
                'update_count' => count($updateRecords),
                'error_count' => count($errorRecords),
            ],
            'new_records' => array_slice($newRecords, 0, 50),
            'update_records' => array_slice($updateRecords, 0, 50),
            'error_records' => $errorRecords,
            'all_valid_payload' => array_merge($newRecords, $updateRecords),
        ]);
    }

    /**
     * Commit verified spreadsheet records to database.
     */
    public function execute(Request $request): RedirectResponse
    {
        $request->validate([
            'records' => ['required', 'array', 'min:1'],
            'records.*.file_no' => ['required', 'string'],
            'records.*.full_name' => ['required', 'string'],
            'records.*.department_id' => ['required', 'exists:departments,id'],
            'records.*.position' => ['required', 'string'],
            'records.*.work_place' => ['required', 'string', 'max:100'],
            'records.*.gender' => ['required', 'in:Male,Female'],
            'records.*.basic_salary' => ['required', 'numeric', 'min:0'],
        ]);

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
