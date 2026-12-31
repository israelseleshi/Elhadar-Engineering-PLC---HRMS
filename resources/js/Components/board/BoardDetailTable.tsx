import type { ReactNode } from 'react';
import {
    Table,
    TableBody,
    TableCell,
    TableColumn,
    TableHeader,
    TableRow,
} from '@/Components/boardui/components/base/table/table';
import { cx } from '@/Components/boardui/utils/cx';

export interface BoardSpecRow {
    id: string;
    label: string;
    value: ReactNode;
    secondaryLabel?: string;
    secondaryValue?: ReactNode;
    highlight?: boolean;
}

export interface BoardSpecTableProps {
    ariaLabel: string;
    rows: BoardSpecRow[];
    tone?: 'default' | 'danger';
    className?: string;
}

/**
 * Shared key-value specification table built on Board UI `Table` for
 * employee dossier and self-service profile detail sections.
 */
export function BoardSpecTable({
    ariaLabel,
    rows,
    tone = 'default',
    className,
}: BoardSpecTableProps) {
    const isDanger = tone === 'danger';

    return (
        <div
            className={cx(
                'overflow-hidden rounded-xl border',
                isDanger
                    ? 'border-destructive/25 bg-destructive/5'
                    : 'border-border-table bg-background-primary-default',
                className,
            )}
        >
            <Table aria-label={ariaLabel} size="sm" selectionMode="none">
                <TableHeader className="sr-only">
                    <TableColumn isRowHeader>Field</TableColumn>
                    <TableColumn>Value</TableColumn>
                    <TableColumn>Secondary Field</TableColumn>
                    <TableColumn>Secondary Value</TableColumn>
                </TableHeader>
                <TableBody>
                    {rows.map((row) => (
                        <TableRow
                            key={row.id}
                            id={row.id}
                            className={cx(
                                row.highlight && 'bg-primary/5',
                                isDanger && 'hover:bg-destructive/10',
                            )}
                        >
                            <TableCell
                                className={cx(
                                    'w-1/4 whitespace-nowrap font-medium',
                                    isDanger
                                        ? 'bg-destructive/10 text-destructive'
                                        : 'bg-background-secondary-default/70 text-text-secondary',
                                    row.highlight && 'font-bold text-primary',
                                )}
                            >
                                {row.label}
                            </TableCell>
                            <TableCell className="w-1/4 font-semibold text-text-primary">
                                {row.value}
                            </TableCell>
                            <TableCell
                                className={cx(
                                    'w-1/4 whitespace-nowrap border-l font-medium',
                                    isDanger
                                        ? 'border-destructive/20 bg-destructive/10 text-destructive'
                                        : 'border-border-table/60 bg-background-secondary-default/70 text-text-secondary',
                                )}
                            >
                                {row.secondaryLabel ?? ''}
                            </TableCell>
                            <TableCell className="w-1/4 font-semibold text-text-primary">
                                {row.secondaryValue ?? ''}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}

export interface BoardLedgerRow {
    id: string;
    label: ReactNode;
    meta?: ReactNode;
    amount: ReactNode;
    emphasize?: boolean;
    tone?: 'default' | 'primary' | 'danger';
}

export interface BoardLedgerTableProps {
    ariaLabel: string;
    headers: [string, string, string];
    rows: BoardLedgerRow[];
    footer?: {
        label: string;
        amount: ReactNode;
    };
    className?: string;
}

/**
 * Shared 3-column itemized financial/ledger breakdown table built on Board UI `Table`.
 */
export function BoardLedgerTable({
    ariaLabel,
    headers,
    rows,
    footer,
    className,
}: BoardLedgerTableProps) {
    return (
        <div
            className={cx(
                'overflow-hidden rounded-xl border border-border-table bg-background-primary-default',
                className,
            )}
        >
            <Table aria-label={ariaLabel} size="sm" selectionMode="none">
                <TableHeader>
                    <TableColumn isRowHeader className="text-caption-1-medium uppercase tracking-wider">
                        {headers[0]}
                    </TableColumn>
                    <TableColumn className="hidden sm:table-cell text-caption-1-medium uppercase tracking-wider">
                        {headers[1]}
                    </TableColumn>
                    <TableColumn className="text-right text-caption-1-medium uppercase tracking-wider">
                        {headers[2]}
                    </TableColumn>
                </TableHeader>
                <TableBody>
                    {rows.map((row) => (
                        <TableRow key={row.id} id={row.id}>
                            <TableCell
                                className={cx(
                                    'text-text-primary',
                                    row.emphasize ? 'font-bold' : 'font-medium',
                                )}
                            >
                                {row.label}
                            </TableCell>
                            <TableCell className="hidden sm:table-cell text-xs text-text-secondary">
                                {row.meta ?? '—'}
                            </TableCell>
                            <TableCell
                                className={cx(
                                    'text-right font-mono tabular-nums',
                                    row.emphasize ? 'font-bold' : 'font-semibold',
                                    row.tone === 'primary'
                                        ? 'text-primary'
                                        : row.tone === 'danger'
                                        ? 'text-text-error-primary'
                                        : 'text-text-primary',
                                )}
                            >
                                {row.amount}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
            {footer ? (
                <div className="flex items-center justify-between border-t border-border-table bg-background-secondary-default/70 px-4 py-3">
                    <span className="text-xs font-bold uppercase tracking-wide text-text-primary">
                        {footer.label}
                    </span>
                    <span className="font-mono text-base font-extrabold tabular-nums text-text-primary">
                        {footer.amount}
                    </span>
                </div>
            ) : null}
        </div>
    );
}
