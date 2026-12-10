<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property-read int $id
 * @property int $employee_id
 * @property int $user_id
 * @property string $leave_type
 * @property Carbon $start_date
 * @property Carbon $end_date
 * @property float $requested_days
 * @property string $status
 * @property bool $is_deducted
 * @property float $days_deducted
 * @property int|null $assigned_to_user_id
 * @property-read Employee|null $employee
 */
class LeaveRequest extends Model
{
    use HasFactory;

    protected $fillable = [
        'employee_id',
        'user_id',
        'leave_type',
        'start_date',
        'start_date_ec',
        'end_date',
        'end_date_ec',
        'requested_days',
        'reason',
        'handover_employee_id',
        'assigned_to_user_id',
        'contact_phone',
        'attachment_path',
        'status',
        'is_deducted',
        'days_deducted',
        'reviewed_by',
        'reviewed_at',
        'reviewer_notes',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
            'requested_days' => 'decimal:1',
            'days_deducted' => 'decimal:1',
            'is_deducted' => 'boolean',
            'reviewed_at' => 'datetime',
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
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function handoverEmployee(): BelongsTo
    {
        return $this->belongsTo(Employee::class, 'handover_employee_id');
    }

    public function assignedApprover(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to_user_id');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
