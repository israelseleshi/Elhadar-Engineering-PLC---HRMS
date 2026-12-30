<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateLeaveBalanceRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->isHRAdmin() ?? false;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'entitled_days' => ['required', 'numeric', 'min:0', 'max:100', $this->halfDayRule()],
            'carried_over_days' => ['required', 'numeric', 'min:0', 'max:100', $this->halfDayRule()],
            'taken_days' => ['required', 'numeric', 'min:0', 'max:100', $this->halfDayRule()],
            'reason' => ['required', 'string', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'entitled_days.required' => 'Statutory entitlement is required.',
            'carried_over_days.required' => 'Carried over days is required.',
            'taken_days.required' => 'Taken days is required.',
            'reason.required' => 'A reason is required for every leave balance adjustment.',
        ];
    }

    private function halfDayRule(): \Closure
    {
        return function (string $attribute, mixed $value, \Closure $fail): void {
            if (! is_numeric($value)) {
                return;
            }

            if (abs(round((float) $value * 2) - ((float) $value * 2)) > 0.001) {
                $fail('Days must be recorded in half-day increments (e.g. 0.5, 1.0, 1.5).');
            }
        };
    }
}
