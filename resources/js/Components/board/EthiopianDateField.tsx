import { useEffect, useMemo, useState } from 'react';
import { parseDate } from '@internationalized/date';
import { DatePicker } from '@/Components/boardui/components/base/date-picker/date-picker';
import { Input } from '@/Components/boardui/components/base/input/input';
import {
    SegmentedControl,
    SegmentedControlItem,
} from '@/Components/boardui/components/base/segmented-control/segmented-control';
import { Select, SelectItem } from '@/Components/boardui/components/base/select/select';
import { cx } from '@/Components/boardui/utils/cx';
import { ETHIOPIAN_MONTHS, ecToGc, formatEthiopianDisplay, gcToEc } from '@/lib/ethiopianDate';

export interface EthiopianDateFieldProps {
    /** Gregorian ISO date (YYYY-MM-DD). */
    value?: string;
    /** Ethiopian date (YYYY-MM-DD), derived from `value` when omitted. */
    valueEc?: string;
    /** Called with both the Gregorian and Ethiopian ISO strings. */
    onChange?: (gcDate: string, ecDate: string) => void;
    label?: string;
    required?: boolean;
    isDisabled?: boolean;
    className?: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

function parseEcParts(ecValue: string | null): { year: string; month: string; day: string } | null {
    if (!ecValue || !ecValue.includes('-')) return null;
    const [y, m, d] = ecValue.trim().split('-').map(Number);
    if (!y || !m || !d || Number.isNaN(y) || Number.isNaN(m) || Number.isNaN(d)) return null;
    return { year: String(y), month: String(m), day: String(d) };
}

function daysInEthiopianMonth(month: number): number {
    return month === 13 ? 6 : 30;
}

/**
 * Board UI date field with a Gregorian / Ethiopian (E.C.) dual-mode adapter.
 * Gregorian mode uses Board UI `DatePicker` (CalendarDate) and displays the
 * exact Ethiopian equivalent; Ethiopian mode offers month/day/year controls
 * and emits the exact Gregorian equivalent via `ecToGc`.
 */
export function EthiopianDateField({
    value = '',
    valueEc = '',
    onChange,
    label,
    required = false,
    isDisabled = false,
    className,
}: EthiopianDateFieldProps) {
    const [mode, setMode] = useState<'GC' | 'EC'>('GC');
    const [gcDate, setGcDate] = useState(value);
    const [ecYear, setEcYear] = useState('2017');
    const [ecMonth, setEcMonth] = useState('1');
    const [ecDay, setEcDay] = useState('1');

    useEffect(() => {
        setGcDate(value);
    }, [value]);

    const derivedEc = useMemo(() => {
        if (valueEc) return valueEc;
        if (!gcDate) return '';
        return gcToEc(gcDate) ?? '';
    }, [valueEc, gcDate]);

    useEffect(() => {
        const parts = parseEcParts(derivedEc);
        if (parts) {
            setEcYear(parts.year);
            setEcMonth(parts.month);
            setEcDay(parts.day);
        }
    }, [derivedEc]);

    const calendarValue = useMemo(() => {
        if (!gcDate || !/^\d{4}-\d{2}-\d{2}$/.test(gcDate)) return null;
        try {
            return parseDate(gcDate);
        } catch {
            return null;
        }
    }, [gcDate]);

    const emitEc = (nextEc: string, nextGc: string) => {
        onChange?.(nextGc, nextEc);
    };

    const handleGcChange = (next: { toString(): string } | null) => {
        const nextGc = next ? next.toString() : '';
        setGcDate(nextGc);
        if (!nextGc) {
            emitEc('', '');
            return;
        }
        emitEc(gcToEc(nextGc) ?? '', nextGc);
    };

    const updateEc = (year: string, month: string, day: string) => {
        setEcYear(year);
        setEcMonth(month);
        setEcDay(day);

        const numericYear = parseInt(year, 10);
        const numericMonth = parseInt(month, 10);
        const numericDay = parseInt(day, 10);
        if (!numericYear || numericYear < 1 || !numericMonth || !numericDay) return;

        const maxDay = daysInEthiopianMonth(numericMonth);
        const safeDay = Math.min(Math.max(1, numericDay), maxDay);
        const ec = `${String(numericYear).padStart(4, '0')}-${pad(numericMonth)}-${pad(safeDay)}`;
        const gc = ecToGc(ec);
        if (gc) {
            setGcDate(gc);
            emitEc(ec, gc);
        }
    };

    const ethiopianDisplay = gcDate ? formatEthiopianDisplay(gcToEc(gcDate)) : null;
    const gregorianDisplay = derivedEc ? ecToGc(derivedEc) : null;
    const monthNumber = parseInt(ecMonth, 10) || 1;
    const dayOptions = Array.from({ length: daysInEthiopianMonth(monthNumber) }, (_, i) => i + 1);

    return (
        <div className={cx('flex flex-col gap-1.5', className)}>
            <div className="flex flex-wrap items-center justify-between gap-2">
                {label ? (
                    <span className="text-body-medium text-text-primary">
                        {label}
                        {required ? <span className="ml-0.5 text-text-error-primary">*</span> : null}
                    </span>
                ) : (
                    <span />
                )}
                <SegmentedControl
                    aria-label="Calendar system"
                    selectedKeys={new Set([mode])}
                    onSelectionChange={(keys) => {
                        const next = [...keys][0];
                        if (next === 'GC' || next === 'EC') setMode(next);
                    }}
                    isDisabled={isDisabled}
                >
                    <SegmentedControlItem id="GC">G.C.</SegmentedControlItem>
                    <SegmentedControlItem id="EC">E.C.</SegmentedControlItem>
                </SegmentedControl>
            </div>

            {mode === 'GC' ? (
                <div className="flex flex-col gap-1">
                    <DatePicker
                        value={calendarValue}
                        onChange={handleGcChange}
                        isDisabled={isDisabled}
                        aria-label={label ? `${label} (Gregorian date)` : 'Gregorian date'}
                    />
                    {ethiopianDisplay ? (
                        <p className="text-caption-1-medium text-primary">E.C. {ethiopianDisplay}</p>
                    ) : null}
                </div>
            ) : (
                <div className="flex flex-col gap-1">
                    <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-2">
                        <Select
                            aria-label="Ethiopian month"
                            size="sm"
                            selectedKey={ecMonth}
                            isDisabled={isDisabled}
                            onSelectionChange={(key) => {
                                if (key == null) return;
                                const nextMonth = String(key);
                                const maxDay = daysInEthiopianMonth(parseInt(nextMonth, 10));
                                const nextDay = String(Math.min(parseInt(ecDay, 10) || 1, maxDay));
                                updateEc(ecYear, nextMonth, nextDay);
                            }}
                        >
                            {ETHIOPIAN_MONTHS.map((name, index) => (
                                <SelectItem key={index + 1} id={String(index + 1)} textValue={name}>
                                    {name}
                                </SelectItem>
                            ))}
                        </Select>
                        <Select
                            aria-label="Ethiopian day"
                            size="sm"
                            selectedKey={ecDay}
                            isDisabled={isDisabled}
                            onSelectionChange={(key) => {
                                if (key == null) return;
                                updateEc(ecYear, ecMonth, String(key));
                            }}
                        >
                            {dayOptions.map((day) => (
                                <SelectItem key={day} id={String(day)} textValue={String(day)}>
                                    {day}
                                </SelectItem>
                            ))}
                        </Select>
                        <Input
                            aria-label="Ethiopian year"
                            type="number"
                            value={ecYear}
                            isDisabled={isDisabled}
                            onChange={(nextYear) => updateEc(nextYear, ecMonth, ecDay)}
                        />
                    </div>
                    {gregorianDisplay ? (
                        <p className="text-caption-1-medium text-primary">G.C. {gregorianDisplay}</p>
                    ) : null}
                </div>
            )}
        </div>
    );
}

export default EthiopianDateField;
