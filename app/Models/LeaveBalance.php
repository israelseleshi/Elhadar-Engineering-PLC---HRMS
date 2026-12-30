<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property-read int $id
 * @property int $employee_id
 * @property int $leave_year
 * @property float $entitled_days
 * @property float $carried_over_days
 * @property float $taken_days
 * @property float $remaining_days
 * @property-read Employee $employee
 */
class LeaveBalance extends Model
{
    use HasFactory;

    protected $fillable = [
        'employee_id',
        'leave_year',
        'entitled_days',
        'carried_over_days',
        'taken_days',
        'remaining_days',
    ];

    protected function casts(): array
    {
        return [
            'leave_year' => 'integer',
            'entitled_days' => 'decimal:1',
            'carried_over_days' => 'decimal:1',
            'taken_days' => 'decimal:1',
            'remaining_days' => 'decimal:1',
        ];
    }

    /**
     * @return BelongsTo<Employee, $this>
     */
    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    /**
     * @return HasMany<LeaveBalanceAdjustment, $this>
     */
    public function adjustments(): HasMany
    {
        return $this->hasMany(LeaveBalanceAdjustment::class);
    }
}
