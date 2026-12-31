import { useState, type ReactNode } from 'react';
import {
    flexRender,
    getCoreRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
    type ColumnDef,
    type PaginationState,
    type Row,
    type RowData,
    type SortingState,
} from '@tanstack/react-table';
import { RiArrowDownLine, RiArrowUpLine, RiArrowUpDownLine } from '@remixicon/react';
import { Pagination } from '@/Components/boardui/components/base/pagination/pagination';
import {
    Table,
    TableBody,
    TableCell,
    TableColumn,
    TableHeader,
    TableRow,
    type TableSize,
} from '@/Components/boardui/components/base/table/table';
import { cx } from '@/Components/boardui/utils/cx';

export interface BoardDataTableProps<TData extends RowData> {
    data: TData[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    columns: ColumnDef<TData, any>[];
    /** Accessible table name required by React Aria's Table primitive. */
    ariaLabel: string;
    size?: TableSize;
    className?: string;
    containerClassName?: string;
    emptyMessage?: ReactNode;
    /** Enables client-side column sorting. */
    enableSorting?: boolean;
    /** Enables client-side pagination. */
    paginate?: boolean;
    pageSize?: number;
    initialSorting?: SortingState;
    getRowId?: (original: TData, index: number) => string;
    onRowClick?: (row: TData) => void;
    rowClassName?: string | ((row: Row<TData>) => string | undefined);
    /** Optional content rendered above the table (toolbar, filters). */
    toolbar?: ReactNode;
    /** Render the outer bordered surface. */
    bordered?: boolean;
}

function SortIndicator({ direction }: { direction: false | 'asc' | 'desc' }) {
    if (direction === 'asc') {
        return <RiArrowUpLine className="size-3.5 shrink-0 text-primary" aria-hidden />;
    }
    if (direction === 'desc') {
        return <RiArrowDownLine className="size-3.5 shrink-0 text-primary" aria-hidden />;
    }
    return <RiArrowUpDownLine className="size-3.5 shrink-0 text-text-tertiary" aria-hidden />;
}

/**
 * Generic Board UI data table: React Aria Table styling + TanStack Table logic.
 * Used as the single app-level table for management lists and detail tables.
 */
export function BoardDataTable<TData extends RowData>({
    data,
    columns,
    ariaLabel,
    size = 'md',
    className,
    containerClassName,
    emptyMessage = 'No records found.',
    enableSorting = false,
    paginate = false,
    pageSize = 10,
    initialSorting = [],
    getRowId,
    onRowClick,
    rowClassName,
    toolbar,
    bordered = false,
}: BoardDataTableProps<TData>) {
    const [sorting, setSorting] = useState<SortingState>(initialSorting);
    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize });

    const table = useReactTable({
        data,
        columns,
        state: { sorting, pagination },
        onSortingChange: setSorting,
        onPaginationChange: setPagination,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        ...(paginate ? { getPaginationRowModel: getPaginationRowModel() } : {}),
        enableSorting,
        getRowId,
    });

    const headerGroups = table.getHeaderGroups();
    const rows = paginate ? table.getPaginationRowModel().rows : table.getRowModel().rows;
    const totalPages = table.getPageCount();

    return (
        <div className={cx('flex w-full flex-col', className)}>
            {toolbar}
            <div
                className={cx(
                    bordered && 'overflow-hidden rounded-2xl border border-border-table bg-background-primary-default',
                    containerClassName,
                )}
            >
                <Table aria-label={ariaLabel} size={size} selectionMode="none">
                    <TableHeader>
                        {headerGroups.flatMap((headerGroup) =>
                            headerGroup.headers.map((header, headerIndex) => {
                                const canSort = enableSorting && header.column.getCanSort();
                                const label = flexRender(header.column.columnDef.header, header.getContext());
                                return (
                                    <TableColumn
                                        key={header.id}
                                        id={header.id}
                                        isRowHeader={headerIndex === 0}
                                        className="border-b border-border-table"
                                    >
                                        {canSort ? (
                                            <button
                                                type="button"
                                                onClick={header.column.getToggleSortingHandler()}
                                                className="inline-flex cursor-pointer items-center gap-1 text-body-2-medium text-text-secondary transition-colors hover:text-text-primary"
                                            >
                                                {label}
                                                <SortIndicator direction={header.column.getIsSorted()} />
                                            </button>
                                        ) : (
                                            label
                                        )}
                                    </TableColumn>
                                );
                            }),
                        )}
                    </TableHeader>
                    <TableBody
                        renderEmptyState={() => (
                            <div className="flex h-32 items-center justify-center text-body-2-regular text-text-tertiary">
                                {emptyMessage}
                            </div>
                        )}
                    >
                        {rows.map((row) => {
                            const extraClass =
                                typeof rowClassName === 'function' ? rowClassName(row) : rowClassName;
                            return (
                                <TableRow
                                    key={row.id}
                                    id={row.id}
                                    className={cx(extraClass)}
                                    onAction={onRowClick ? () => onRowClick(row.original) : undefined}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </div>
            {paginate && totalPages > 1 ? (
                <div className="border-t border-border-table px-3 py-2.5">
                    <Pagination
                        page={pagination.pageIndex + 1}
                        totalPages={totalPages}
                        onChange={(page) => table.setPageIndex(page - 1)}
                    />
                </div>
            ) : null}
        </div>
    );
}

export default BoardDataTable;
