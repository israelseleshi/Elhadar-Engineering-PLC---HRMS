import { useEffect, useState } from 'react';
import { RiLayoutGridLine, RiListUnordered } from '@remixicon/react';
import {
    SegmentedControl,
    SegmentedControlItem,
} from '@/Components/boardui/components/base/segmented-control/segmented-control';

export type ViewMode = 'table' | 'grid';

const STORAGE_PREFIX = 'hrms:view-mode:';

interface ViewToggleProps {
    value: ViewMode;
    onChange: (mode: ViewMode) => void;
    className?: string;
}

const options: { mode: ViewMode; label: string; Icon: typeof RiListUnordered }[] = [
    { mode: 'table', label: 'Table view', Icon: RiListUnordered },
    { mode: 'grid', label: 'Grid view', Icon: RiLayoutGridLine },
];

/**
 * Board UI segmented control for switching a record list between table and
 * card grid views.
 */
export default function ViewToggle({ value, onChange, className }: ViewToggleProps) {
    return (
        <SegmentedControl
            aria-label="Switch between table and grid view"
            selectedKeys={new Set([value])}
            onSelectionChange={(keys) => {
                const next = [...keys][0];
                if (next === 'table' || next === 'grid') {
                    onChange(next);
                }
            }}
            className={className}
        >
            {options.map(({ mode, label, Icon }) => (
                <SegmentedControlItem key={mode} id={mode} aria-label={label}>
                    <span className="inline-flex items-center gap-1.5">
                        <Icon className="size-3.5 shrink-0" aria-hidden />
                        <span className="hidden sm:inline">{mode === 'grid' ? 'Grid' : 'Table'}</span>
                    </span>
                </SegmentedControlItem>
            ))}
        </SegmentedControl>
    );
}

/**
 * Persists the preferred view mode per page in localStorage.
 */
export function useViewMode(storageKey: string, fallback: ViewMode = 'table') {
    const [viewMode, setViewMode] = useState<ViewMode>(() => {
        if (typeof window === 'undefined') {
            return fallback;
        }

        const stored = window.localStorage.getItem(STORAGE_PREFIX + storageKey);

        return stored === 'grid' || stored === 'table' ? stored : fallback;
    });

    useEffect(() => {
        window.localStorage.setItem(STORAGE_PREFIX + storageKey, viewMode);
    }, [storageKey, viewMode]);

    return [viewMode, setViewMode] as const;
}
