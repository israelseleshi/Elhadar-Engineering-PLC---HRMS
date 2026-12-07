<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Employee;
use App\Models\Separation;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use Tests\TestCase;

class ExcelImportExportTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_user_cannot_access_import_or_export(): void
    {
        $response = $this->get('/import');
        $response->assertRedirect('/login');

        $responseExport = $this->get('/export/employees');
        $responseExport->assertRedirect('/login');
    }

    public function test_authenticated_user_can_view_import_center(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $dept = Department::factory()->create(['name' => 'Engineering']);
        Employee::factory()->count(3)->create(['department_id' => $dept->id]);

        $response = $this->actingAs($user)->get('/import');

        $response->assertRedirect(route('employees.index', ['openImport' => 'true']));
    }

    public function test_user_can_download_import_template_as_formatted_xlsx(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);

        $response = $this->actingAs($user)->get('/import/template');

        $response->assertOk();
        $this->assertStringContainsString(
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            (string) $response->headers->get('Content-Type')
        );
        $this->assertStringContainsString(
            'Elhadar_HRMS_Import_Template.xlsx',
            (string) $response->headers->get('Content-Disposition')
        );

        $spreadsheet = $this->loadStreamedSpreadsheet($response);
        $sheet = $spreadsheet->getSheetByName('Active Manpower');
        $this->assertNotNull($sheet);
        $this->assertSame('1. PERSONAL IDENTIFICATION', $sheet->getCell('A1')->getValue());
        $this->assertSame('8. REMARKS', $sheet->getCell('BD1')->getValue());
        $this->assertSame('File No', $sheet->getCell('A2')->getValue());
        $this->assertSame('ELH-099', $sheet->getCell('A3')->getValue());
        $this->assertNull($sheet->getCell('BE2')->getValue());
        $this->assertSame('FF4DA6E0', $sheet->getStyle('A1')->getFill()->getStartColor()->getARGB());
        $this->assertSame('FFC9E6FF', $sheet->getStyle('A2')->getFill()->getStartColor()->getARGB());
    }

    public function test_user_can_download_three_sheet_employee_export_xlsx(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $dept = Department::factory()->create(['name' => 'Surveying']);

        SystemSetting::set('new_hire_cutoff_date', '2026-07-08', 'date', 'hr_policy');

        $permanent = Employee::factory()->create([
            'department_id' => $dept->id,
            'file_no' => 'SRV-888',
            'full_name' => 'Tewodros Kassahun',
            'status' => 'Permanent',
            'employment_date' => '2023-01-15',
            'employment_date_ec' => '07/05/2015',
            'poessa_no' => 'POESSA-111',
            'psssa_no' => 'PSSSA-222',
            'plate_number' => '3-A-77777',
            'emergency_contact_name' => 'Sara Daniel',
            'emergency_contact_relationship' => 'Sister',
            'emergency_contact_phone' => '0922334455',
            'email' => 'tewodros@elhadar.com',
            'remarks' => 'Certified Senior Surveyor',
        ]);
        $permanent->salaries()->create([
            'basic_salary' => 25000,
            'total_salary' => 28000,
            'pension_employee' => 1750,
            'pension_company' => 2750,
            'effective_date' => '2023-01-15',
            'is_current' => true,
        ]);

        $probationNewHire = Employee::factory()->create([
            'department_id' => $dept->id,
            'file_no' => 'SRV-901',
            'full_name' => 'Hana Girma Bekele',
            'status' => 'Probation',
            'employment_date' => '2026-10-10',
            'employment_date_ec' => '30/01/2019',
        ]);

        $separated = Employee::factory()->create([
            'department_id' => $dept->id,
            'file_no' => 'SRV-700',
            'full_name' => 'Dawit Alemu Tadesse',
            'status' => 'Separated',
            'employment_date' => '2022-05-01',
            'employment_date_ec' => '23/08/2014',
        ]);
        Separation::create([
            'employee_id' => $separated->id,
            'separation_type' => 'Resignation',
            'effective_date' => '2026-09-16',
            'termination_date_ec' => '06/01/2019',
            'reason' => 'Voluntary resignation',
            'basic_salary_at_separation' => 15000,
            'completed_years_service' => 4.0,
            'severance_amount' => 0,
            'severance_paid' => false,
        ]);

        $response = $this->actingAs($user)->get('/export/employees');

        $response->assertOk();
        $this->assertStringContainsString(
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            (string) $response->headers->get('Content-Type')
        );
        $this->assertStringContainsString(
            'Elhadar_Staff_Roster_',
            (string) $response->headers->get('Content-Disposition')
        );
        $this->assertStringContainsString(
            '.xlsx',
            (string) $response->headers->get('Content-Disposition')
        );

        $spreadsheet = $this->loadStreamedSpreadsheet($response);
        $this->assertSame(
            ['Active Manpower', 'Separated Employees', 'New Employees'],
            $spreadsheet->getSheetNames()
        );

        // Sheet 1: Active Manpower (Permanent + Probation) without Employment ID column
        $activeSheet = $spreadsheet->getSheetByName('Active Manpower');
        $this->assertSame('File No', $activeSheet->getCell('A2')->getValue());
        $this->assertSame('SRV-888', $activeSheet->getCell('A3')->getValue());
        $this->assertSame('SRV-901', $activeSheet->getCell('A4')->getValue());
        $this->assertNull($activeSheet->getCell('A5')->getValue());
        $this->assertNull($activeSheet->getCell('BE2')->getValue());

        // Header coloring & formatting matching Tikemet Active manPower
        $this->assertSame('FF4DA6E0', $activeSheet->getStyle('A1')->getFill()->getStartColor()->getARGB());
        $this->assertSame('FF4CBF4C', $activeSheet->getStyle('I1')->getFill()->getStartColor()->getARGB());
        $this->assertSame('FFC9E6FF', $activeSheet->getStyle('C2')->getFill()->getStartColor()->getARGB());
        $this->assertSame('FFFFE4B5', $activeSheet->getStyle('Y2')->getFill()->getStartColor()->getARGB());
        $this->assertSame('#,##0.00', $activeSheet->getStyle('Y3')->getNumberFormat()->getFormatCode());
        $this->assertSame('[$-409]d\-mmm\-yy;@', $activeSheet->getStyle('K3')->getNumberFormat()->getFormatCode());
        $this->assertSame('B3', $activeSheet->getFreezePane());

        // Sections 6, 7, 8 columns
        $this->assertSame('PSSSA-222', $activeSheet->getCell('AS3')->getValue());
        $this->assertSame('POESSA-111', $activeSheet->getCell('AT3')->getValue());
        $this->assertSame('3-A-77777', $activeSheet->getCell('AX3')->getValue());
        $this->assertSame('Sara Daniel', $activeSheet->getCell('BA3')->getValue());
        $this->assertSame('Sister', $activeSheet->getCell('BB3')->getValue());
        $this->assertSame('Certified Senior Surveyor', $activeSheet->getCell('BD3')->getValue());

        // Sheet 2: Separated Employees
        $sepSheet = $spreadsheet->getSheetByName('Separated Employees');
        $this->assertSame('File No', $sepSheet->getCell('A2')->getValue());
        $this->assertSame('SRV-700', $sepSheet->getCell('A3')->getValue());
        $this->assertSame('06/01/2019', $sepSheet->getCell('L3')->getValue());
        $this->assertSame('Voluntary resignation', $sepSheet->getCell('BD3')->getValue());
        $this->assertNull($sepSheet->getCell('A4')->getValue());

        // Sheet 3: New Employees (>= cutoff date)
        $newSheet = $spreadsheet->getSheetByName('New Employees');
        $this->assertSame('File No', $newSheet->getCell('A2')->getValue());
        $this->assertSame('SRV-901', $newSheet->getCell('A3')->getValue());
        $this->assertNull($newSheet->getCell('A4')->getValue());
    }

    public function test_filtered_employee_export_applies_directory_filters_across_sheets(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $eng = Department::factory()->create(['name' => 'Engineering']);
        $hr = Department::factory()->create(['name' => 'HR']);

        SystemSetting::set('new_hire_cutoff_date', '2026-07-08', 'date', 'hr_policy');

        Employee::factory()->create([
            'department_id' => $eng->id,
            'file_no' => 'ENG-001',
            'full_name' => 'Melaku Tesfaye',
            'work_place' => 'Head Office',
            'status' => 'Permanent',
            'employment_date' => '2026-09-01',
        ]);

        Employee::factory()->create([
            'department_id' => $hr->id,
            'file_no' => 'HR-001',
            'full_name' => 'Selamawit Bekele',
            'work_place' => 'Project',
            'status' => 'Permanent',
            'employment_date' => '2026-09-01',
        ]);

        $response = $this->actingAs($user)->get("/export/employees?department_id={$eng->id}&work_place=Head+Office");
        $response->assertOk();

        $spreadsheet = $this->loadStreamedSpreadsheet($response);
        $activeSheet = $spreadsheet->getSheetByName('Active Manpower');
        $newSheet = $spreadsheet->getSheetByName('New Employees');

        $this->assertSame('ENG-001', $activeSheet->getCell('A3')->getValue());
        $this->assertNull($activeSheet->getCell('A4')->getValue());
        $this->assertSame('ENG-001', $newSheet->getCell('A3')->getValue());
        $this->assertNull($newSheet->getCell('A4')->getValue());
    }

    public function test_user_can_commit_spreadsheet_records_with_audit_trail(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $dept = Department::factory()->create(['name' => 'Project Operations']);

        $payload = [
            'records' => [
                [
                    'file_no' => 'IMP-001',
                    'full_name' => 'Biruk Assefa',
                    'department_id' => $dept->id,
                    'position' => 'Senior Site Supervisor',
                    'work_place' => 'Project',
                    'gender' => 'Male',
                    'employment_type' => 'Non-Managerial',
                    'contract_type' => 'Permanent',
                    'status' => 'Permanent',
                    'employment_date' => '2024-03-01',
                    'employment_date_ec' => '2016-06-22',
                    'basic_salary' => 17500,
                ],
            ],
        ];

        $response = $this->actingAs($user)->post('/import/execute', $payload);

        $response->assertRedirect('/employees');

        $emp = Employee::where('file_no', 'IMP-001')->first();
        $this->assertNotNull($emp);
        $this->assertEquals('Biruk Assefa', $emp->full_name);
        $this->assertEquals(17500, (float) $emp->currentSalary->basic_salary);
        $this->assertEquals(1225, (float) $emp->currentSalary->pension_employee); // 7%

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'IMPORT_CREATE',
            'auditable_type' => Employee::class,
            'auditable_id' => $emp->id,
        ]);
    }

    public function test_import_preview_parses_downloaded_xlsx_template(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);

        $templateResponse = $this->actingAs($user)->get('/import/template');
        $templateResponse->assertOk();

        ob_start();
        $templateResponse->sendContent();
        $binary = ob_get_clean();

        $tmpFile = tempnam(sys_get_temp_dir(), 'hrms_tpl_').'.xlsx';
        file_put_contents($tmpFile, $binary);

        try {
            $upload = new UploadedFile(
                $tmpFile,
                'Elhadar_HRMS_Import_Template.xlsx',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                null,
                true
            );

            $previewResponse = $this->actingAs($user)->post('/import/preview', ['file' => $upload]);
            $previewResponse->assertOk();
            $previewResponse->assertJsonPath('summary.new_count', 1);
            $previewResponse->assertJsonPath('summary.error_count', 0);
            $previewResponse->assertJsonPath('new_records.0.file_no', 'ELH-099');
            $previewResponse->assertJsonPath('new_records.0.full_name', 'Abebe Kebede Tessema');
            $previewResponse->assertJsonPath('new_records.0.position', 'Project Surveyor');
            $previewResponse->assertJsonPath('new_records.0.basic_salary', 18500);
        } finally {
            @unlink($tmpFile);
        }
    }

    protected function loadStreamedSpreadsheet($response): Spreadsheet
    {
        ob_start();
        $response->sendContent();
        $binary = ob_get_clean();

        $tmpFile = tempnam(sys_get_temp_dir(), 'hrms_xlsx_');
        file_put_contents($tmpFile, $binary);

        try {
            return IOFactory::load($tmpFile);
        } finally {
            @unlink($tmpFile);
        }
    }
}
