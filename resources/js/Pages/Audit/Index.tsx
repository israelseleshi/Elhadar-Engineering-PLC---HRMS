import { useState } from 'react';
import { parseDate } from '@internationalized/date';
import {
    RiCalendarLine,
    RiShieldCheckLine,
    RiSearchLine,
    RiFilter3Line,
    RiEyeLine,
    RiTimeLine,
    RiPulseLine,
    RiGroupLine,
    RiTerminalBoxLine,
    RiArrowRightLine,
    RiArrowLeftSLine,
    RiArrowRightSLine,
    RiFileTransferLine,
    RiCloseLine,
} from '@remixicon/react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePageTour } from '@/Components/TourProvider';
import { BoardCard, BoardCardContent } from '@/Components/board';
import { Chip } from '@/Components/boardui/components/base/badges/chip';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Input } from '@/Components/boardui/components/base/input/input';
import { Select, SelectItem } from '@/Components/boardui/components/base/select/select';
import { DatePicker } from '@/Components/boardui/components/base/date-picker/date-picker';
import {
    Modal,
    ModalBody,
    ModalFooter,
    ModalHeader,
} from '@/Components/boardui/components/base/modal/modal';
import {
    Table,
    TableBody,
    TableCell,
    TableColumn,
    TableHeader,
    TableRow,
} from '@/Components/boardui/components/base/table/table';
import ExcelColumnFilter from '@/Components/ExcelColumnFilter';

interface AuditItem {
    id: number;
    action: string;
    auditable_type: string | null;
    auditable_id: number | null;
    ip_address: string | null;
    user_agent: string | null;
    created_at: string;
    user?: {
        id: number;
        name: string;
        email: string;
    };
    old_values?: Record<string, any> | null;
    new_values?: Record<string, any> | null;
}

interface Props {
    auditLogs: {
        data: AuditItem[];
        current_page: number;
        last_page: number;
        total: number;
        from: number;
        to: number;
        links: { url: string | null; label: string; active: boolean }[];
    };
    filters: {
        action?: string | string[];
        search?: string;
        date_from?: string;
        date_to?: string;
        sort_by?: string;
        sort_direction?: 'asc' | 'desc';
    };
    stats: {
        total_events: number;
        events_today: number;
        unique_operators: number;
        system_modifications: number;
    };
    distinctActions: string[];
}

