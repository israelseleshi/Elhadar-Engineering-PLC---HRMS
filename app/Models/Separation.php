<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Separation extends Model
{
    use HasFactory;

    protected $fillable = [
        'employee_id',
        'prior_employee_status',
        'separation_type',
        'effective_date',
        'termination_date_ec',
        'reason',
        'basic_salary_at_separation',
        'completed_years_service',
        'severance_amount',
        'severance_paid',
        'unused_leave_days',
        'leave_payout_amount',
        'reinstated_at',
        'reinstatement_type',
        'reinstatement_effective_date',
        'reinstatement_effective_date_ec',
        'reinstatement_reason',
        'reinstated_by_user_id',
    ];

    protected function casts(): array
    {
        return [
            'effective_date' => 'date:Y-m-d',
            'basic_salary_at_separation' => 'decimal:2',
            'completed_years_service' => 'decimal:2',
            'severance_amount' => 'decimal:2',
            'severance_paid' => 'boolean',
            'unused_leave_days' => 'decimal:1',
            'leave_payout_amount' => 'decimal:2',
            'reinstated_at' => 'datetime',
            'reinstatement_effective_date' => 'date:Y-m-d',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function reinstatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reinstated_by_user_id');
    }

    /**
     * Exclude separations that were later rescinded due to administrative reversal.
     */
    public function scopeNotRescinded($query)
    {
        return $query->where(function ($q) {
            $q->whereNull('reinstatement_type')
                ->orWhere('reinstatement_type', '!=', 'Rescinded');
        });
    }
}
