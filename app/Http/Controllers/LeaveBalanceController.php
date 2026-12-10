<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\AdjustLeaveBalanceRequest;
use App\Http\Requests\ReviewLeaveRequest;
use App\Models\Employee;
use App\Models\LeaveRequest;
use App\Services\AnnualLeaveCalculationService;
use App\Services\LeaveLedgerService;
use App\Services\LeaveReviewService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LeaveBalanceController extends Controller
{
    public function __construct(
        protected AnnualLeaveCalculationService $leaveService,
        protected LeaveReviewService $reviewService
    ) {}

    /**
     * Display the statutory annual leave ledger and balances.
     */
    public function index(Request $request, LeaveLedgerService $ledger): Response
    {
        return Inertia::render('Leave/Index', $ledger->indexData($request));
    }

    /**
     * Display the dedicated Leave Requests review dashboard for managerial staff.
     */
    public function managerialIndex(Request $request, LeaveLedgerService $ledger): Response
    {
        $user = $request->user();
        abort_unless($user->canApproveLeave(), 403, 'Unauthorized access: leave approvals are restricted to managerial staff.');

        return Inertia::render('Portal/LeaveRequests', $ledger->managerialData($user));
    }

    /**
     * Review an employee leave request (Approve & Deduct, Approve Excused, or Reject).
     */
    public function reviewRequest(ReviewLeaveRequest $request, LeaveRequest $leaveRequest): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->canApproveLeave(), 403, 'Unauthorized access: leave approvals are restricted to managerial staff.');

        // Prevent self-approval
        if ($user->employee && $leaveRequest->employee_id === $user->employee->id) {
            return back()->withErrors(['decision' => 'You cannot approve or reject your own leave request.']);
        }
        if ($leaveRequest->user_id === $user->id) {
            return back()->withErrors(['decision' => 'You cannot approve or reject your own leave request.']);
        }

        // Check department scope
        if ($user->getManagerialScope() === 'department' && $user->employee?->department_id) {
            $isAssignedToMe = (int) $leaveRequest->assigned_to_user_id === (int) $user->id;
            if (! $isAssignedToMe && $leaveRequest->employee?->department_id !== $user->employee->department_id) {
                abort(403, 'You are only authorized to review leave requests within your department or specifically assigned to you.');
            }
        }

        $validated = $request->validated();

        if ($validated['decision'] === 'reject' && empty($validated['reviewer_notes'])) {
            return back()->withErrors(['reviewer_notes' => 'A rejection reason is required when rejecting a leave request.']);
        }

        $result = $validated['decision'] === 'approve'
            ? $this->reviewService->approve($leaveRequest, $request, $validated)
            : $this->reviewService->reject($leaveRequest, $request, $validated);

        return back()->with($result['type'], $result['message']);
    }

    /**
     * Deduct taken annual leave days from an employee's ledger.
     */
    public function adjust(AdjustLeaveBalanceRequest $request, Employee $employee): RedirectResponse
    {
        $year = (int) date('Y');
        $statutory = $this->leaveService->calculateAnnualEntitlement($employee);

        $balance = $employee->leaveBalances()->firstOrCreate(
            ['leave_year' => $year],
            [
                'entitled_days' => $statutory,
                'carried_over_days' => 0,
                'taken_days' => 0,
                'remaining_days' => $statutory,
            ]
        );

        $deducted = (float) $request->validated('days_deducted');
        $newTaken = $balance->taken_days + $deducted;
        $newRemaining = max(0, ($balance->entitled_days + $balance->carried_over_days) - $newTaken);

        $balance->update([
            'taken_days' => $newTaken,
            'remaining_days' => $newRemaining,
        ]);

        return back()->with('success', "Recorded {$deducted} days leave for {$employee->full_name}. Remaining balance: {$newRemaining} working days.");
    }
}
