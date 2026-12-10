<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Department;
use App\Models\Employee;
use App\Models\Promotion;
use App\Models\Separation;
use App\Models\TrainingRecord;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TableColumnFilterTest extends TestCase
{
    use RefreshDatabase;

    public function test_new_employee_table_filters_by_multiple_departments_and_positions(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $engineering = Department::factory()->create(['name' => 'Engineering']);
        $finance = Department::factory()->create(['name' => 'Finance']);
        $operations = Department::factory()->create(['name' => 'Operations']);

        $surveyor = Employee::factory()->create([
            'department_id' => $engineering->id,
            'position' => 'Surveyor',
            'employment_date' => '2026-08-01',
        ]);
        Employee::factory()->create([
            'department_id' => $finance->id,
            'position' => 'Accountant',
            'employment_date' => '2026-08-01',
        ]);
        Employee::factory()->create([
            'department_id' => $operations->id,
            'position' => 'Surveyor',
            'employment_date' => '2026-08-01',
        ]);

        $this->actingAs($user)
            ->get('/new-employees?department_id[]='.$engineering->id.'&position[]=Surveyor')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('NewEmployees/Index')
                ->has('newHires.data', 1)
                ->where('newHires.data.0.id', $surveyor->id)
            );
    }

    public function test_new_employee_table_sorts_by_name_descending(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);

        Employee::factory()->create([
            'full_name' => 'Abel Tesfaye',
            'employment_date' => '2026-08-01',
        ]);
        Employee::factory()->create([
            'full_name' => 'Zewditu Bekele',
            'employment_date' => '2026-08-01',
        ]);

        $this->actingAs($user)
            ->get('/new-employees?sort_by=full_name&sort_direction=desc')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('newHires.data.0.full_name', 'Zewditu Bekele')
            );
    }

    public function test_separation_table_filters_by_department_and_payment_status(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $engineering = Department::factory()->create(['name' => 'Engineering']);
        $finance = Department::factory()->create(['name' => 'Finance']);

        $paidStaff = Employee::factory()->create(['department_id' => $engineering->id]);
        $unpaidStaff = Employee::factory()->create(['department_id' => $engineering->id]);
        $otherStaff = Employee::factory()->create(['department_id' => $finance->id]);

        foreach ([[$paidStaff, true], [$unpaidStaff, false], [$otherStaff, true]] as [$employee, $paid]) {
            Separation::create([
                'employee_id' => $employee->id,
                'separation_type' => 'Layoff',
                'effective_date' => '2026-09-01',
                'reason' => 'Project closure',
                'basic_salary_at_separation' => 15000,
                'completed_years_service' => 3,
                'severance_amount' => 20000,
                'severance_paid' => $paid,
            ]);
        }

        $this->actingAs($user)
            ->get('/separations?department_id[]='.$engineering->id.'&payment_status[]=paid')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Separations/Index')
                ->has('separations.data', 1)
                ->where('separations.data.0.employee.id', $paidStaff->id)
            );
    }

    public function test_separation_table_filters_by_multiple_types(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);

        $resigned = Employee::factory()->create();
        $laidOff = Employee::factory()->create();
        $retired = Employee::factory()->create();

        foreach ([[$resigned, 'Resignation'], [$laidOff, 'Layoff'], [$retired, 'Retirement']] as [$employee, $type]) {
            Separation::create([
                'employee_id' => $employee->id,
                'separation_type' => $type,
                'effective_date' => '2026-09-01',
                'reason' => 'Exit',
                'basic_salary_at_separation' => 12000,
                'completed_years_service' => 2,
                'severance_amount' => 0,
                'severance_paid' => false,
            ]);
        }

        $this->actingAs($user)
            ->get('/separations?separation_type[]=Resignation&separation_type[]=Layoff')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('separations.data', 2));
    }

    public function test_contract_table_filters_by_department(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $civil = Department::factory()->create(['name' => 'Civil Works']);
        $finance = Department::factory()->create(['name' => 'Finance']);

        $civilStaff = Employee::factory()->create([
            'department_id' => $civil->id,
            'status' => 'Contract',
            'contract_end_date' => '2027-01-01',
        ]);
        Employee::factory()->create([
            'department_id' => $finance->id,
            'status' => 'Contract',
            'contract_end_date' => '2027-01-01',
        ]);

        $this->actingAs($user)
            ->get('/contracts?department_id[]='.$civil->id)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Contracts/Index')
                ->has('contracts.data', 1)
                ->where('contracts.data.0.id', $civilStaff->id)
            );
    }

    public function test_probation_table_filters_by_department(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $engineering = Department::factory()->create(['name' => 'Engineering']);
        $finance = Department::factory()->create(['name' => 'Finance']);

        $engineer = Employee::factory()->create([
            'department_id' => $engineering->id,
            'status' => 'Probation',
            'probation_status' => 'Pending',
            'probation_end_date' => now()->addDays(40)->toDateString(),
        ]);
        Employee::factory()->create([
            'department_id' => $finance->id,
            'status' => 'Probation',
            'probation_status' => 'Pending',
            'probation_end_date' => now()->addDays(40)->toDateString(),
        ]);

        $this->actingAs($user)
            ->get('/probation?department_id[]='.$engineering->id)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Probation/Index')
                ->has('candidates.data', 1)
                ->where('candidates.data.0.id', $engineer->id)
            );
    }

    public function test_promotion_table_filters_by_department_and_new_position(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $engineering = Department::factory()->create(['name' => 'Engineering']);
        $finance = Department::factory()->create(['name' => 'Finance']);

        $engineer = Employee::factory()->create(['department_id' => $engineering->id]);
        $accountant = Employee::factory()->create(['department_id' => $finance->id]);

        Promotion::create([
            'employee_id' => $engineer->id,
            'promotion_date' => '2026-09-01',
            'promotion_date_ec' => '2019-01-01',
            'previous_position' => 'Surveyor',
            'previous_basic_salary' => 12000,
            'previous_total_salary' => 12000,
            'new_position' => 'Senior Surveyor',
            'new_basic_salary' => 16000,
            'new_total_salary' => 16000,
        ]);
        Promotion::create([
            'employee_id' => $accountant->id,
            'promotion_date' => '2026-09-01',
            'promotion_date_ec' => '2019-01-01',
            'previous_position' => 'Accountant',
            'previous_basic_salary' => 12000,
            'previous_total_salary' => 12000,
            'new_position' => 'Senior Accountant',
            'new_basic_salary' => 16000,
            'new_total_salary' => 16000,
        ]);

        $this->actingAs($user)
            ->get('/promotions?department_id[]='.$engineering->id.'&new_position[]=Senior Surveyor')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Promotions/Index')
                ->has('promotions.data', 1)
                ->where('promotions.data.0.employee.id', $engineer->id)
            );
    }

    public function test_leave_table_filters_by_department_and_sorts_by_name(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $engineering = Department::factory()->create(['name' => 'Engineering']);
        $finance = Department::factory()->create(['name' => 'Finance']);

        Employee::factory()->create([
            'full_name' => 'Abebe Kebede',
            'department_id' => $engineering->id,
            'status' => 'Permanent',
        ]);
        Employee::factory()->create([
            'full_name' => 'Zewditu Bekele',
            'department_id' => $engineering->id,
            'status' => 'Permanent',
        ]);
        Employee::factory()->create([
            'full_name' => 'Meseret Alemu',
            'department_id' => $finance->id,
            'status' => 'Permanent',
        ]);

        $this->actingAs($user)
            ->get('/leave?department_id[]='.$engineering->id.'&sort_by=full_name&sort_direction=desc')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Leave/Index')
                ->has('employees.data', 2)
                ->where('employees.data.0.full_name', 'Zewditu Bekele')
            );
    }

    public function test_audit_table_filters_by_multiple_actions_and_sorts_by_timestamp(): void
    {
        $user = User::factory()->create(['role' => 'SysAdmin']);

        foreach (['EMPLOYEE_CREATED', 'EMPLOYEE_UPDATED', 'SETTINGS_UPDATED'] as $action) {
            AuditLog::create([
                'user_id' => $user->id,
                'action' => $action,
                'auditable_type' => Employee::class,
                'auditable_id' => 1,
            ]);
        }

        $this->actingAs($user)
            ->get('/audit?action[]=EMPLOYEE_CREATED&action[]=EMPLOYEE_UPDATED&sort_by=action&sort_direction=desc')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Audit/Index')
                ->has('auditLogs.data', 2)
                ->where('auditLogs.data.0.action', 'EMPLOYEE_UPDATED')
            );
    }

    public function test_training_table_filters_by_institution_and_impact_score(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $employee = Employee::factory()->create();

        TrainingRecord::create([
            'employee_id' => $employee->id,
            'training_name' => 'AutoCAD Civil 3D',
            'institution' => 'Addis Ababa University EiABC',
            'performance_impact_score' => 5,
        ]);
        TrainingRecord::create([
            'employee_id' => $employee->id,
            'training_name' => 'Occupational Safety',
            'institution' => 'Ethiopian Construction Institute',
            'performance_impact_score' => 3,
        ]);

        $this->actingAs($user)
            ->get('/training?institution[]=Addis Ababa University EiABC&impact_score[]=5')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Training/Index')
                ->has('records.data', 1)
                ->where('records.data.0.training_name', 'AutoCAD Civil 3D')
            );
    }
}
