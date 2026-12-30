import { EthiopianDateField } from '@/Components/board/EthiopianDateField';

interface Props {
    /** Gregorian ISO (YYYY-MM-DD) */
    value?: string;
    /** Ethiopian date (YYYY-MM-DD) */
    valueEc?: string;
    onChange: (gcDate: string, ecDate: string) => void;
    label?: string;
    required?: boolean;
    className?: string;
}

/**
 * Legacy entry point kept for backward compatibility; delegates to the
 * Board UI based `EthiopianDateField`.
 */
export default function EthiopianDatePicker({
    value = '',
    valueEc = '',
    onChange,
    label,
    required = false,
    className = '',
}: Props) {
    return (
        <EthiopianDateField
            value={value}
            valueEc={valueEc}
            onChange={onChange}
            label={label}
            required={required}
            className={className}
        />
    );
}
