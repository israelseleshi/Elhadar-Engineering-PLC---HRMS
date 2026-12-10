<?php

declare(strict_types=1);

namespace App\Services;

/**
 * Shared value mapping rules for every HRMS import source
 * (Excel preview, Excel master list, Terminate JSON).
 */
class HrmsImportMappingService
{
    /**
     * Normalize a spreadsheet header cell into lower-case keywords.
     */
    public function normalizeHeader(string $header): string
    {
        return strtolower(trim((string) preg_replace('/[^A-Za-z0-9]/', '', $header)));
    }

    /**
     * Map a gender cell or header value to the two stored values.
     */
    public function normalizeGender(mixed $value): string
    {
        $raw = strtolower(trim((string) $value));

        return str_starts_with($raw, 'f') ? 'Female' : 'Male';
    }

    /**
     * Map a termination reason to the stored separation type.
     */
    public function resolveSeparationType(string $reason): string
    {
        $lower = strtolower($reason);

        if (str_contains($lower, 'probation')) {
            return 'Probation_Failed';
        }
        if (str_contains($lower, 'lay off') || str_contains($lower, 'layoff')) {
            return 'Layoff';
        }
        if (str_contains($lower, 'disappear') || str_contains($lower, 'abandon') || str_contains($lower, 'with cause')) {
            return 'Termination_With_Cause';
        }
        if (str_contains($lower, 'retire')) {
            return 'Retirement';
        }
        if (str_contains($lower, 'contract')) {
            return 'Contract_Expired';
        }

        return 'Resignation';
    }

    /**
     * Classify a job title as managerial or non-managerial staff.
     */
    public function resolveEmploymentType(string $position): string
    {
        $pos = strtolower($position);

        if (str_contains($pos, 'head') || str_contains($pos, 'director') || str_contains($pos, 'manager')
            || str_contains($pos, 'officer') || str_contains($pos, 'ceo')) {
            return 'Managerial';
        }

        return 'Non-Managerial';
    }

    /**
     * Trim a spreadsheet cell and drop the placeholder values used as blanks.
     */
    public function cleanString(mixed $value, int $maxLength = 150): ?string
    {
        if ($value === null) {
            return null;
        }

        $str = trim((string) $value);

        if ($str === '' || $str === '-' || $str === '0' || $str === '000' || str_starts_with($str, '=')) {
            return null;
        }

        return mb_substr($str, 0, $maxLength);
    }
}
