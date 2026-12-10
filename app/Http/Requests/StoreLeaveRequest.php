<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreLeaveRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'leave_type' => ['required', 'string', 'in:Annual,Sick,Mourning,Marriage,Paternity,Maternity,Compassionate,Unpaid'],
            'start_date' => ['required', 'date'],
            'start_date_ec' => ['required', 'string', 'max:30'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'end_date_ec' => ['required', 'string', 'max:30'],
            'requested_days' => ['required', 'numeric', 'min:0.5', 'max:120'],
            'reason' => ['required', 'string', 'max:1000'],
            'handover_employee_id' => ['nullable', 'exists:employees,id'],
            'assigned_to_user_id' => [
                'nullable',
                'exists:users,id',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    $user = $this->user();

                    if ($value && (int) $value === (int) $user->id) {
                        $fail('You cannot assign yourself as the approving manager.');
                    }

                    if ($value) {
                        $approver = User::find($value);
                        if (! $approver?->canApproveLeave()) {
                            $fail('The selected staff member does not have leave approval authority.');
                        }
                    }
                },
            ],
            'contact_phone' => ['nullable', 'string', 'max:50'],
            'attachment' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:5120'],
        ];
    }
}
