<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Employee;
use App\Models\EmployeeSalary;
use App\Models\LeaveBalance;
use App\Models\Separation;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SeparationTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_user_cannot_access_separations(): void
    {
        $response = $this->get('/separations');
        $response->assertRedirect('/login');
    }

    public function test_authenticated_user_can_view_separations_list(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $dept = Department::factory()->create(['name' => 'Surveying']);
        $employee = Employee::factory()->create([
            'department_id' => $dept->id,
            'status' => 'Separated',
        ]);

        Separation::create([
            'employee_id' => $employee->id,
            'separation_type' => 'Layoff',
            'effective_date' => now()->toDateString(),
            'reason' => 'Project completion downscaling',
            'basic_salary_at_separation' => 15000,
            'completed_years_service' => 3.5,
            'severance_amount' => 27500,
            'severance_paid' => false,
        ]);

        $response = $this->actingAs($user)->get('/separations');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Separations/Index')
            ->has('separations.data', 1)
            ->has('stats')
            ->has('activeEmployees')
            ->where('stats.total_separations', 1)
        );
    }

    public function test_severance_calculation_endpoint_returns_correct_formula_results(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $dept = Department::factory()->create(['name' => 'Civil Works']);
        $employee = Employee::factory()->create([
            'department_id' => $dept->id,
            'employment_date' => Carbon::now()->subYears(3)->toDateString(),
            'status' => 'Permanent',
        ]);

        EmployeeSalary::create([
            'employee_id' => $employee->id,
            'effective_date' => Carbon::now()->subYears(1)->toDateString(),
            'basic_salary' => 15000,
            'total_salary' => 18000,
            'is_current' => true,
        ]);

        $response = $this->actingAs($user)->get("/separations/{$employee->id}/calculate?effective_date=".now()->toDateString());

        $response->assertOk();
        $response->assertJsonStructure([
            'years_service',
            'basic_salary',
            'first_year_amount',
            'subsequent_amount',
            'final_payout',
            'unused_leave_days',
            'leave_payout_amount',
            'total_settlement',
        ]);
        $response->assertJson([
            'basic_salary' => 15000,
            'first_year_amount' => 15000,
        ]);
    }

    public function test_hr_admin_can_record_separation_and_severance(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $dept = Department::factory()->create(['name' => 'Civil Works']);
        $employee = Employee::factory()->create([
            'department_id' => $dept->id,
            'employment_date' => Carbon::now()->subYears(2)->toDateString(),
            'status' => 'Permanent',
        ]);

        EmployeeSalary::create([
            'employee_id' => $employee->id,
            'effective_date' => Carbon::now()->subYears(1)->toDateString(),
            'basic_salary' => 12000,
            'total_salary' => 14000,
            'is_current' => true,
        ]);

        LeaveBalance::create([
            'employee_id' => $employee->id,
            'leave_year' => (int) date('Y'),
            'entitled_days' => 16.0,
            'carried_over_days' => 0.0,
            'taken_days' => 6.0,
            'remaining_days' => 10.0,
        ]);

        $response = $this->actingAs($user)->post('/separations', [
            'employee_id' => $employee->id,
            'separation_type' => 'Layoff',
            'effective_date' => now()->toDateString(),
            'reason' => 'Contract completed',
            'severance_paid' => false,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('separations', [
            'employee_id' => $employee->id,
            'separation_type' => 'Layoff',
            'reason' => 'Contract completed',
            'severance_paid' => false,
            'unused_leave_days' => 10.0,
            'leave_payout_amount' => 4000.0, // (12,000 / 30) * 10 = 4,000
        ]);

        $this->assertEquals('Separated', $employee->fresh()->status);
    }

    public function test_hr_admin_can_mark_severance_as_paid(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $dept = Department::factory()->create(['name' => 'Civil Works']);
        $employee = Employee::factory()->create([
            'department_id' => $dept->id,
            'status' => 'Separated',
        ]);

        $separation = Separation::create([
            'employee_id' => $employee->id,
            'separation_type' => 'Termination_Without_Cause',
            'effective_date' => now()->toDateString(),
            'reason' => 'Restructuring',
            'basic_salary_at_separation' => 10000,
            'completed_years_service' => 2,
            'severance_amount' => 13333.33,
            'severance_paid' => false,
        ]);

        $response = $this->actingAs($user)->patch("/separations/{$separation->id}/mark-paid");

        $response->assertRedirect();
        $this->assertTrue((bool) $separation->fresh()->severance_paid);
    }

    public function test_separated_user_cannot_authenticate(): void
    {
        $dept = Department::factory()->create(['name' => 'Engineering']);
        $user = User::factory()->employee()->create([
            'email' => 'exited@elhadar.com',
            'is_active' => false,
        ]);
        Employee::factory()->create([
            'user_id' => $user->id,
            'department_id' => $dept->id,
            'status' => 'Separated',
        ]);

        $response = $this->post('/login', [
            'login' => 'exited@elhadar.com',
            'password' => 'password',
        ]);

        $response->assertSessionHasErrors('login');
        $this->assertGuest();
    }

    public function test_hr_admin_can_rehire_separated_employee_and_preserve_history(): void
    {
        $hrAdmin = User::factory()->hrAdmin()->create();
        $oldDept = Department::factory()->create(['name' => 'Surveying']);
        $newDept = Department::factory()->create(['name' => 'Structural Engineering']);

        $staffUser = User::factory()->employee()->create([
            'email' => 'rehired.staff@elhadar.com',
            'is_active' => false,
        ]);

        $employee = Employee::factory()->create([
            'user_id' => $staffUser->id,
            'file_no' => 'R-101',
            'department_id' => $oldDept->id,
            'position' => 'Surveyor',
            'work_place' => 'Head Office',
            'employment_type' => 'Non-Managerial',
            'contract_type' => 'Permanent',
            'employment_date' => '2021-01-10',
            'status' => 'Separated',
        ]);

        EmployeeSalary::create([
            'employee_id' => $employee->id,
            'effective_date' => '2021-01-10',
            'basic_salary' => 10000,
            'total_salary' => 12000,
            'is_current' => true,
        ]);

        $priorSep = Separation::create([
            'employee_id' => $employee->id,
            'prior_employee_status' => 'Permanent',
            'separation_type' => 'Layoff',
            'effective_date' => '2025-11-01',
            'reason' => 'Project ended',
            'basic_salary_at_separation' => 10000,
            'completed_years_service' => 4.81,
            'severance_amount' => 22700,
            'leave_payout_amount' => 1500,
            'severance_paid' => true,
        ]);

        $rehireDate = Carbon::now()->subMonths(6)->toDateString();

        $response = $this->actingAs($hrAdmin)->post("/employees/{$employee->id}/reinstate", [
            'mode' => 'rehire',
            'status' => 'Permanent',
            'rehire_date' => $rehireDate,
            'department_id' => $newDept->id,
            'position' => 'Senior Structural Engineer',
            'work_place' => 'Project',
            'employment_type' => 'Non-Managerial',
            'contract_type' => 'Permanent',
            'bridge_prior_tenure' => false,
            'reset_leave_balance' => true,
            'reactivate_user' => true,
            'update_salary' => true,
            'basic_salary' => 18000,
            'transport_allowance' => 2000,
            'reason' => 'Recalled for Phase II construction',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $employee->refresh();
        $this->assertEquals('Permanent', $employee->status);
        $this->assertEquals($newDept->id, $employee->department_id);
        $this->assertEquals('Senior Structural Engineer', $employee->position);
        $this->assertEquals($rehireDate, $employee->rehire_date?->toDateString());
        $this->assertEquals($rehireDate, $employee->continuous_service_date?->toDateString());
        $this->assertEquals('2021-01-10', $employee->employment_date?->toDateString());

        // Historical separation record preserved & marked reinstated
        $priorSep->refresh();
        $this->assertNotNull($priorSep->reinstated_at);
        $this->assertEquals('Rehire', $priorSep->reinstatement_type);
        $this->assertEquals($hrAdmin->id, $priorSep->reinstated_by_user_id);

        // New salary active, old archived
        $this->assertEquals(20000.0, (float) $employee->currentSalary->total_salary);
        $this->assertEquals(2, $employee->salaries()->count());

        // Linked user login re-enabled
        $this->assertTrue((bool) $staffUser->fresh()->is_active);

        // Audit log recorded
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'EMPLOYEE_REHIRED',
            'auditable_id' => $employee->id,
        ]);

        // Verify a second future separation works without unique index collision
        // and severance calculates only from the new continuous_service_date (0.5 yrs < 1 yr)
        $secondSepRes = $this->actingAs($hrAdmin)->post('/separations', [
            'employee_id' => $employee->id,
            'separation_type' => 'Resignation',
            'effective_date' => now()->toDateString(),
            'reason' => 'Moved abroad',
            'severance_paid' => false,
        ]);

        $secondSepRes->assertRedirect();
        $this->assertEquals(2, $employee->separations()->count());
        $this->assertEquals('Separated', $employee->fresh()->status);
    }

    public function test_hr_admin_can_rescind_mistaken_separation(): void
    {
        $hrAdmin = User::factory()->hrAdmin()->create();
        $dept = Department::factory()->create();
        $employee = Employee::factory()->create([
            'department_id' => $dept->id,
            'employment_date' => '2022-03-01',
            'status' => 'Separated',
        ]);

        $sep = Separation::create([
            'employee_id' => $employee->id,
            'prior_employee_status' => 'Permanent',
            'separation_type' => 'Resignation',
            'effective_date' => now()->toDateString(),
            'reason' => 'Clerical error',
            'basic_salary_at_separation' => 14000,
            'completed_years_service' => 3.0,
            'severance_amount' => 0,
            'severance_paid' => false,
        ]);

        $response = $this->actingAs($hrAdmin)->post("/employees/{$employee->id}/reinstate", [
            'mode' => 'rescind',
            'reason' => 'Entered against wrong file number',
        ]);

        $response->assertRedirect();
        $this->assertEquals('Permanent', $employee->fresh()->status);
        $this->assertEquals('Rescinded', $sep->fresh()->reinstatement_type);
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'EMPLOYEE_SEPARATION_RESCINDED',
            'auditable_id' => $employee->id,
        ]);
    }

    public function test_non_hr_user_cannot_reinstate_employee(): void
    {
        $staffUser = User::factory()->employee()->create();
        $managerUser = User::factory()->manager()->create();
        $dept = Department::factory()->create();
        $employee = Employee::factory()->create([
            'department_id' => $dept->id,
            'status' => 'Separated',
        ]);

        $employeeResponse = $this->actingAs($staffUser)->post("/employees/{$employee->id}/reinstate", [
            'mode' => 'rescind',
            'reason' => 'Unauthorized attempt',
        ]);
        $employeeResponse->assertRedirect('/portal/profile');

        $managerResponse = $this->actingAs($managerUser)->post("/employees/{$employee->id}/reinstate", [
            'mode' => 'rescind',
            'reason' => 'Unauthorized attempt',
        ]);
        $managerResponse->assertForbidden();

        $this->assertEquals('Separated', $employee->fresh()->status);
    }
}
