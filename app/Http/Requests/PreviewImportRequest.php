<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class PreviewImportRequest extends FormRequest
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
            'file' => ['required', 'file', 'mimes:xlsx,xls,csv', 'max:10240'],
        ];
    }
}
