<?php

declare(strict_types=1);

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
     * Section header definitions matching the Tikemet Active manPower layout (without Employment ID).
     *
     * @var array<int, array{start: string, end: string, title: string, bannerBg: string, subBg: string, subAlign: string}>
     */
    private const SECTIONS = [
        [
            'start' => 'A',
            'end' => 'H',
            'title' => '1. PERSONAL IDENTIFICATION',
            'bannerBg' => 'FF4DA6E0',
            'subBg' => 'FFC9E6FF',
            'subAlign' => Alignment::HORIZONTAL_CENTER,
        ],
        [
            'start' => 'I',
            'end' => 'R',
            'title' => '2. EMPLOYMENT DETAILS',
            'bannerBg' => 'FF4CBF4C',
            'subBg' => 'FFC8F0C8',
            'subAlign' => Alignment::HORIZONTAL_CENTER,
        ],
        [
            'start' => 'S',
            'end' => 'X',
            'title' => '3. EDUCATION & QUALIFICATIONS',
            'bannerBg' => 'FF9B6FD4',
            'subBg' => 'FFE8D5FF',
            'subAlign' => Alignment::HORIZONTAL_CENTER,
        ],
        [
            'start' => 'Y',
            'end' => 'AL',
            'title' => '4. COMPENSATION & PAYROLL',
            'bannerBg' => 'FFE0A030',
            'subBg' => 'FFFFE4B5',
            'subAlign' => Alignment::HORIZONTAL_RIGHT,
        ],
        [
            'start' => 'AM',
            'end' => 'AR',
            'title' => '5. PERFORMANCE & EXPERIENCE',
            'bannerBg' => 'FFD4C200',
            'subBg' => 'FFFFFACD',
            'subAlign' => Alignment::HORIZONTAL_CENTER,
        ],
        [
            'start' => 'AS',
            'end' => 'AX',
            'title' => '6. FINANCIAL & LEGAL IDs',
            'bannerBg' => 'FF2ABFB0',
            'subBg' => 'FFC8F5F0',
            'subAlign' => Alignment::HORIZONTAL_CENTER,
        ],
        [
            'start' => 'AY',
            'end' => 'BC',
            'title' => '7. CONTACT INFORMATION',
            'bannerBg' => 'FFE05050',
            'subBg' => 'FFFFD6D6',
            'subAlign' => Alignment::HORIZONTAL_CENTER,
        ],
        [
            'start' => 'BD',
            'end' => 'BD',
            'title' => '8. REMARKS',
            'bannerBg' => 'FF909090',
            'subBg' => 'FFF0F0F0',
            'subAlign' => Alignment::HORIZONTAL_CENTER,
        ],
    ];

    /**
     * Column definitions (A through BD) with labels, widths, alignments, and formats.
     *
     * @var array<string, array{header: string, width: float, align: string, format?: string}>
     */
    private const COLUMNS = [
        'A' => ['header' => 'File No', 'width' => 11.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'B' => ['header' => 'S.No', 'width' => 9.33, 'align' => Alignment::HORIZONTAL_CENTER],
        'C' => ['header' => 'Full Name with Grand Father', 'width' => 32.44, 'align' => Alignment::HORIZONTAL_LEFT],
        'D' => ['header' => 'Gender', 'width' => 9.44, 'align' => Alignment::HORIZONTAL_LEFT],
        'E' => ['header' => "Date of Birth\n(D/M/Y) E.C", 'width' => 15.78, 'align' => Alignment::HORIZONTAL_CENTER],
        'F' => ['header' => "Date of Birth\n(D/M/Y) G.C", 'width' => 15.78, 'align' => Alignment::HORIZONTAL_CENTER, 'format' => self::DATE_GC_FORMAT],
        'G' => ['header' => 'Marital Status', 'width' => 17.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'H' => ['header' => 'Retirement Status', 'width' => 14.55, 'align' => Alignment::HORIZONTAL_CENTER],
        'I' => ['header' => 'Term of Employment', 'width' => 16.11, 'align' => Alignment::HORIZONTAL_LEFT],
        'J' => ['header' => "Date of Employment\n(D/M/Y) E.C", 'width' => 15.33, 'align' => Alignment::HORIZONTAL_CENTER],
        'K' => ['header' => "Date of Employment\n(D/M/Y) G.C", 'width' => 15.66, 'align' => Alignment::HORIZONTAL_CENTER, 'format' => self::DATE_GC_FORMAT],
        'L' => ['header' => "Date of Termination\n(D/M/Y) E.C", 'width' => 14.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'M' => ['header' => 'Department', 'width' => 23.89, 'align' => Alignment::HORIZONTAL_LEFT],
        'N' => ['header' => 'Work Place', 'width' => 22.11, 'align' => Alignment::HORIZONTAL_LEFT],
        'O' => ['header' => 'Shift', 'width' => 9.33, 'align' => Alignment::HORIZONTAL_CENTER],
        'P' => ['header' => 'Job Title', 'width' => 42.00, 'align' => Alignment::HORIZONTAL_LEFT],
        'Q' => ['header' => 'Job Grade', 'width' => 13.78, 'align' => Alignment::HORIZONTAL_CENTER],
        'R' => ['header' => 'Steps', 'width' => 10.11, 'align' => Alignment::HORIZONTAL_CENTER],
        'S' => ['header' => 'Educational Qualification', 'width' => 40.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'T' => ['header' => "Name of Institution\nGraduated from", 'width' => 34.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'U' => ['header' => 'Year of Graduation E.C', 'width' => 14.44, 'align' => Alignment::HORIZONTAL_CENTER],
        'V' => ['header' => 'Cost Sharing Status', 'width' => 15.89, 'align' => Alignment::HORIZONTAL_CENTER],
        'W' => ['header' => 'Professional License', 'width' => 15.55, 'align' => Alignment::HORIZONTAL_CENTER],
        'X' => ['header' => 'Trainings Acquired', 'width' => 18.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'Y' => ['header' => 'Gross Basic Salary', 'width' => 14.50, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'Z' => ['header' => 'Responsibility Allowance', 'width' => 14.50, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AA' => ['header' => 'Project Allowance', 'width' => 13.50, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AB' => ['header' => 'Position Allowance', 'width' => 16.66, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AC' => ['header' => 'Daily Allowance', 'width' => 14.22, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AD' => ['header' => 'Desert Allowance', 'width' => 13.50, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AE' => ['header' => 'Housing Allowance', 'width' => 13.50, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AF' => ['header' => 'Transport Allowance', 'width' => 18.22, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AG' => ['header' => 'Fuel Allowance (Litre)', 'width' => 13.00, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AH' => ['header' => 'Fuel Allowance (Birr)', 'width' => 13.00, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AI' => ['header' => 'Regular Perdiem', 'width' => 13.00, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AJ' => ['header' => 'Monthly Regular Perdiem', 'width' => 14.00, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AK' => ['header' => '11% Pension Contribution', 'width' => 14.50, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AL' => ['header' => 'Total Gross Earning', 'width' => 15.00, 'align' => Alignment::HORIZONTAL_RIGHT, 'format' => self::MONEY_FORMAT],
        'AM' => ['header' => "Performance Appraisal\nRound 1 (5 pts)", 'width' => 17.55, 'align' => Alignment::HORIZONTAL_CENTER],
        'AN' => ['header' => "Performance Appraisal\nRound 2 (5 pts)", 'width' => 17.89, 'align' => Alignment::HORIZONTAL_CENTER],
        'AO' => ['header' => 'Previous Experience (Y/M)', 'width' => 22.33, 'align' => Alignment::HORIZONTAL_CENTER],
        'AP' => ['header' => 'Company Experience (Y/M)', 'width' => 23.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'AQ' => ['header' => 'Total Experience', 'width' => 18.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'AR' => ['header' => 'Disciplinary Action', 'width' => 13.33, 'align' => Alignment::HORIZONTAL_CENTER],
        'AS' => ['header' => 'PSSSA No', 'width' => 13.78, 'align' => Alignment::HORIZONTAL_CENTER],
        'AT' => ['header' => 'POESSA No', 'width' => 15.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'AU' => ['header' => 'TIN', 'width' => 14.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'AV' => ['header' => 'Bank Acct. No.', 'width' => 18.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'AW' => ['header' => 'Bank Name', 'width' => 24.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'AX' => ['header' => 'Plate Number', 'width' => 16.55, 'align' => Alignment::HORIZONTAL_CENTER],
        'AY' => ['header' => 'Telephone No.', 'width' => 17.22, 'align' => Alignment::HORIZONTAL_CENTER],
        'AZ' => ['header' => 'E-mail Address', 'width' => 22.00, 'align' => Alignment::HORIZONTAL_CENTER],
        'BA' => ['header' => 'Emergency Contact Person', 'width' => 21.89, 'align' => Alignment::HORIZONTAL_CENTER],
        'BB' => ['header' => 'Relationship', 'width' => 15.44, 'align' => Alignment::HORIZONTAL_CENTER],
        'BC' => ['header' => 'Emergency Contact Phone', 'width' => 17.66, 'align' => Alignment::HORIZONTAL_CENTER],
        'BD' => ['header' => 'Remark', 'width' => 18.00, 'align' => Alignment::HORIZONTAL_LEFT],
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
            'A' => 'ELH-099',
            'B' => 1,
            'C' => 'Abebe Kebede Tessema',
            'D' => 'Male',
            'E' => '15/06/1988',
            'F' => $this->toExcelDate('1996-02-23'),
            'G' => 'Single',
            'H' => 'Active',
            'I' => 'Permanent',
            'J' => '07/05/2016',
            'K' => $this->toExcelDate('2024-01-15'),
            'L' => '',
            'M' => 'Construction & Engineering',
            'N' => 'Project',
            'O' => '',
            'P' => 'Project Surveyor',
            'Q' => 'V',
            'R' => '4',
            'S' => 'BSc in Civil Engineering',
            'T' => 'Addis Ababa University',
            'U' => '2014',
            'V' => '',
            'W' => '',
            'X' => '',
            'Y' => 18500.00,
            'Z' => null,
            'AA' => 3500.00,
            'AB' => null,
            'AC' => null,
            'AD' => null,
            'AE' => null,
            'AF' => 2200.00,
            'AG' => null,
            'AH' => null,
            'AI' => null,
            'AJ' => null,
            'AK' => 2035.00,
            'AL' => 24200.00,
            'AM' => '',
            'AN' => '',
            'AO' => '',
            'AP' => '=DATEDIF(K3,TODAY(),"y") & "Year," & DATEDIF(K3,TODAY(),"YM") & "Months," & DATEDIF(K3,TODAY(),"MD") & "Days"',
            'AQ' => '',
            'AR' => '',
            'AS' => '',
            'AT' => '',
            'AU' => '0012345678',
            'AV' => '1000123456789',
            'AW' => 'Commercial Bank of Ethiopia (CBE)',
            'AX' => '',
            'AY' => '09-11-22-33-44',
            'AZ' => 'abebe@elhadar.com',
            'BA' => 'Kebede Tessema',
            'BB' => 'Father',
            'BC' => '09-11-00-11-22',
            'BD' => 'Permanent',
        ];

        $this->writeFormattedRow($sheet, 3, $sampleRow);
        $sheet->setAutoFilter('A2:BD3');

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
        $sheet->setAutoFilter("A2:BD{$lastDataRow}");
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
     * Map an Employee model (with loaded relations) to the 56-column layout.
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
            $companyExperienceValue = "=DATEDIF(K{$excelRow},TODAY(),\"y\") & \"Year,\" & DATEDIF(K{$excelRow},TODAY(),\"YM\") & \"Months,\" & DATEDIF(K{$excelRow},TODAY(),\"MD\") & \"Days\"";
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
            'A' => $emp->file_no ?? '',
            'B' => $serial,
            'C' => $emp->full_name ?? '',
            'D' => $emp->gender ?? '',
            'E' => $birthEc,
            'F' => $this->toExcelDate($emp->birth_date),
            'G' => $emp->marital_status ?? '',
            'H' => $retirementStatus,
            'I' => $termOfEmployment,
            'J' => $empEc,
            'K' => $this->toExcelDate($emp->employment_date),
            'L' => $termEc,
            'M' => $emp->department?->name ?? '',
            'N' => $emp->work_place ?? '',
            'O' => '',
            'P' => $emp->position ?? '',
            'Q' => $emp->grade ?? '',
            'R' => $emp->step ?? '',
            'S' => $emp->education_status ?? '',
            'T' => $emp->institution ?? '',
            'U' => $emp->graduation_year_ec ?? '',
            'V' => $emp->cost_sharing_status ?? '',
            'W' => $emp->professional_license ?? '',
            'X' => $trainings,
            'Y' => $this->moneyOrNull($sal?->basic_salary),
            'Z' => $this->moneyOrNull($sal?->responsibility_allowance),
            'AA' => $this->moneyOrNull($sal?->project_allowance),
            'AB' => $this->moneyOrNull($sal?->position_allowance),
            'AC' => $this->moneyOrNull($sal?->daily_allowance),
            'AD' => $this->moneyOrNull($desertAllowance),
            'AE' => $this->moneyOrNull($sal?->house_allowance),
            'AF' => $this->moneyOrNull($sal?->transport_allowance),
            'AG' => $this->moneyOrNull($sal?->fuel_allowance_litres),
            'AH' => $this->moneyOrNull($sal?->fuel_allowance_amount),
            'AI' => $this->moneyOrNull($sal?->perdiem),
            'AJ' => $this->moneyOrNull($sal?->monthly_perdiem),
            'AK' => $this->moneyOrNull($sal?->pension_company),
            'AL' => $this->moneyOrNull($sal?->total_salary),
            'AM' => $emp->performance_score_round_1 ?? '',
            'AN' => $emp->performance_score_round_2 ?? '',
            'AO' => $emp->previous_experience ?? '',
            'AP' => $companyExperienceValue,
            'AQ' => $totalExperienceValue,
            'AR' => $emp->disciplinary_action ?? '',
            'AS' => $emp->psssa_no ?? '',
            'AT' => $emp->poessa_no ?? '',
            'AU' => $emp->tin_no ?? '',
            'AV' => $emp->bank_account_no ?? '',
            'AW' => $emp->bank_name ?? '',
            'AX' => $emp->plate_number ?? '',
            'AY' => $emp->phone ?? '',
            'AZ' => $emp->email ?? '',
            'BA' => $emp->emergency_contact_name ?? '',
            'BB' => $emp->emergency_contact_relationship ?? '',
            'BC' => $emp->emergency_contact_phone ?? '',
            'BD' => $remark ?? '',
        ];
    }

    /**
     * Write one data row with exact cell types, number formats, alignments, and thin borders.
     *
     * @param  array<string, mixed>  $rowData
     */
    protected function writeFormattedRow(Worksheet $sheet, int $rowIndex, array $rowData): void
    {
        $stringCols = ['A', 'E', 'J', 'L', 'Q', 'R', 'U', 'AS', 'AT', 'AU', 'AV', 'AY', 'BC'];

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

        $rowRange = "A{$rowIndex}:BD{$rowIndex}";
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
        return Coordinate::columnIndexFromString('BD');
    }
}
