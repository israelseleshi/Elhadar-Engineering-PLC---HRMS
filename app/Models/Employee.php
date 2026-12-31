<?php

declare(strict_types=1);

namespace App\Models;

use App\Observers\EmployeeObserver;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property-read int $id
 * @property int|null $user_id
 * @property string $file_no
 * @property string $full_name
 * @property string $position
 * @property string $work_place
 * @property string $status
 * @property int|null $department_id
 * @property float|null $basic_salary
 * @property \Illuminate\Support\Carbon|null $employment_date
 * @property string|null $profile_photo_path
 * @property-read string|null $profile_photo_url
 * @property-read int|null $age
 * @property float $total_available
 * @property float $display_entitlement
 * @property float $display_taken
 * @property float $display_remaining
 * @property float $statutory_entitlement
 * @property float $max_carryover
 * @property float $display_entitlement
 * @property float $total_available
 * @property float $display_taken
 * @property float $display_remaining
 * @property float $carried_over_days
 * @property float $available_annual_days
 * @property float $carried_over_days
 * @property array<int, array{id: int, created_at: string|null, adjusted_by: string, reason: string, old: array{entitled_days: float, carried_over_days: float, taken_days: float, remaining_days: float}, new: array{entitled_days: float, carried_over_days: float, taken_days: float, remaining_days: float}}> $balance_adjustments
 * @property int|null $days_until_expiration
 * @property bool $is_expired
 * @property bool $is_critical
 * @property int|null $days_remaining
 * @property bool $is_urgent
 * @property bool $is_overdue
 * @property int $count
 * @property-read Department|null $department
 * @property-read EmployeeSalary|null $currentSalary
 * @property-read LeaveBalance|null $currentLeaveBalance
 * @property-read Collection<int, LeaveBalance> $leaveBalances
 * @property-read Collection<int, LeaveRequest> $leaveRequests
 * @property-read Separation|null $separation
 */
