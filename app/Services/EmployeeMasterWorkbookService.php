<?php

namespace App\Services;

use App\Models\Employee;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Shared\Date as ExcelDate;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class EmployeeMasterWorkbookService
{
    private const FONT_NAME = 'Inter';

    private const FONT_SIZE = 9;

    private const HEADER_TEXT_COLOR = 'FF1F3864';

    private const DATE_GC_FORMAT = '[$-409]d\-mmm\-yy;@';

    private const MONEY_FORMAT = '#,##0.00';

    /**
     * Section header definitions matching the Tikemet Active manPower layout.
     *
     * @var array<int, array{start: string, end: string, title: string, bannerBg: string, subBg: string, subAlign: string}>
     */
    private const SECTIONS = [
        [
            'start' => 'A',
            'end' => 'I',
            'title' => '1. PERSONAL IDENTIFICATION',
            'bannerBg' => 'FF4DA6E0',
            'subBg' => 'FFC9E6FF',
            'subAlign' => Alignment::HORIZONTAL_CENTER,
        ],
        [
            'start' => 'J',
            'end' => 'S',
            'title' => '2. EMPLOYMENT DETAILS',
            'bannerBg' => 'FF4CBF4C',
            'subBg' => 'FFC8F0C8',
            'subAlign' => Alignment::HORIZONTAL_CENTER,
        ],
        [
            'start' => 'T',
            'end' => 'Y',
            'title' => '3. EDUCATION & QUALIFICATIONS',
            'bannerBg' => 'FF9B6FD4',
            'subBg' => 'FFE8D5FF',
            'subAlign' => Alignment::HORIZONTAL_CENTER,
        ],
        [
            'start' => 'Z',
            'end' => 'AM',
            'title' => '4. COMPENSATION & PAYROLL',
            'bannerBg' => 'FFE0A030',
            'subBg' => 'FFFFE4B5',
            'subAlign' => Alignment::HORIZONTAL_RIGHT,
        ],
        [
            'start' => 'AN',
            'end' => 'AS',
            'title' => '5. PERFORMANCE & EXPERIENCE',
            'bannerBg' => 'FFD4C200',
            'subBg' => 'FFFFFACD',
            'subAlign' => Alignment::HORIZONTAL_CENTER,
        ],
        [
            'start' => 'AT',
            'end' => 'AY',
            'title' => '6. FINANCIAL & LEGAL IDs',
            'bannerBg' => 'FF2ABFB0',
            'subBg' => 'FFC8F5F0',
            'subAlign' => Alignment::HORIZONTAL_CENTER,
        ],
        [
            'start' => 'AZ',
            'end' => 'BD',
            'title' => '7. CONTACT INFORMATION',
            'bannerBg' => 'FFE05050',
            'subBg' => 'FFFFD6D6',
            'subAlign' => Alignment::HORIZONTAL_CENTER,
        ],
        [
            'start' => 'BE',
            'end' => 'BE',
            'title' => '8. REMARKS',
            'bannerBg' => 'FF909090',
            'subBg' => 'FFF0F0F0',
            'subAlign' => Alignment::HORIZONTAL_CENTER,
        ],
    ];

    /**
     * Column definitions (A through BE) with labels, widths, alignments, and formats.
     *
     * @var array<string, array{header: string, width: float, align: string, format?: string}>
     */
    private const COLUMNS = [
        'A' => ['header' => 'Employment ID', 'width' => 14.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'B' => ['header' => 'File No', 'width' => 11.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'C' => ['header' => 'S.No', 'width' => 9.33, 'align' => Alignment::HORIZONTAL_CENTER],
        'D' => ['header' => 'Full Name with Grand Father', 'width' => 32.44, 'align' => Alignment::HORIZONTAL_LEFT],
        'E' => ['header' => 'Gender', 'width' => 9.44, 'align' => Alignment::HORIZONTAL_LEFT],
        'F' => ['header' => "Date of Birth\n(D/M/Y) E.C", 'width' => 15.78, 'align' => Alignment::HORIZONTAL_CENTER],
        'G' => ['header' => "Date of Birth\n(D/M/Y) G.C", 'width' => 15.78, 'align' => Alignment::HORIZONTAL_CENTER, 'format' => self::DATE_GC_FORMAT],
        'H' => ['header' => 'Marital Status', 'width' => 17.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'I' => ['header' => 'Retirement Status', 'width' => 14.55, 'align' => Alignment::HORIZONTAL_CENTER],
        'J' => ['header' => 'Term of Employment', 'width' => 16.11, 'align' => Alignment::HORIZONTAL_LEFT],
        'K' => ['header' => "Date of Employment\n(D/M/Y) E.C", 'width' => 15.33, 'align' => Alignment::HORIZONTAL_CENTER],
        'L' => ['header' => "Date of Employment\n(D/M/Y) G.C", 'width' => 15.66, 'align' => Alignment::HORIZONTAL_CENTER, 'format' => self::DATE_GC_FORMAT],
        'M' => ['header' => "Date of Termination\n(D/M/Y) E.C", 'width' => 14.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'N' => ['header' => 'Department', 'width' => 23.89, 'align' => Alignment::HORIZONTAL_LEFT],
        'O' => ['header' => 'Work Place', 'width' => 22.11, 'align' => Alignment::HORIZONTAL_LEFT],
        'P' => ['header' => 'Shift', 'width' => 9.33, 'align' => Alignment::HORIZONTAL_CENTER],
        'Q' => ['header' => 'Job Title', 'width' => 42.00, 'align' => Alignment::HORIZONTAL_LEFT],
        'R' => ['header' => 'Job Grade', 'width' => 13.78, 'align' => Alignment::HORIZONTAL_CENTER],
        'S' => ['header' => 'Steps', 'width' => 10.11, 'align' => Alignment::HORIZONTAL_CENTER],
        'T' => ['header' => 'Educational Qualification', 'width' => 40.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'U' => ['header' => "Name of Institution\nGraduated from", 'width' => 34.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'V' => ['header' => 'Year of Graduation E.C', 'width' => 14.44, 'align' => Alignment::HORIZONTAL_CENTER],
        'W' => ['header' => 'Cost Sharing Status', 'width' => 15.89, 'align' => Alignment::HORIZONTAL_CENTER],
        'X' => ['header' => 'Professional License', 'width' => 15.55, 'align' => Alignment::HORIZONTAL_CENTER],
        'Y' => ['header' => 'Trainings Acquired', 'width' => 18.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'Z' => ['header' => 'Gross Basic Salary', 'width' => 14.50, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AA' => ['header' => 'Responsibility Allowance', 'width' => 14.50, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AB' => ['header' => 'Project Allowance', 'width' => 13.50, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AC' => ['header' => 'Position Allowance', 'width' => 16.66, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AD' => ['header' => 'Daily Allowance', 'width' => 14.22, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AE' => ['header' => 'Desert Allowance', 'width' => 13.50, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AF' => ['header' => 'Housing Allowance', 'width' => 13.50, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AG' => ['header' => 'Transport Allowance', 'width' => 18.22, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AH' => ['header' => 'Fuel Allowance (Litre)', 'width' => 13.00, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AI' => ['header' => 'Fuel Allowance (Birr)', 'width' => 13.00, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AJ' => ['header' => 'Regular Perdiem', 'width' => 13.00, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AK' => ['header' => 'Monthly Regular Perdiem', 'width' => 14.00, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AL' => ['header' => '11% Pension Contribution', 'width' => 14.50, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AM' => ['header' => 'Total Gross Earning', 'width' => 15.00, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AN' => ['header' => "Performance Appraisal\nRound 1 (5 pts)", 'width' => 17.55, 'align' => Alignment::HORIZONTAL_CENTER],
        'AO' => ['header' => "Performance Appraisal\nRound 2 (5 pts)", 'width' => 17.89, 'align' => Alignment::HORIZONTAL_CENTER],
        'AP' => ['header' => 'Previous Experience (Y/M)', 'width' => 22.33, 'align' => Alignment::HORIZONTAL_CENTER],
        'AQ' => ['header' => 'Company Experience (Y/M)', 'width' => 23.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'AR' => ['header' => 'Total Experience', 'width' => 18.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'AS' => ['header' => 'Disciplinary Action', 'width' => 13.33, 'align' => Alignment::HORIZONTAL_CENTER],
        'AT' => ['header' => 'PSSSA No', 'width' => 13.78, 'align' => Alignment::HORIZONTAL_CENTER],
        'AU' => ['header' => 'POESSA No', 'width' => 15.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'AV' => ['header' => 'TIN', 'width' => 14.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'AW' => ['header' => 'Bank Acct. No.', 'width' => 18.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'AX' => ['header' => 'Bank Name', 'width' => 24.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'AY' => ['header' => 'Plate Number', 'width' => 16.55, 'align' => Alignment::HORIZONTAL_CENTER],
        'AZ' => ['header' => 'Telephone No.', 'width' => 17.22, 'align' => Alignment::HORIZONTAL_CENTER],
        'BA' => ['header' => 'E-mail Address', 'width' => 22.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'BB' => ['header' => 'Emergency Contact Person', 'width' => 21.89, 'align' => Alignment::HORIZONTAL_CENTER],
        'BC' => ['header' => 'Relationship', 'width' => 15.44, 'align' => Alignment::HORIZONTAL_CENTER],
        'BD' => ['header' => 'Emergency Contact Phone', 'width' => 17.66, 'align' => Alignment::HORIZONTAL_CENTER],
        'BE' => ['header' => 'Remark', 'width' => 18.00, 'align' => Alignment::HORIZONTAL_LEFT],
    ];

    public function __construct(
        protected TenureCalculationService $tenureService,
        protected RetirementCalculationService $retirementService,
    ) {}

    /**
     * Build the 3-sheet HR master workbook (Active Manpower, Separated Employees, New Employees).
     *
     * @param  Collection<int, Employee>  $activeEmployees
     * @param  Collection<int, Employee>  $separatedEmployees
     * @param  Collection<int, Employee>  $newEmployees
     */
    public function buildRosterWorkbook(
        Collection $activeEmployees,
        Collection $separatedEmployees,
        Collection $newEmployees,
    ): Spreadsheet {
        $spreadsheet = new Spreadsheet;
        $spreadsheet->getDefaultStyle()->getFont()
            ->setName(self::FONT_NAME)
            ->setSize(self::FONT_SIZE);

        $activeSheet = $spreadsheet->getActiveSheet();
        $activeSheet->setTitle('Active Manpower');
        $this->populateEmployeeSheet($activeSheet, $activeEmployees, isSeparatedSheet: false);

        $separatedSheet = $spreadsheet->createSheet();
        $separatedSheet->setTitle('Separated Employees');
        $this->populateEmployeeSheet($separatedSheet, $separatedEmployees, isSeparatedSheet: true);

        $newSheet = $spreadsheet->createSheet();
        $newSheet->setTitle('New Employees');
        $this->populateEmployeeSheet($newSheet, $newEmployees, isSeparatedSheet: false);

        $spreadsheet->setActiveSheetIndex(0);

        return $spreadsheet;
    }

    /**
     * Build a blank import template formatted identically to Tikemet Active manPower with one sample row.
     */
    public function buildBlankTemplate(): Spreadsheet
    {
        $spreadsheet = new Spreadsheet;
        $spreadsheet->getDefaultStyle()->getFont()
            ->setName(self::FONT_NAME)
            ->setSize(self::FONT_SIZE);

        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Active Manpower');
        $this->applyHeadersAndLayout($sheet);

        $sampleRow = [
            'A' => '',
            'B' => 'ELH-099',
            'C' => 1,
            'D' => 'Abebe Kebede Tessema',
            'E' => 'Male',
            'F' => '15/06/1988',
            'G' => $this->toExcelDate('1996-02-23'),
            'H' => 'Single',
            'I' => 'Active',
            'J' => 'Permanent',
            'K' => '07/05/2016',
            'L' => $this->toExcelDate('2024-01-15'),
            'M' => '',
            'N' => 'Construction & Engineering',
            'O' => 'Project',
            'P' => '',
            'Q' => 'Project Surveyor',
            'R' => 'V',
            'S' => '4',
            'T' => 'BSc in Civil Engineering',
            'U' => 'Addis Ababa University',
            'V' => '2014',
            'W' => '',
            'X' => '',
            'Y' => '',
            'Z' => 18500.00,
            'AA' => null,
            'AB' => 3500.00,
            'AC' => null,
            'AD' => null,
            'AE' => null,
            'AF' => null,
            'AG' => 2200.00,
            'AH' => null,
            'AI' => null,
            'AJ' => null,
            'AK' => null,
            'AL' => 2035.00,
            'AM' => 24200.00,
            'AN' => '',
            'AO' => '',
            'AP' => '',
            'AQ' => '=DATEDIF(L3,TODAY(),"y") & "Year," & DATEDIF(L3,TODAY(),"YM") & "Months," & DATEDIF(L3,TODAY(),"MD") & "Days"',
            'AR' => '',
            'AS' => '',
            'AT' => '',
            'AU' => '',
            'AV' => '0012345678',
            'AW' => '1000123456789',
            'AX' => 'Commercial Bank of Ethiopia (CBE)',
            'AY' => '',
            'AZ' => '09-11-22-33-44',
            'BA' => 'abebe@elhadar.com',
            'BB' => 'Kebede Tessema',
            'BC' => 'Father',
            'BD' => '09-11-00-11-22',
            'BE' => 'Permanent',
        ];

        $this->writeFormattedRow($sheet, 3, $sampleRow);
        $sheet->setAutoFilter('A2:BE3');

        return $spreadsheet;
    }

    /**
     * Populate an individual worksheet with headers and employee records.
     *
     * @param  Collection<int, Employee>  $employees
     */
    protected function populateEmployeeSheet(Worksheet $sheet, Collection $employees, bool $isSeparatedSheet): void
    {
        $this->applyHeadersAndLayout($sheet);

        $rowIndex = 3;
        $serial = 1;

        foreach ($employees as $employee) {
            $rowData = $this->mapEmployeeToRow($employee, $serial, $rowIndex, $isSeparatedSheet);
            $this->writeFormattedRow($sheet, $rowIndex, $rowData);
            $rowIndex++;
            $serial++;
        }

        $lastDataRow = max(2, $rowIndex - 1);
        $sheet->setAutoFilter("A2:BE{$lastDataRow}");
    }

    /**
     * Apply the two-tier color-coded section banners, column headers, widths, and freeze panes.
     */
    protected function applyHeadersAndLayout(Worksheet $sheet): void
    {
        $sheet->getRowDimension(1)->setRowHeight(24);
        $sheet->getRowDimension(2)->setRowHeight(48);
        $sheet->freezePane('B3');

        foreach (self::SECTIONS as $section) {
            $start = $section['start'];
            $end = $section['end'];
            $range1 = "{$start}1:{$end}1";
            $range2 = "{$start}2:{$end}2";

            if ($start !== $end) {
                $sheet->mergeCells($range1);
            }

            $sheet->setCellValue("{$start}1", $section['title']);

            $sheet->getStyle($range1)->applyFromArray([
                'font' => [
                    'name' => self::FONT_NAME,
                    'size' => self::FONT_SIZE,
                    'bold' => true,
                    'color' => ['argb' => 'FFFFFFFF'],
                ],
                'fill' => [
                    'fillType' => Fill::FILL_SOLID,
                    'startColor' => ['argb' => $section['bannerBg']],
                ],
                'alignment' => [
                    'horizontal' => Alignment::HORIZONTAL_CENTER,
                    'vertical' => Alignment::VERTICAL_CENTER,
                ],
                'borders' => [
                    'top' => ['borderStyle' => Border::BORDER_THIN],
                    'bottom' => ['borderStyle' => Border::BORDER_THIN],
                    'left' => ['borderStyle' => Border::BORDER_THIN],
                    'right' => ['borderStyle' => Border::BORDER_THIN],
                ],
            ]);

            $sheet->getStyle($range2)->applyFromArray([
                'font' => [
                    'name' => self::FONT_NAME,
                    'size' => self::FONT_SIZE,
                    'bold' => true,
                    'color' => ['argb' => self::HEADER_TEXT_COLOR],
                ],
                'fill' => [
                    'fillType' => Fill::FILL_SOLID,
                    'startColor' => ['argb' => $section['subBg']],
                ],
                'alignment' => [
                    'horizontal' => $section['subAlign'],
                    'vertical' => Alignment::VERTICAL_CENTER,
                    'wrapText' => true,
                ],
                'borders' => [
                    'allBorders' => ['borderStyle' => Border::BORDER_THIN],
                ],
            ]);
        }

        foreach (self::COLUMNS as $col => $meta) {
            $sheet->setCellValue("{$col}2", $meta['header']);
            $sheet->getColumnDimension($col)->setWidth($meta['width']);
        }
    }

    /**
     * Map an Employee model (with loaded relations) to the 57-column layout.
     *
     * @return array<string, mixed>
     */
    protected function mapEmployeeToRow(Employee $emp, int $serial, int $excelRow, bool $isSeparatedSheet): array
    {
        $sal = $emp->currentSalary;

        $birthEc = $emp->birth_date_ec ?: '';
        if ($birthEc === '' && $emp->birth_date) {
            $birthEc = EthiopianCalendarService::toEthiopian(Carbon::parse($emp->birth_date))['formatted'];
        }

        $empEc = $emp->employment_date_ec ?: '';
        if ($empEc === '' && $emp->employment_date) {
            $empEc = EthiopianCalendarService::toEthiopian(Carbon::parse($emp->employment_date))['formatted'];
        }

        $termEc = '';
        if ($isSeparatedSheet || $emp->status === 'Separated') {
            $termEc = $emp->separation?->termination_date_ec ?: '';
            if ($termEc === '' && $emp->separation?->effective_date) {
                $termEc = EthiopianCalendarService::toEthiopian(Carbon::parse($emp->separation->effective_date))['formatted'];
            }
        }

        $retirementStatus = '';
        if ($emp->birth_date) {
            $daysRemaining = $this->retirementService->getDaysRemaining($emp);
            if ($daysRemaining !== null && $daysRemaining <= 0) {
                $retirementStatus = 'Retired';
            } elseif ($this->retirementService->isNearingRetirement($emp)) {
                $retirementStatus = 'Nearing Retirement';
            } else {
                $retirementStatus = 'Active';
            }
        }

        $termOfEmployment = $emp->status === 'Separated'
            ? ($emp->contract_type ?: 'Permanent')
            : ($emp->status ?: 'Permanent');

        $trainings = $emp->relationLoaded('trainingRecords')
            ? $emp->trainingRecords->pluck('training_name')->filter()->implode(', ')
            : '';

        $tenureInfo = $emp->employment_date
            ? $this->tenureService->calculateTenure($emp)
            : null;
        $tenureFormatted = $tenureInfo['formatted'] ?? '';

        $companyExperienceValue = $emp->company_experience ?? '';
        if (! $isSeparatedSheet && $emp->status !== 'Separated' && $emp->employment_date && Carbon::parse($emp->employment_date)->lte(Carbon::today())) {
            $companyExperienceValue = "=DATEDIF(L{$excelRow},TODAY(),\"y\") & \"Year,\" & DATEDIF(L{$excelRow},TODAY(),\"YM\") & \"Months,\" & DATEDIF(L{$excelRow},TODAY(),\"MD\") & \"Days\"";
        } elseif ($tenureFormatted !== '') {
            $companyExperienceValue = $tenureFormatted;
        }

        $totalExperienceValue = $this->cleanExperienceValue($emp->total_experience);
        if ($totalExperienceValue === '') {
            $prevExp = trim((string) ($emp->previous_experience ?? ''));
            if ($prevExp !== '' && $tenureFormatted !== '') {
                $totalExperienceValue = "{$prevExp} + {$tenureFormatted}";
            } else {
                $totalExperienceValue = $tenureFormatted;
            }
        }

        $desertAllowance = 0.0;
        if ($sal) {
            $desertAllowance = (float) $sal->desert_allowance > 0
                ? (float) $sal->desert_allowance
                : (float) $sal->hardship_allowance;
        }

        $remark = $isSeparatedSheet || $emp->status === 'Separated'
            ? ($emp->separation?->reason ?: ($emp->remarks ?: 'Separated'))
            : ($emp->remarks ?: $emp->status);

        return [
            'A' => $emp->employee_id_no ?? '',
            'B' => $emp->file_no ?? '',
            'C' => $serial,
            'D' => $emp->full_name ?? '',
            'E' => $emp->gender ?? '',
            'F' => $birthEc,
            'G' => $this->toExcelDate($emp->birth_date),
            'H' => $emp->marital_status ?? '',
            'I' => $retirementStatus,
            'J' => $termOfEmployment,
            'K' => $empEc,
            'L' => $this->toExcelDate($emp->employment_date),
            'M' => $termEc,
            'N' => $emp->department?->name ?? '',
            'O' => $emp->work_place ?? '',
            'P' => '',
            'Q' => $emp->position ?? '',
            'R' => $emp->grade ?? '',
            'S' => $emp->step ?? '',
            'T' => $emp->education_status ?? '',
            'U' => $emp->institution ?? '',
            'V' => $emp->graduation_year_ec ?? '',
            'W' => $emp->cost_sharing_status ?? '',
            'X' => $emp->professional_license ?? '',
            'Y' => $trainings,
            'Z' => $this->moneyOrNull($sal?->basic_salary),
            'AA' => $this->moneyOrNull($sal?->responsibility_allowance),
            'AB' => $this->moneyOrNull($sal?->project_allowance),
            'AC' => $this->moneyOrNull($sal?->position_allowance),
            'AD' => $this->moneyOrNull($sal?->daily_allowance),
            'AE' => $this->moneyOrNull($desertAllowance),
            'AF' => $this->moneyOrNull($sal?->house_allowance),
            'AG' => $this->moneyOrNull($sal?->transport_allowance),
            'AH' => $this->moneyOrNull($sal?->fuel_allowance_litres),
            'AI' => $this->moneyOrNull($sal?->fuel_allowance_amount),
            'AJ' => $this->moneyOrNull($sal?->perdiem),
            'AK' => $this->moneyOrNull($sal?->monthly_perdiem),
            'AL' => $this->moneyOrNull($sal?->pension_company),
            'AM' => $this->moneyOrNull($sal?->total_salary),
            'AN' => $emp->performance_score_round_1 ?? '',
            'AO' => $emp->performance_score_round_2 ?? '',
            'AP' => $emp->previous_experience ?? '',
            'AQ' => $companyExperienceValue,
            'AR' => $totalExperienceValue,
            'AS' => $emp->disciplinary_action ?? '',
            'AT' => $emp->psssa_no ?? '',
            'AU' => $emp->poessa_no ?? '',
            'AV' => $emp->tin_no ?? '',
            'AW' => $emp->bank_account_no ?? '',
            'AX' => $emp->bank_name ?? '',
            'AY' => $emp->plate_number ?? '',
            'AZ' => $emp->phone ?? '',
            'BA' => $emp->email ?? '',
            'BB' => $emp->emergency_contact_name ?? '',
            'BC' => $emp->emergency_contact_relationship ?? '',
            'BD' => $emp->emergency_contact_phone ?? '',
            'BE' => $remark ?? '',
        ];
    }

    /**
     * Write one data row with exact cell types, number formats, alignments, and thin borders.
     *
     * @param  array<string, mixed>  $rowData
     */
    protected function writeFormattedRow(Worksheet $sheet, int $rowIndex, array $rowData): void
    {
        $stringCols = ['A', 'B', 'F', 'K', 'M', 'R', 'S', 'V', 'AT', 'AU', 'AV', 'AW', 'AZ', 'BD'];

        foreach (self::COLUMNS as $col => $meta) {
            $coord = "{$col}{$rowIndex}";
            $value = $rowData[$col] ?? '';

            if ($value === null || $value === '') {
                $sheet->setCellValue($coord, null);
            } elseif (is_string($value) && str_starts_with($value, '=')) {
                $sheet->setCellValue($coord, $value);
            } elseif (in_array($col, $stringCols, true)) {
                $sheet->setCellValueExplicit($coord, (string) $value, DataType::TYPE_STRING);
            } else {
                $sheet->setCellValue($coord, $value);
            }

            if (! empty($meta['format'])) {
                $sheet->getStyle($coord)->getNumberFormat()->setFormatCode($meta['format']);
            }
        }

        $rowRange = "A{$rowIndex}:BE{$rowIndex}";
        $sheet->getStyle($rowRange)->applyFromArray([
            'font' => [
                'name' => self::FONT_NAME,
                'size' => self::FONT_SIZE,
            ],
            'alignment' => [
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
            'borders' => [
                'allBorders' => ['borderStyle' => Border::BORDER_THIN],
            ],
        ]);

        foreach (self::COLUMNS as $col => $meta) {
            $sheet->getStyle("{$col}{$rowIndex}")->getAlignment()->setHorizontal($meta['align']);
        }
    }

    protected function toExcelDate(mixed $date): ?float
    {
        if (! $date) {
            return null;
        }

        try {
            $carbon = $date instanceof Carbon ? $date : Carbon::parse((string) $date);

            return (float) ExcelDate::PHPToExcel($carbon->copy()->startOfDay());
        } catch (\Throwable) {
            return null;
        }
    }

    protected function moneyOrNull(mixed $value): ?float
    {
        if ($value === null || $value === '') {
            return null;
        }

        $num = (float) $value;

        return $num > 0 ? round($num, 2) : null;
    }

    protected function cleanExperienceValue(?string $value): string
    {
        if (! $value) {
            return '';
        }

        $trimmed = trim($value);
        if ($trimmed === '' || str_starts_with($trimmed, '=') || str_contains($trimmed, 'DATEDIF')) {
            return '';
        }

        return $trimmed;
    }

    /**
     * Get the total number of exported columns.
     */
    public static function columnCount(): int
    {
        return Coordinate::columnIndexFromString('BE');
    }
}
