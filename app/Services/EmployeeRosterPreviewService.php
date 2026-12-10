<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Department;
use App\Models\Employee;
use Carbon\Carbon;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Shared\Date as ExcelDate;

class EmployeeRosterPreviewService
{
    public function __construct(
        protected HrmsImportMappingService $mapping,
    ) {}

    /**
     * Load a spreadsheet and build the dry-run preview payload.
     *
     * @return array<string, mixed>|null Null when the sheet has no data rows.
     */
    public function buildPreview(string $filePath): ?array
    {
        $spreadsheet = IOFactory::load($filePath);
        $sheet = $spreadsheet->getActiveSheet();
        $rows = $sheet->toArray(null, true, true, true);

        if (empty($rows)) {
            return null;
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
                    $gender = $this->mapping->normalizeGender($valStr);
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

            if (! $fileNo && ! empty($row['A'])) {
                $fileNo = trim((string) $row['A']);
            }
            if (! $fullName && ! empty($row['B'])) {
                $fullName = trim((string) $row['B']);
            }
            if ($gender === 'Male' && ! empty($row['E'])) {
                $gender = $this->mapping->normalizeGender($row['E']);
            }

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

        return [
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
        ];
    }
}
