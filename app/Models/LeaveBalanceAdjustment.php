<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property-read int $id
 * @property int $leave_balance_id
 * @property int $employee_id
 * @property int $leave_year
 * @property float $old_entitled_days
 * @property float $new_entitled_days
 * @property float $old_carried_over_days
 * @property float $new_carried_over_days
 * @property float $old_taken_days
 * @property float $new_taken_days
 * @property float $old_remaining_days
 * @property float $new_remaining_days
 * @property string $reason
 * @property int|null $adjusted_by
 * @property-read LeaveBalance $leaveBalance
 * @property-read Employee $employee
 * @property-read User|null $adjustedBy
 */
class LeaveBalanceAdjustment extends Model
{
    protected $fillable = [
        'leave_balance_id',
        'employee_id',
        'leave_year',
        'old_entitled_days',
        'new_entitled_days',
        'old_carried_over_days',
        'new_carried_over_days',
        'old_taken_days',
        'new_taken_days',
        'old_remaining_days',
        'new_remaining_days',
        'reason',
        'adjusted_by',
    ];

    protected function casts(): array
    {
        return [
            'leave_year' => 'integer',
            'old_entitled_days' => 'decimal:1',
            'new_entitled_days' => 'decimal:1',
            'old_carried_over_days' => 'decimal:1',
            'new_carried_over_days' => 'decimal:1',
            'old_taken_days' => 'decimal:1',
            'new_taken_days' => 'decimal:1',
            'old_remaining_days' => 'decimal:1',
            'new_remaining_days' => 'decimal:1',
        ];
    }

    /**
     * @return BelongsTo<LeaveBalance, $this>
     */
    public function leaveBalance(): BelongsTo
    {
        return $this->belongsTo(LeaveBalance::class);
    }

    /**
     * @return BelongsTo<Employee, $this>
     */
    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function adjustedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'adjusted_by');
    }
}