#[ObservedBy([EmployeeObserver::class])]
class Employee extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id',
        'file_no',
        'employee_id_no',
        'full_name',
        'gender',
        'education_status',
        'institution',
        'graduation_year_ec',
        'professional_license',
        'cost_sharing_status',
        'department_id',
        'position',
        'work_place',
        'company_experience',
        'previous_experience',
        'total_experience',
        'performance_score_round_1',
        'performance_score_round_2',
        'disciplinary_action',
        'employment_type',
        'contract_type',
        'employment_date_ec',
        'employment_date',
        'rehire_date_ec',
        'rehire_date',
        'continuous_service_date',
        'birth_date_ec',
        'birth_date',
        'probation_end_date',
        'probation_status',
        'permanent_status_date',
        'contract_end_date',
        'retirement_date',
        'status',
        'grade',
        'step',
        'social_security_no',
        'poessa_no',
        'psssa_no',
        'marital_status',
        'phone',
        'email',
        'region',
        'city',
        'sub_city',
        'woreda',
        'house_no',
        'emergency_contact_name',
        'emergency_contact_relationship',
        'emergency_contact_phone',
        'tin_no',
        'bank_name',
        'bank_account_no',
        'plate_number',
        'remarks',
        'profile_photo_path',
    ];

    protected $appends = [
        'profile_photo_url',
        'age',
    ];

    protected function casts(): array
    {
        return [
            'employment_date' => 'date:Y-m-d',
            'rehire_date' => 'date:Y-m-d',
            'continuous_service_date' => 'date:Y-m-d',
            'birth_date' => 'date:Y-m-d',
            'probation_end_date' => 'date:Y-m-d',
            'permanent_status_date' => 'date:Y-m-d',
            'contract_end_date' => 'date:Y-m-d',
            'retirement_date' => 'date:Y-m-d',
        ];
    }

    protected function age(): Attribute
    {
        return Attribute::make(
            get: fn () => $this->birth_date ? Carbon::parse($this->birth_date)->age : null
        );
    }

    protected function profilePhotoUrl(): Attribute
    {
        return Attribute::make(
            get: fn () => $this->profile_photo_path
                ? asset('storage/'.$this->profile_photo_path)
                : null
        );
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Department, $this>
     */
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    /**
     * @return HasMany<EmployeeSalary, $this>
     */
    public function salaries(): HasMany
    {
        return $this->hasMany(EmployeeSalary::class);
    }

    /**
     * @return HasOne<EmployeeSalary, $this>
     */
    public function currentSalary(): HasOne
    {
        return $this->hasOne(EmployeeSalary::class)->where('is_current', true)->latestOfMany();
    }

    /**
     * @return HasMany<TrainingRecord, $this>
     */
    public function trainingRecords(): HasMany
    {
        return $this->hasMany(TrainingRecord::class);
    }

    /**
     * @return HasMany<LeaveBalance, $this>
     */
    public function leaveBalances(): HasMany
    {
        return $this->hasMany(LeaveBalance::class);
    }

    /**
     * @return HasOne<LeaveBalance, $this>
     */
    public function currentLeaveBalance(): HasOne
    {
        $year = (int) date('Y');

        return $this->hasOne(LeaveBalance::class)->where('leave_year', $year);
    }

    /**
     * @return HasOne<Separation, $this>
     */
    public function separation(): HasOne
    {
        return $this->hasOne(Separation::class)->latestOfMany('effective_date');
    }

    /**
     * @return HasMany<Separation, $this>
     */
    public function separations(): HasMany
    {
        return $this->hasMany(Separation::class)->orderByDesc('effective_date');
    }

    /**
     * Resolve the start date for current continuous statutory service (rehire stint or original hire).
     */
    public function effectiveServiceStartDate(): Carbon
    {
        return Carbon::parse($this->continuous_service_date ?? $this->employment_date)->startOfDay();
    }

    /**
     * @return HasMany<Promotion, $this>
     */
    public function promotions(): HasMany
    {
        return $this->hasMany(Promotion::class);
    }

    /**
     * @return HasMany<ContractRenewal, $this>
     */
    public function contractRenewals(): HasMany
    {
        return $this->hasMany(ContractRenewal::class);
    }

    /**
     * @return HasMany<DataCorrectionReport, $this>
     */
    public function dataCorrectionReports(): HasMany
    {
        return $this->hasMany(DataCorrectionReport::class);
    }

    /**
     * @return HasMany<LeaveRequest, $this>
     */
    public function leaveRequests(): HasMany
    {
        return $this->hasMany(LeaveRequest::class);
    }

    /**
     * Determine whether this employee belongs to the managerial staff tier:
     * Division Head, Department Manager, Director, DCEO, Chief Officer, or CEO.
     */
    public function isManagerial(): bool
    {
        if (! $this->position) {
            return false;
        }

        $pos = trim($this->position);

        if (strcasecmp($pos, 'Chief Surveyor') === 0) {
            return false;
        }

        return (bool) preg_match('/(\bCEO\b|\bDCEO\b|Chief\s+.*Officer|Director|Departm.*Manager|Development\s+Manager|Division\s+(Head|Manager)|Project\s+Manager)/i', $pos);
    }

    /**
     * Get the standardized managerial classification level.
     */
    public function getManagerialLevel(): ?string
    {
        if (! $this->position) {
            return null;
        }

        $pos = trim($this->position);

        if (strcasecmp($pos, 'Chief Surveyor') === 0) {
            return null;
        }

        if (preg_match('/\bCEO\b/i', $pos) && ! preg_match('/\bDCEO\b/i', $pos)) {
            return 'CEO';
        }
        if (preg_match('/\bDCEO\b/i', $pos)) {
            return 'DCEO';
        }
        if (preg_match('/Chief\s+.*Officer/i', $pos)) {
            return 'Chief Officer';
        }
        if (preg_match('/Director/i', $pos)) {
            return 'Director';
        }
        if (preg_match('/(Departm.*Manager|Development\s+Manager)/i', $pos)) {
            return 'Department Manager';
        }
        if (preg_match('/Division\s+(Head|Manager)/i', $pos)) {
            return 'Division Head';
        }
        if (preg_match('/Project\s+Manager/i', $pos)) {
            return 'Project Manager';
        }

        return null;
    }

    // Scopes
    /**
     * @param  Builder<Employee>  $query
     * @return Builder<Employee>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', '!=', 'Separated');
    }

    /**
     * @param  Builder<Employee>  $query
     * @return Builder<Employee>
     */
    public function scopePermanent(Builder $query): Builder
    {
        return $query->where('status', 'Permanent');
    }

    /**
     * @param  Builder<Employee>  $query
     * @return Builder<Employee>
     */
    public function scopeProbationary(Builder $query): Builder
    {
        return $query->where('status', 'Probation');
    }

    /**
     * @param  Builder<Employee>  $query
     * @return Builder<Employee>
     */
    public function scopeProjectStaff(Builder $query): Builder
    {
        return $query->where('work_place', 'Project');
    }

    /**
     * @param  Builder<Employee>  $query
     * @return Builder<Employee>
     */
    public function scopeHeadOfficeStaff(Builder $query): Builder
    {
        return $query->where('work_place', 'Head Office');
    }
}
