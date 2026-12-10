<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\AuditLog;
use App\Models\LeaveRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Approves or rejects a leave request and keeps the balance, request and audit row in sync.
 */
class LeaveReviewService
{
    public function __construct(
        protected AnnualLeaveCalculationService $leaveService
    ) {}

    /**
     * @param  array<string, mixed>  $validated
     * @return array{type: string, message: string}
     */
    public function approve(LeaveRequest $leaveRequest, Request $request, array $validated): array
    {
        $user = $request->user();
        $deduct = (bool) ($validated['deduct_balance'] ?? true);
        $daysDeducted = $deduct ? (float) ($validated['days_to_deduct'] ?? $leaveRequest->requested_days) : 0.0;
        $oldValues = $leaveRequest->toArray();

        DB::transaction(function () use ($leaveRequest, $user, $validated, $oldValues, $deduct, $daysDeducted, $request): void {
            if ($deduct && $daysDeducted > 0) {
                $year = (int) date('Y');
                $statutory = $this->leaveService->calculateAnnualEntitlement($leaveRequest->employee);

                $balance = $leaveRequest->employee->leaveBalances()->firstOrCreate(
                    ['leave_year' => $year],
                    [
                        'entitled_days' => $statutory,
                        'carried_over_days' => 0,
                        'taken_days' => 0,
                        'remaining_days' => $statutory,
                    ]
                );

                $newTaken = $balance->taken_days + $daysDeducted;
                $newRemaining = max(0, ($balance->entitled_days + $balance->carried_over_days) - $newTaken);

                $balance->update([
                    'taken_days' => $newTaken,
                    'remaining_days' => $newRemaining,
                ]);
            }

            $leaveRequest->update([
                'status' => 'Approved',
                'is_deducted' => $deduct,
                'days_deducted' => $daysDeducted,
                'reviewed_by' => $user->id,
                'reviewed_at' => now(),
                'reviewer_notes' => $validated['reviewer_notes'] ?? null,
            ]);

            AuditLog::create([
                'user_id' => $user->id,
                'action' => 'LEAVE_REQUEST_APPROVED',
                'auditable_type' => LeaveRequest::class,
                'auditable_id' => $leaveRequest->id,
                'old_values' => $oldValues,
                'new_values' => $leaveRequest->fresh()->toArray(),
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);
        });

        return [
            'type' => 'success',
            'message' => $deduct
                ? "Leave request approved with {$daysDeducted} days deducted from annual balance."
                : 'Leave request approved as Excused / Special Leave (zero balance deduction).',
        ];
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array{type: string, message: string}
     */
    public function reject(LeaveRequest $leaveRequest, Request $request, array $validated): array
    {
        $user = $request->user();
        $oldValues = $leaveRequest->toArray();

        DB::transaction(function () use ($leaveRequest, $user, $validated, $oldValues, $request): void {
            $leaveRequest->update([
                'status' => 'Rejected',
                'is_deducted' => false,
                'days_deducted' => 0.0,
                'reviewed_by' => $user->id,
                'reviewed_at' => now(),
                'reviewer_notes' => $validated['reviewer_notes'],
            ]);

            AuditLog::create([
                'user_id' => $user->id,
                'action' => 'LEAVE_REQUEST_REJECTED',
                'auditable_type' => LeaveRequest::class,
                'auditable_id' => $leaveRequest->id,
                'old_values' => $oldValues,
                'new_values' => $leaveRequest->fresh()->toArray(),
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);
        });

        return [
            'type' => 'info',
            'message' => "Leave request rejected with reason: {$validated['reviewer_notes']}",
        ];
    }
}
