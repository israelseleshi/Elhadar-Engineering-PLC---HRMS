<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class ReinstateEmployeeRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return auth()->check() && in_array(auth()->user()?->role, ['HRAdmin', 'SysAdmin'], true);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'mode' => ['required', 'in:rehire,rescind'],
            'reason' => ['required', 'string', 'max:1000'],

            // Rehire-specific fields (required when mode = rehire)
            'status' => ['required_if:mode,rehire', 'nullable', 'in:Probation,Permanent,Contract'],
            'rehire_date' => ['required_if:mode,rehire', 'nullable', 'date'],
            'rehire_date_ec' => ['nullable', 'string', 'max:20'],
            'department_id' => ['required_if:mode,rehire', 'nullable', 'exists:departments,id'],
            'position' => ['required_if:mode,rehire', 'nullable', 'string', 'max:150'],
            'work_place' => ['required_if:mode,rehire', 'nullable', 'string', 'max:100'],
            'employment_type' => ['required_if:mode,rehire', 'nullable', 'in:Non-Managerial,Managerial'],
            'contract_type' => ['required_if:mode,rehire', 'nullable', 'in:Permanent,Contract,Daily'],
            'contract_end_date' => ['nullable', 'date', 'required_if:status,Contract'],
            'bridge_prior_tenure' => ['nullable', 'boolean'],
            'reset_leave_balance' => ['nullable', 'boolean'],
            'reactivate_user' => ['nullable', 'boolean'],

            // Optional new compensation package upon rehire
            'update_salary' => ['nullable', 'boolean'],
            'basic_salary' => ['required_if:update_salary,true', 'nullable', 'numeric', 'min:0'],
            'responsibility_allowance' => ['nullable', 'numeric', 'min:0'],
            'project_allowance' => ['nullable', 'numeric', 'min:0'],
            'position_allowance' => ['nullable', 'numeric', 'min:0'],
            'transport_allowance' => ['nullable', 'numeric', 'min:0'],
            'house_allowance' => ['nullable', 'numeric', 'min:0'],
            'mobile_allowance' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}
