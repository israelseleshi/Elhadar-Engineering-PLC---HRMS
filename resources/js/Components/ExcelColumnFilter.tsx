import React, { useState, useMemo, useEffect } from 'react';
import {
    RiArrowDownLine,
    RiArrowUpLine,
    RiCloseLine,
    RiFilterLine,
    RiRefreshLine,
    RiSearchLine,
} from '@remixicon/react';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Checkbox } from '@/Components/boardui/components/base/checkbox/checkbox';
import { Input } from '@/Components/boardui/components/base/input/input';
import { Popover, PopoverTrigger } from '@/Components/boardui/components/base/popover/popover';
import { cx } from '@/Components/boardui/utils/cx';

export interface FilterOption {
    label: string;
    value: string;
    count?: number;
}

export interface ExcelColumnFilterProps {
    title: string;
    columnKey?: string;
    options?: FilterOption[];
    selectedValues?: string[];
    onApply?: (values: string[]) => void;
    onReset?: () => void;
    enableSort?: boolean;
    sortKey?: string;
    currentSortBy?: string;
    currentSortDir?: 'asc' | 'desc';
    onSort?: (sortKey: string, direction: 'asc' | 'desc') => void;
    align?: 'start' | 'center' | 'end';
    className?: string;
}

export default function ExcelColumnFilter({
    title,
    columnKey,
    options = [],
    selectedValues = [],
    onApply,
    onReset,
    enableSort = false,
    sortKey,
    currentSortBy,
    currentSortDir = 'asc',
    onSort,
    align = 'start',
    className,
}: ExcelColumnFilterProps) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [tempSelected, setTempSelected] = useState<string[]>(selectedValues);

    useEffect(() => {
        setTempSelected(selectedValues);
        if (!open) {
            setSearch('');
        }
    }, [selectedValues, open]);

    const isSortedThisColumn = Boolean(enableSort && sortKey && currentSortBy === sortKey);
    const isFiltered = Boolean(selectedValues && selectedValues.length > 0);

    const filteredOptions = useMemo(() => {
        if (!search.trim()) return options;
        const q = search.toLowerCase();
        return options.filter(
            (opt) => opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q),
        );
    }, [options, search]);

    const allVisibleSelected = useMemo(() => {
        if (filteredOptions.length === 0) return false;
        return filteredOptions.every((opt) => tempSelected.includes(opt.value));
    }, [filteredOptions, tempSelected]);

    const someVisibleSelected = useMemo(() => {
        if (filteredOptions.length === 0) return false;
        return filteredOptions.some((opt) => tempSelected.includes(opt.value)) && !allVisibleSelected;
    }, [filteredOptions, tempSelected, allVisibleSelected]);

    const toggleSelectAll = () => {
        if (allVisibleSelected) {
            const visibleValues = new Set(filteredOptions.map((o) => o.value));
            setTempSelected((prev) => prev.filter((val) => !visibleValues.has(val)));
        } else {
            const newSet = new Set(tempSelected);
            filteredOptions.forEach((o) => newSet.add(o.value));
            setTempSelected(Array.from(newSet));
        }
    };

    const toggleOption = (val: string) => {
        setTempSelected((prev) =>
            prev.includes(val) ? prev.filter((v) => v !== val) : [...prev, val],
        );
    };

    const handleApply = () => {
        onApply?.(tempSelected);
        setOpen(false);
    };

    const handleClear = () => {
        setTempSelected([]);
        onReset?.();
        setOpen(false);
    };

    const handleSortClick = (direction: 'asc' | 'desc') => {
        if (sortKey && onSort) {
            onSort(sortKey, direction);
            setOpen(false);
        }
    };

    const placement =
        align === 'start' ? 'bottom start' : align === 'end' ? 'bottom end' : 'bottom';

    return (
        <PopoverTrigger isOpen={open} onOpenChange={setOpen}>
            <Button
                variant="ghost"
                size="xs"
                aria-label={`Filter by ${title}`}
                title={`Filter by ${title}`}
                className={cx(
                    'group -mx-1 h-auto rounded-sm px-1 py-0.5 text-caption-1-semibold text-text-secondary hover:text-text-primary',
                    (isFiltered || isSortedThisColumn) && 'font-bold text-text-primary',
                    className,
                )}
                leadingIcon={RiFilterLine}
            >
                <span className="inline-flex items-center gap-1 truncate">
                    <span className="truncate">{title}</span>
                    {isSortedThisColumn ? (
                        currentSortDir === 'asc' ? (
                            <RiArrowUpLine className="size-3 shrink-0 text-primary" aria-hidden />
                        ) : (
                            <RiArrowDownLine className="size-3 shrink-0 text-primary" aria-hidden />
                        )
                    ) : null}
                    {isFiltered ? (
                        <span className="inline-flex h-3.5 min-w-[15px] items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-white">
                            {selectedValues.length}
                        </span>
                    ) : null}
                </span>
            </Button>

            <Popover
                placement={placement}
                aria-label={`Filter and sort ${title}`}
                className="w-64"
                dialogClassName="gap-0 p-0"
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-border-table bg-background-secondary-default px-3 py-2.5">
                    <span className="text-body-2-semibold tracking-tight text-text-primary">
                        Filter &amp; Sort: {title}
                    </span>
                    {isFiltered || tempSelected.length > 0 ? (
                        <Button
                            variant="ghost"
                            size="xs"
                            onClick={handleClear}
                            leadingIcon={RiRefreshLine}
                        >
                            Reset
                        </Button>
                    ) : null}
                </div>

                {/* Optional Sort Actions */}
                {enableSort && sortKey && onSort ? (
                    <div className="space-y-0.5 border-b border-border-table bg-background-primary-default p-1">
                        <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => handleSortClick('asc')}
                            leadingIcon={RiArrowUpLine}
                            className={cx(
                                'w-full justify-start',
                                isSortedThisColumn && currentSortDir === 'asc' && 'bg-background-secondary-default text-primary',
                            )}
                        >
                            Sort Ascending (A to Z / Low to High)
                        </Button>
                        <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => handleSortClick('desc')}
                            leadingIcon={RiArrowDownLine}
                            className={cx(
                                'w-full justify-start',
                                isSortedThisColumn && currentSortDir === 'desc' && 'bg-background-secondary-default text-primary',
                            )}
                        >
                            Sort Descending (Z to A / High to Low)
                        </Button>
                    </div>
                ) : null}

                {/* Checkbox Options List */}
                {options.length > 0 ? (
                    <div>
                        {options.length > 5 ? (
                            <div className="relative border-b border-border-table p-2">
                                <Input
                                    aria-label={`Search ${title}`}
                                    value={search}
                                    onChange={(value) => setSearch(value)}
                                    placeholder={`Search ${title}...`}
                                    leadingIcon={RiSearchLine}
                                    fieldClassName="h-8 rounded-lg"
                                    className="[&_input]:text-caption-1-regular"
                                />
                                {search ? (
                                    <button
                                        type="button"
                                        onClick={() => setSearch('')}
                                        aria-label="Clear search"
                                        className="absolute end-4 top-1/2 -translate-y-1/2 text-text-tertiary hover:text-text-primary"
                                    >
                                        <RiCloseLine className="size-3.5" aria-hidden />
                                    </button>
                                ) : null}
                            </div>
                        ) : null}

                        <div className="flex items-center gap-2 border-b border-border-table bg-background-secondary-default/50 px-3 py-1.5">
                            <Checkbox
                                id={`${columnKey || title}-select-all`}
                                size="sm"
                                isSelected={allVisibleSelected}
                                isIndeterminate={someVisibleSelected}
                                onChange={toggleSelectAll}
                            >
                                <span className="text-caption-1-medium text-text-secondary">
                                    (Select All {search ? 'Filtered' : ''})
                                </span>
                            </Checkbox>
                        </div>

                        <div className="max-h-48 divide-y divide-border-table/40 overflow-y-auto p-1">
                            {filteredOptions.length === 0 ? (
                                <div className="py-4 text-center text-caption-1-regular text-text-tertiary">
                                    No values match &ldquo;{search}&rdquo;
                                </div>
                            ) : (
                                filteredOptions.map((opt) => {
                                    const checked = tempSelected.includes(opt.value);
                                    return (
                                        <div
                                            key={opt.value}
                                            className="flex items-center gap-2 rounded-md px-2.5 py-1.5 transition-colors hover:bg-background-secondary-default"
                                        >
                                            <Checkbox
                                                id={`${columnKey || title}-${opt.value}`}
                                                size="sm"
                                                isSelected={checked}
                                                onChange={() => toggleOption(opt.value)}
                                            >
                                                <span className="flex min-w-0 flex-1 items-center justify-between gap-2 text-caption-1-regular text-text-primary">
                                                    <span className="truncate" title={opt.label}>
                                                        {opt.label}
                                                    </span>
                                                    {typeof opt.count === 'number' ? (
                                                        <span className="text-caption-2-medium tabular-nums text-text-tertiary">
                                                            {opt.count}
                                                        </span>
                                                    ) : null}
                                                </span>
                                            </Checkbox>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-border-table bg-background-secondary-default px-3 py-2">
                            <span className="text-caption-2-medium text-text-tertiary">
                                {tempSelected.length} of {options.length} selected
                            </span>
                            <div className="flex items-center gap-1.5">
                                <Button
                                    variant="ghost"
                                    size="xs"
                                    onClick={() => setOpen(false)}
                                >
                                    Cancel
                                </Button>
                                <Button variant="primary" size="xs" onClick={handleApply}>
                                    Apply
                                </Button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex justify-end border-t border-border-table bg-background-secondary-default p-2">
                        <Button variant="ghost" size="xs" onClick={() => setOpen(false)}>
                            Close
                        </Button>
                    </div>
                )}
            </Popover>
        </PopoverTrigger>
    );
}
