<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/**
 * Shared helpers for the per-column table filters and sorting.
 */
final class TableFilter
{
    /**
     * Read a filter that accepts a list of values (array or comma separated string).
     *
     * @return array<int, string>
     */
    public static function values(Request $request, string $key): array
    {
        $raw = $request->input($key);

        if ($raw === null || $raw === '') {
            return [];
        }

        $values = is_array($raw) ? $raw : explode(',', (string) $raw);

        $values = array_map(static fn ($value): string => trim((string) $value), $values);

        return array_values(array_unique(array_filter($values, static fn (string $value): bool => $value !== '')));
    }

    /**
     * Apply an allow-listed sort to the query.
     *
     * @param  array<string, string|\Closure>  $allowed  public sort key => column name or order expression
     */
    public static function applySort(
        Builder $query,
        Request $request,
        array $allowed,
        string $default,
        string $defaultDirection = 'asc'
    ): void {
        $sortBy = (string) $request->input('sort_by', $default);
        $direction = strtolower((string) $request->input('sort_direction', $defaultDirection)) === 'desc' ? 'desc' : 'asc';

        if (! array_key_exists($sortBy, $allowed)) {
            $sortBy = $default;
            $direction = $defaultDirection;
        }

        if (! array_key_exists($sortBy, $allowed)) {
            return;
        }

        $column = $allowed[$sortBy];

        if ($column instanceof \Closure) {
            $column($query, $direction);

            return;
        }

        $query->orderBy($column, $direction);
    }
}
