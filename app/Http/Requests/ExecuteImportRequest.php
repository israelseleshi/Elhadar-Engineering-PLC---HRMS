<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class ExecuteImportRequest extends FormRequest
{
    /**
     * Import tools are limited to HR administrators and system administrators.
     */
    public function authorize(): bool
    {
        return in_array($this->user()?->role, ['HRAdmin', 'SysAdmin'], true);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'records' => ['required', 'array', 'min:1'],
            'records.*.file_no' => ['required', 'string'],
            'records.*.full_name' => ['required', 'string'],
            'records.*.department_id' => ['required', 'exists:departments,id'],
            'records.*.position' => ['required', 'string'],
            'records.*.work_place' => ['required', 'string', 'max:100'],
            'records.*.gender' => ['required', 'in:Male,Female'],
            'records.*.basic_salary' => ['required', 'numeric', 'min:0'],
        ];
    }
}