export default function Index({ auditLogs, filters, stats, distinctActions }: Props) {
    const toArray = (value?: string | string[] | null) =>
        Array.isArray(value) ? value : value ? [value] : [];

    const [search, setSearch] = useState(filters.search || '');
    const [action, setAction] = useState<string[]>(toArray(filters.action));
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const [sortBy, setSortBy] = useState(filters.sort_by || '');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>(filters.sort_direction || 'desc');

    const [selectedLog, setSelectedLog] = useState<AuditItem | null>(null);
    const [diffModalOpen, setDiffModalOpen] = useState(false);

    usePageTour('audit.index', {
        filterStep: (step) =>
            step.id === 'audit-inspect' ? auditLogs.data.length > 0 : true,
    });

    const handleFilter = (updates: Record<string, unknown>) => {
        router.get(
            route('audit.index'),
            {
                search,
                action,
                date_from: dateFrom,
                date_to: dateTo,
                sort_by: sortBy || undefined,
                sort_direction: sortDirection,
                ...updates,
            },
            { preserveState: true, replace: true }
        );
    };

    const handleSort = (key: string, direction: 'asc' | 'desc') => {
        setSortBy(key);
        setSortDirection(direction);
        handleFilter({ sort_by: key, sort_direction: direction });
    };

    const openDiffInspector = (log: AuditItem) => {
        setSelectedLog(log);
        setDiffModalOpen(true);
    };

    const getActionBadge = (act: string) => {
        if (act.includes('CREATE') || act.includes('CONFIRM')) {
            return <Chip variant="caption" color="blue" className="text-[10px]">{act}</Chip>;
        }
        if (act.includes('UPDATE') || act.includes('SETTINGS')) {
            return <Chip variant="caption" color="cyan" className="text-[10px]">{act}</Chip>;
        }
        if (act.includes('DELETE') || act.includes('SEPARATION')) {
            return <Chip variant="caption" color="rose" className="text-[10px]">{act}</Chip>;
        }
        return <Chip variant="caption" color="neutral" className="text-[10px]">{act}</Chip>;
    };

    // Calculate changed keys between old and new state
    const computeChangedKeys = (oldVal: any, newVal: any) => {
        const keys = new Set<string>();
        if (oldVal && typeof oldVal === 'object') {
            Object.keys(oldVal).forEach((k) => keys.add(k));
        }
        if (newVal && typeof newVal === 'object') {
            Object.keys(newVal).forEach((k) => keys.add(k));
        }
        return Array.from(keys);
    };

    const isPhotoField = (key: string) => key === 'profile_photo_path' || key === 'profile_photo_url';
    const photoFileName = (value: any) => {
        if (value === null || value === undefined || value === '') return 'No photo';
        const s = String(value);
        const parts = s.split(/[\\/]/);
        return parts[parts.length - 1] || s;
    };
    const renderAuditValue = (key: string, value: any, action: string, side: 'old' | 'new') => {
        if (!isPhotoField(key)) {
            return <>{value !== null && value !== undefined ? String(value) : 'â€”'}</>;
        }
        if (value === null || value === undefined || value === '') {
            if (side === 'old' && (action.includes('PHOTO_UPDATE') || action.includes('PHOTO_REMOVE'))) return <>No previous photo</>;
            if (side === 'new' && action.includes('PHOTO_REMOVE')) return <>Photo removed</>;
            return <>No photo</>;
        }
        const file = photoFileName(value);
        const src = `/storage/${String(value).replace(/^\/+/, '')}`;
        const label = action.includes('PHOTO_REMOVE') && side === 'old' ? `Previous photo (${file})` : `Profile photo (${file})`;
        return (
            <span className="inline-flex items-center gap-2 max-w-full">
                <img src={src} alt="" className="w-8 h-8 rounded-full object-cover border border-border shrink-0 bg-white" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
                <span className="truncate" title={file}>{label}</span>
            </span>
        );
    };

    return (
        <AuthenticatedLayout
            title="Immutable Security Audit Log & Changes Inspector"
            subtitle="Append-only legal audit trail capturing all employee record adjustments, statutory parameter calibrations, and administrative operations."
        >
            <Head title="Audit Log - Elhadar Engineering HRMS" />

            {/* Metrics Bar */}
            <div data-tour="audit-kpis" className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <BoardCard className="border-border bg-card shadow-xs">
                    <BoardCardContent className="p-4 flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Total Audit Records</p>
                            <p className="text-2xl font-bold text-foreground mt-0.5">{stats.total_events}</p>
                        </div>
                        <div className="w-10 h-11 rounded-xl bg-muted/40 text-primary flex items-center justify-center font-bold">
                            <RiPulseLine className="w-5 h-5" />
                        </div>
                    </BoardCardContent>
                </BoardCard>

                <BoardCard className="border-border bg-card shadow-xs">
                    <BoardCardContent className="p-4 flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Events Logged Today</p>
                            <p className="text-2xl font-bold text-foreground mt-0.5">{stats.events_today}</p>
                        </div>
                        <div className="w-10 h-11 rounded-xl bg-muted/40 text-primary flex items-center justify-center font-bold">
                            <RiTimeLine className="w-5 h-5" />
                        </div>
                    </BoardCardContent>
                </BoardCard>

                <BoardCard className="border-border bg-card shadow-xs">
                    <BoardCardContent className="p-4 flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Master Record Updates</p>
                            <p className="text-2xl font-bold text-foreground mt-0.5">{stats.system_modifications}</p>
                        </div>
                        <div className="w-10 h-11 rounded-xl bg-[#eff8ff] text-[#1570ef] flex items-center justify-center font-bold">
                            <RiFileTransferLine className="w-5 h-5" />
                        </div>
                    </BoardCardContent>
                </BoardCard>

                <BoardCard className="border-border bg-card shadow-xs">
                    <BoardCardContent className="p-4 flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Active Operators</p>
                            <p className="text-2xl font-bold text-foreground mt-0.5">{stats.unique_operators}</p>
                        </div>
                        <div className="w-10 h-11 rounded-xl bg-[#e8f3ff] text-foreground flex items-center justify-center font-bold">
                            <RiGroupLine className="w-5 h-5" />
                        </div>
                    </BoardCardContent>
                </BoardCard>
            </div>

            {/* Filter Card */}
            <BoardCard data-tour="audit-filters" className="border-border bg-card shadow-xs mb-6">
                <BoardCardContent className="p-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
                        <div className="md:col-span-1">
                            <Input
                                aria-label="Search audit logs"
                                placeholder="Search by user, IP address, target..."
                                value={search}
                                onChange={(value) => setSearch(value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleFilter({ search });
                                }}
                                leadingIcon={RiSearchLine}
                                className="text-xs"
                                fieldClassName="h-11 rounded-xl"
                            />
                        </div>

                        <div>
                            <Select
                                aria-label="Filter by audit action"
                                selectedKey={action.length === 1 ? action[0] : '__all__'}
                                onSelectionChange={(key) => {
                                    const v = key == null ? '__all__' : String(key);
                                    const next = v === '__all__' ? [] : [v];
                                    setAction(next);
                                    handleFilter({ action: next });
                                }}
                                className="w-full"
                                triggerClassName="h-11 rounded-xl"
                            >
                                <SelectItem id="__all__">All Audit Actions ({distinctActions.length})</SelectItem>
                                {distinctActions.map((act) => (
                                    <SelectItem key={act} id={act}>{act}</SelectItem>
                                ))}
                            </Select>
                        </div>

                        <div className="flex items-center gap-2">
                            <DatePicker
                                aria-label="From date"
                                value={dateFrom ? parseDate(dateFrom) : null}
                                onChange={(d) => {
                                    const next = d ? d.toString() : '';
                                    setDateFrom(next);
                                    handleFilter({ date_from: next });
                                }}
                                className="min-w-0 flex-1 w-full justify-start rounded-xl"
                            />
                            {dateFrom && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    className="shrink-0 text-xs"
                                    onClick={() => { setDateFrom(''); handleFilter({ date_from: '' }); }}
                                >
                                    Clear
                                </Button>
                            )}
                        </div>

                        <div className="flex items-center gap-2">
                            <DatePicker
                                aria-label="To date"
                                value={dateTo ? parseDate(dateTo) : null}
                                onChange={(d) => {
                                    const next = d ? d.toString() : '';
                                    setDateTo(next);
                                    handleFilter({ date_to: next });
                                }}
                                className="min-w-0 flex-1 w-full justify-start rounded-xl"
                            />
                            {dateTo && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    className="shrink-0 text-xs"
                                    onClick={() => { setDateTo(''); handleFilter({ date_to: '' }); }}
                                >
                                    Clear
                                </Button>
                            )}
                        </div>
                    </div>
                </BoardCardContent>
            </BoardCard>

            {/* Audit Logs Table */}
            <BoardCard data-tour="audit-table" className="border-border bg-card shadow-xs">
                <BoardCardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table aria-label="Audit log events">
                            <TableHeader className="bg-muted/40">
                                <TableColumn isRowHeader className="text-xs font-bold text-foreground">
                                    <ExcelColumnFilter
                                        title="Timestamp"
                                        enableSort
                                        sortKey="created_at"
                                        currentSortBy={sortBy}
                                        currentSortDir={sortDirection}
                                        onSort={handleSort}
                                    />
                                </TableColumn>
                                <TableColumn className="text-xs font-bold text-foreground">
                                    <ExcelColumnFilter
                                        title="Action"
                                        columnKey="action"
                                        options={distinctActions.map((act) => ({ label: act, value: act }))}
                                        selectedValues={action}
                                        onApply={(vals) => { setAction(vals); handleFilter({ action: vals }); }}
                                        onReset={() => { setAction([]); handleFilter({ action: [] }); }}
                                        enableSort
                                        sortKey="action"
                                        currentSortBy={sortBy}
                                        currentSortDir={sortDirection}
                                        onSort={handleSort}
                                    />
                                </TableColumn>
                                <TableColumn className="text-xs font-bold text-foreground">Operator</TableColumn>
                                <TableColumn className="text-xs font-bold text-foreground">
                                    <ExcelColumnFilter
                                        title="Audited resource"
                                        enableSort
                                        sortKey="auditable_type"
                                        currentSortBy={sortBy}
                                        currentSortDir={sortDirection}
                                        onSort={handleSort}
                                    />
                                </TableColumn>
                                <TableColumn className="text-xs font-bold text-foreground">
                                    <ExcelColumnFilter
                                        title="IP address"
                                        enableSort
                                        sortKey="ip_address"
                                        currentSortBy={sortBy}
                                        currentSortDir={sortDirection}
                                        onSort={handleSort}
                                    />
                                </TableColumn>
                                <TableColumn className="text-xs font-bold text-foreground text-right">Details</TableColumn>
                            </TableHeader>
                            <TableBody
                                renderEmptyState={() => (
                                    <div className="text-center py-10 text-xs text-muted-foreground">
                                        No audit events match the specified filter criteria.
                                    </div>
                                )}
                            >
                                {auditLogs.data.map((log, idx) => (
                                    <TableRow key={log.id} className="hover:bg-muted/40/60">
                                        <TableCell className="text-xs text-foreground/90 whitespace-nowrap">
                                            {new Date(log.created_at).toLocaleString('en-US', {
                                                year: 'numeric',
                                                month: 'short',
                                                day: '2-digit',
                                                hour: '2-digit',
                                                minute: '2-digit',
                                                second: '2-digit',
                                            })}
                                        </TableCell>
                                        <TableCell>
                                            {getActionBadge(log.action)}
                                        </TableCell>
                                        <TableCell className="text-xs font-medium text-foreground">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <div className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-[10px] font-bold">
                                                    {log.user?.name?.charAt(0) || 'S'}
                                                </div>
                                                <span>{log.user?.name || 'System Service'}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-xs text-foreground/90">
                                            {log.auditable_type ? (
                                                <span className="font-mono text-[11px] bg-muted/40 px-1.5 py-0.5 rounded-xl border border-border">
                                                    {log.auditable_type.split('\\').pop()} #{log.auditable_id}
                                                </span>
                                            ) : (
                                                <span className="text-muted-foreground">â€”</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground font-mono">
                                            {log.ip_address || '127.0.0.1'}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                data-tour={idx === 0 ? 'audit-inspect-btn' : undefined}
                                                size="small"
                                                variant="secondary"
                                                onClick={() => openDiffInspector(log)}
                                                className="h-9 text-xs font-medium gap-1.5 border-border bg-card hover:bg-muted rounded-full px-3"
                                            >
                                                <span className="inline-flex items-center gap-1.5">
                                                    <RiEyeLine className="w-3.5 h-3.5 text-primary" />
                                                    <span>Inspect</span>
                                                </span>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>

                    {/* Pagination */}
                    {auditLogs.last_page > 1 && (
                        <div className="p-4 border-t border-border/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            <span className="text-xs text-muted-foreground">
                                Showing {auditLogs.from} to {auditLogs.to} of {auditLogs.total} events
                            </span>
                            <div className="flex items-center gap-1">
                                {auditLogs.links.map((link, idx) => (
                                    <Button
                                        key={idx}
                                        size="small"
                                        variant={link.active ? 'primary' : 'secondary'}
                                        disabled={!link.url}
                                        onClick={() => link.url && router.get(link.url, {}, { preserveState: true })}
                                        className={`h-9 px-3.5 text-xs rounded-full ${link.active ? 'shadow-xs' : 'border-border'}`}
                                    >
                                        <span dangerouslySetInnerHTML={{ __html: link.label }} />
                                    </Button>
                                ))}
                            </div>
                        </div>
                    )}
                </BoardCardContent>
            </BoardCard>

            {/* Interactive Before/After State Diff Inspector Modal */}
            <Modal
                isOpen={diffModalOpen}
                onOpenChange={setDiffModalOpen}
                size="xl"
                aria-label="Audit event state inspector"
            >
                <ModalHeader
                    title={
                        <span className="flex items-center gap-2">
                            <RiFileTransferLine className="w-4 h-4 text-primary" />
                            Audit Event #{selectedLog?.id} State Inspector
                        </span>
                    }
                    description="Immutable ledger state difference recorded for this action."
                />

                <ModalBody>
                    {selectedLog && (
                        <div className="space-y-4 py-2">
                            {/* Metadata Ribbon */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-muted/40 rounded-xl text-xs">
                                <div>
                                    <p className="text-[10px] uppercase font-bold text-muted-foreground">Action</p>
                                    <p className="font-semibold text-foreground mt-0.5">{selectedLog.action}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] uppercase font-bold text-muted-foreground">Operator</p>
                                    <p className="font-semibold text-foreground mt-0.5">{selectedLog.user?.name || 'System'}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] uppercase font-bold text-muted-foreground">IP Address</p>
                                    <p className="font-mono text-muted-foreground mt-0.5">{selectedLog.ip_address || 'â€”'}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] uppercase font-bold text-muted-foreground">Recorded At</p>
                                    <p className="text-muted-foreground mt-0.5">{new Date(selectedLog.created_at).toLocaleTimeString()}</p>
                                </div>
                            </div>

                            {/* Diff Comparison Table */}
                            <div className="border border-border rounded-xl overflow-hidden">
                                <div className="bg-muted/40 px-3 py-2 border-b border-border/60 text-xs font-bold text-foreground uppercase tracking-wider flex items-center justify-between">
                                    <span>Field Name</span>
                                    <div className="flex items-center gap-6">
                                        <span className="text-[#ff3b30]">Prior State</span>
                                        <span className="text-primary">New State</span>
                                    </div>
                                </div>

                                <div className="max-h-72 overflow-y-auto divide-y divide-[#e8e8ed]">
                                    {computeChangedKeys(selectedLog.old_values, selectedLog.new_values).map((key) => {
                                        const oldV = selectedLog.old_values ? selectedLog.old_values[key] : null;
                                        const newV = selectedLog.new_values ? selectedLog.new_values[key] : null;
                                        const isDifferent = JSON.stringify(oldV) !== JSON.stringify(newV);

                                        return (
                                            <div key={key} className={`p-3 text-xs flex items-center justify-between gap-4 ${isDifferent ? 'bg-muted/40/30' : ''}`}>
                                                <span className="font-mono font-semibold text-foreground shrink-0">{key}</span>
                                                <div className="flex items-center gap-4 text-right">
                                                    <span className={`font-mono text-[#ff3b30] bg-[#fff5f5] px-2 py-0.5 rounded-xl line-through text-[11px] max-w-xs ${isPhotoField(key) ? '' : 'truncate'}`}>
                                                        {renderAuditValue(key, oldV, selectedLog.action, 'old')}
                                                    </span>
                                                    <RiArrowRightLine className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                                    <span className={`font-mono text-primary bg-muted/40 px-2 py-0.5 rounded-xl font-semibold text-[11px] max-w-xs ${isPhotoField(key) ? '' : 'truncate'}`}>
                                                        {renderAuditValue(key, newV, selectedLog.action, 'new')}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {computeChangedKeys(selectedLog.old_values, selectedLog.new_values).length === 0 && (
                                        <div className="p-6 text-center text-xs text-muted-foreground">
                                            No structured key-value state differences recorded for this event.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </ModalBody>

                <ModalFooter className="border-t border-border/60 pt-3 mt-4">
                    <Button
                        variant="secondary"
                        onClick={() => setDiffModalOpen(false)}
                        className="text-xs font-semibold border-border rounded-xl"
                    >
                        Close Inspector
                    </Button>
                </ModalFooter>
            </Modal>
        </AuthenticatedLayout>
    );
}
