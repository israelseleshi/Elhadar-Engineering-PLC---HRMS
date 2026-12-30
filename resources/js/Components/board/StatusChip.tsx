import type { HTMLAttributes, ReactNode } from 'react';
import { Chip, type ChipColor } from '@/Components/boardui/components/base/badges/chip';
import { StatusDot } from '@/Components/boardui/components/base/badges/status-dot';
import { cx } from '@/Components/boardui/utils/cx';

export type StatusDotColor = 'green' | 'yellow' | 'indigo';

interface StatusTone {
    color: ChipColor;
    dot: StatusDotColor;
}

const ROSE_KEYWORDS = [
    'reject',
    'terminat',
    'inactive',
    'expir',
    'fail',
    'cancel',
    'dismiss',
    'absent',
    'overdue',
    'suspend',
    'blacklist',
    'non-compliant',
    'noncompliant',
    'separat',
    'resign',
    'retir',
    'void',
    'declin',
    'revok',
    'error',
    'critical',
    'urgent',
    'high',
    'lapsed',
    'resolved_no',
];

const WARNING_KEYWORDS = [
    'pending',
    'await',
    'submitted',
    'progress',
    'review',
    'probation',
    'upcoming',
    'schedul',
    'partial',
    'warning',
    'draft',
    'leave',
    'hold',
    'expiring',
    'due',
    'medium',
    'late',
    'unverified',
    'missing',
    'incomplete',
    'requested',
    'on leave',
];

const SUCCESS_KEYWORDS = [
    'approv',
    'active',
    'complete',
    'present',
    'paid',
    'valid',
    'confirm',
    'verif',
    'closed',
    'resolv',
    'reinstat',
    'eligib',
    'retain',
    'accept',
    'success',
    'settled',
    'hired',
    'permanent',
    'compliant',
    'done',
    'processed',
];

const INFO_KEYWORDS = [
    'new',
    'open',
    'info',
    'process',
    'scheduled',
    'submitted_new',
    'transfer',
    'promotion',
    'training',
];

function matches(value: string, keywords: string[]): boolean {
    return keywords.some((keyword) => value.includes(keyword));
}

/** Resolve an arbitrary status string to a Board UI chip color and status dot. */
export function resolveStatusTone(status?: string | null): StatusTone {
    const value = (status ?? '').trim().toLowerCase();

    if (!value) {
        return { color: 'neutral', dot: 'indigo' };
    }

    if (matches(value, ROSE_KEYWORDS)) {
        return { color: 'rose', dot: 'yellow' };
    }

    if (matches(value, WARNING_KEYWORDS)) {
        return { color: 'yellow', dot: 'yellow' };
    }

    if (matches(value, SUCCESS_KEYWORDS)) {
        return { color: 'lime', dot: 'green' };
    }

    if (matches(value, INFO_KEYWORDS)) {
        return { color: 'blue', dot: 'indigo' };
    }

    return { color: 'gray', dot: 'indigo' };
}

export interface StatusChipProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
    status?: string | null;
    label?: ReactNode;
    color?: ChipColor;
    variant?: 'bold' | 'subtle' | 'caption';
    showDot?: boolean;
    dotColor?: StatusDotColor;
}

/**
 * Board UI status chip. Maps common HRMS status strings onto Board UI `Chip`
 * colors plus an optional `StatusDot`.
 */
export function StatusChip({
    status,
    label,
    color,
    variant = 'bold',
    showDot = true,
    dotColor,
    className,
    ...props
}: StatusChipProps) {
    const tone = resolveStatusTone(status);
    const display = label ?? status ?? 'Unknown';

    return (
        <Chip
            color={color ?? tone.color}
            variant={variant}
            className={cx('gap-1.5', className)}
            {...props}
        >
            {showDot ? <StatusDot color={dotColor ?? tone.dot} className="-ms-0.5" /> : null}
            <span className="truncate">{display}</span>
        </Chip>
    );
}

export default StatusChip;
