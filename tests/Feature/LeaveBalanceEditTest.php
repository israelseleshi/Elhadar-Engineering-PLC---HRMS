<?php

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\LeaveBalance;
use App\Models\LeaveBalanceAdjustment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LeaveBalanceEditTest extends TestCase
{
    use RefreshDatabase;

    public function test_hr_admin_can_edit_leave_balance_and_history_is_recorded(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $employee = Employee::factory()->create([
            'status' => 'Permanent',
            'employment_date' => now()->subYears(2)->toDateString(),
        ]);

        $balance = LeaveBalance::create([
            'employee_id' => $employee->id,
            'leave_year' => (int) date('Y'),
            'entitled_days' => 16.0,
            'carried_over_days' => 2.0,
            'taken_days' => 4.0,
            'remaining_days' => 14.0,
        ]);

        $response = $this->actingAs($user)->patch("/leave/{$employee->id}/balance", [
            'entitled_days' => 20,
            'carried_over_days' => 5,
            'taken_days' => 2.5,
            'reason' => 'Corrected legacy imported balance',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('leave_balances', [
            'id' => $balance->id,
            'entitled_days' => 20.0,
            'carried_over_days' => 5.0,
            'taken_days' => 2.5,
            'remaining_days' => 22.5,
        ]);

        $adjustment = LeaveBalanceAdjustment::where('leave_balance_id', $balance->id)->first();
        $this->assertNotNull($adjustment);
        $this->assertEquals(16.0, (float) $adjustment->old_entitled_days);
        $this->assertEquals(20.0, (float) $adjustment->new_entitled_days);
        $this->assertEquals(2.0, (float) $adjustment->old_carried_over_days);
        $this->assertEquals(5.0, (float) $adjustment->new_carried_over_days);
        $this->assertEquals(4.0, (float) $adjustment->old_taken_days);
        $this->assertEquals(2.5, (float) $adjustment->new_taken_days);
        $this->assertEquals(14.0, (float) $adjustment->old_remaining_days);
        $this->assertEquals(22.5, (float) $adjustment->new_remaining_days);
        $this->assertEquals('Corrected legacy imported balance', $adjustment->reason);
        $this->assertEquals($user->id, $adjustment->adjusted_by);

        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'LEAVE_BALANCE_ADJUST',
            'auditable_type' => Employee::class,
            'auditable_id' => $employee->id,
        ]);
    }

    public function test_editing_creates_balance_when_none_exists_for_current_year(): void
    {
        $user = User::factory()->create(['role' => 'SysAdmin']);
        $employee = Employee::factory()->create([
            'status' => 'Permanent',
            'employment_date' => now()->subYears(1)->toDateString(),
        ]);

        $response = $this->actingAs($user)->patch("/leave/{$employee->id}/balance", [
            'entitled_days' => 16,
            'carried_over_days' => 3,
            'taken_days' => 1,
            'reason' => 'Initial balance adjustment',
        ]);

        $response->assertRedirect();

        $this->assertDatabaseHas('leave_balances', [
            'employee_id' => $employee->id,
            'leave_year' => (int) date('Y'),
            'entitled_days' => 16.0,
            'carried_over_days' => 3.0,
            'taken_days' => 1.0,
            'remaining_days' => 18.0,
        ]);

        $this->assertDatabaseCount('leave_balance_adjustments', 1);
        $this->assertDatabaseCount('audit_logs', 1);
    }

    public function test_manual_balance_edit_forbids_non_hr_roles(): void
    {
        $manager = User::factory()->create(['role' => 'Manager']);
        $employee = Employee::factory()->create(['status' => 'Permanent']);

        $response = $this->actingAs($manager)->patch("/leave/{$employee->id}/balance", [
            'entitled_days' => 30,
            'carried_over_days' => 10,
            'taken_days' => 0,
            'reason' => 'Unauthorized edit attempt',
        ]);

        $response->assertForbidden();
        $this->assertDatabaseCount('leave_balances', 0);
        $this->assertDatabaseCount('leave_balance_adjustments', 0);
    }

    public function test_leave_balance_edit_requires_reason_and_half_day_increments(): void
    {
        $user = User::factory()->create(['role' => 'HRAdmin']);
        $employee = Employee::factory()->create(['status' => 'Permanent']);

        $response = $this->actingAs($user)
            ->from('/leave')
            ->patch("/leave/{$employee->id}/balance", [
                'entitled_days' => '16.3',
                'carried_over_days' => -1,
                'taken_days' => 2,
                'reason' => '',
            ]);

        $response->assertRedirect('/leave');
        $response->assertSessionHasErrors(['entitled_days', 'carried_over_days', 'reason']);
        $this->assertDatabaseCount('leave_balances', 0);
        $this->assertDatabaseCount('leave_balance_adjustments', 0);
    }

    public function test_ledger_exposes_manage_permission_and_adjustment_history(): void
    {
        $admin = User::factory()->create(['role' => 'HRAdmin']);
        $employee = Employee::factory()->create([
            'status' => 'Permanent',
            'employment_date' => now()->subYears(2)->toDateString(),
        ]);

        $balance = LeaveBalance::create([
            'employee_id' => $employee->id,
            'leave_year' => (int) date('Y'),
            'entitled_days' => 17.0,
            'carried_over_days' => 0.0,
            'taken_days' => 1.0,
            'remaining_days' => 16.0,
        ]);

        $balance->adjustments()->create([
            'employee_id' => $employee->id,
            'leave_year' => (int) date('Y'),
            'old_entitled_days' => 17.0,
            'new_entitled_days' => 18.0,
            'old_carried_over_days' => 0.0,
            'new_carried_over_days' => 1.0,
            'old_taken_days' => 1.0,
            'new_taken_days' => 1.0,
            'old_remaining_days' => 16.0,
            'new_remaining_days' => 18.0,
            'reason' => 'Service verification correction',
            'adjusted_by' => $admin->id,
        ]);

        $response = $this->actingAs($admin)->get('/leave');

        $response->assertInertia(fn (Assert $page) => $page
            ->component('Leave/Index')
            ->where('canManageBalances', true)
            ->where('employees.data.0.balance_adjustments.0.reason', 'Service verification correction')
            ->where('employees.data.0.balance_adjustments.0.adjusted_by', $admin->name)
        );

        $manager = User::factory()->create(['role' => 'Manager']);
        $managerResponse = $this->actingAs($manager)->get('/leave');

        $managerResponse->assertInertia(fn (Assert $page) => $page
            ->component('Leave/Index')
            ->where('canManageBalances', false)
        );
    }
}
