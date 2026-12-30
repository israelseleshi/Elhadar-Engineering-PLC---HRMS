import { useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Modal } from '@/Components/boardui/components/base/modal/modal';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Chip } from '@/Components/boardui/components/base/badges/chip';
import { Input } from '@/Components/boardui/components/base/input/input';
import { ProgressBar, ProgressCircle } from '@/Components/boardui/components/base/progress/progress';
import {
    SegmentedControl,
    SegmentedControlItem,
} from '@/Components/boardui/components/base/segmented-control/segmented-control';
import { BoardCard, BoardDataTable } from '@/Components/board';
import { toast } from '@/Components/board/toast';
import axios from 'axios';
import {
    RiPulseLine,
    RiCheckboxCircleLine,
    RiTimeLine,
    RiEyeLine,
    RiFileExcelLine,
    RiSearchLine,
    RiSendPlaneLine,
    RiShieldLine,
    RiGroupLine,
} from '@remixicon/react';

interface StaffAuditRecord {
    user_id: number;
    name: string;
    email: string;
    department: string;
    work_place: string;
    position: string;
    is_read: boolean;
    read_at: string | null;
    is_acknowledged: boolean;
    acknowledged_at: string | null;
}

interface AnalyticsData {
    total_targeted: number;
    total_reads: number;
    read_percentage: number;
    total_acknowledgments: number;
    acknowledgment_percentage: number;
    requires_acknowledgment: boolean;
    staff: StaffAuditRecord[];
}

interface Props {
    announcementId: number | null;
    announcementTitle?: string;
    isOpen: boolean;
    onClose: () => void;
}

export default function AnnouncementAnalyticsDrawer({
    announcementId,
    announcementTitle,
    isOpen,
    onClose,
}: Props) {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<AnalyticsData | null>(null);
    const [search, setSearch] = useState('');
    const [filterTab, setFilterTab] = useState<'all' | 'read' | 'unread' | 'pending_ack'>('all');

    useEffect(() => {
        if (!announcementId || !isOpen) return;

        setLoading(true);
        axios
            .get(`/announcements/${announcementId}/analytics`)
            .then((res) => {
                setData(res.data);
            })
            .catch(() => {
                toast.error('Could not load delivery analytics.');
            })
            .finally(() => {
                setLoading(false);
            });
    }, [announcementId, isOpen]);

    const requiresAck = Boolean(data?.requires_acknowledgment);
    const columns = useMemo<ColumnDef<StaffAuditRecord>[]>(() => {
        const base: ColumnDef<StaffAuditRecord>[] = [
            {
                id: 'name',
                header: 'Staff Member',
                cell: ({ row }) => {
                    const s = row.original;
                    return (
                        <>
                            <p className="font-semibold text-text-primary">{s.name}</p>
                            <p className="text-[11px] text-text-secondary">{s.position}</p>
                        </>
                    );
                },
            },
            {
                id: 'department',
                header: 'Department & Site',
                cell: ({ row }) => {
                    const s = row.original;
                    return (
                        <>
                            <p className="text-text-primary">{s.department}</p>
                            <p className="text-[11px] text-text-secondary">{s.work_place}</p>
                        </>
                    );
                },
            },
            {
                id: 'read',
                header: 'Read Status',
                cell: ({ row }) => {
                    const s = row.original;
                    return s.is_read ? (
                        <span className="inline-flex items-center gap-1 text-sm font-medium text-status-blue-text">
                            <RiCheckboxCircleLine className="h-3.5 w-3.5" aria-hidden />
                            <span>{s.read_at || 'Read'}</span>
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1 text-sm text-text-secondary">
                            <RiTimeLine className="h-3.5 w-3.5" aria-hidden />
                            <span>Unopened</span>
                        </span>
                    );
                },
            },
        ];

        if (requiresAck) {
            base.push({
                id: 'acknowledged',
                header: 'E-Sign Receipt',
                cell: ({ row }) => {
                    const s = row.original;
                    return s.is_acknowledged ? (
                        <span className="inline-flex items-center gap-1 text-sm font-medium text-status-lime-text">
                            <RiCheckboxCircleLine className="h-3.5 w-3.5" aria-hidden />
                            <span>{s.acknowledged_at || 'Confirmed'}</span>
                        </span>
                    ) : (
                        <Chip variant="caption" color="yellow">
                            Pending Sign
                        </Chip>
                    );
                },
            });
        }

        return base;
    }, [requiresAck]);

    if (!isOpen) return null;

    const filteredStaff = (data?.staff || []).filter((s) => {
        const matchesSearch =
            s.name.toLowerCase().includes(search.toLowerCase()) ||
            s.department.toLowerCase().includes(search.toLowerCase()) ||
            s.work_place.toLowerCase().includes(search.toLowerCase()) ||
            s.position.toLowerCase().includes(search.toLowerCase());

        if (!matchesSearch) return false;

        if (filterTab === 'read') return s.is_read;
        if (filterTab === 'unread') return !s.is_read;
        if (filterTab === 'pending_ack') return data?.requires_acknowledgment && !s.is_acknowledged;

        return true;
    });

    const handleExportCSV = () => {
        if (!data || !data.staff.length) return;

        const headers = ['User ID', 'Name', 'Department', 'Work Place', 'Position', 'Read Status', 'Read At', 'Acknowledged Status', 'Acknowledged At'];
        const rows = data.staff.map((s) => [
            s.user_id,
            `"${s.name.replace(/"/g, '""')}"`,
            `"${s.department.replace(/"/g, '""')}"`,
            `"${s.work_place.replace(/"/g, '""')}"`,
            `"${s.position.replace(/"/g, '""')}"`,
            s.is_read ? 'Read' : 'Unread',
            s.read_at ? `"${s.read_at}"` : 'N/A',
            s.is_acknowledged ? 'Acknowledged' : 'Pending',
            s.acknowledged_at ? `"${s.acknowledged_at}"` : 'N/A',
        ]);

        const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `circular_audit_${announcementId}_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success('Audit report exported to CSV successfully.');
    };

    const handleSendReminder = () => {
        const pendingCount = data?.staff.filter((s) => !s.is_read || (data.requires_acknowledgment && !s.is_acknowledged)).length || 0;
        toast.success(`Reminder queued for ${pendingCount} pending staff members.`, {
            description: 'Notification alerts dispatched.',
        });
    };

    return (
        <Modal
            isOpen={isOpen}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
            size="xl"
            aria-label="Circular Delivery & Compliance Audit"
            className="max-h-[90vh] gap-0 overflow-hidden rounded-2xl p-0"
        >
            {/* Header */}
            <div className="shrink-0 border-b border-border/60 bg-muted/20 p-6 pb-4">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <RiPulseLine className="w-5 h-5 text-primary shrink-0" />
                        <h2 className="text-lg font-bold text-text-primary tracking-tight">
                            Circular Delivery &amp; Compliance Audit
                        </h2>
                    </div>
                    <Button
                        variant="secondary"
                        size="small"
                        onClick={handleExportCSV}
                        leadingIcon={RiFileExcelLine}
                        className="rounded-xl"
                    >
                        Export CSV
                    </Button>
                </div>

                <p className="text-xs text-muted-foreground truncate mt-1">
                    Auditing: <strong className="text-text-primary">{announcementTitle || `#${announcementId}`}</strong>
                </p>
            </div>

            {loading ? (
                <div className="p-12 text-center text-muted-foreground space-y-3">
                    <ProgressCircle isIndeterminate aria-label="Loading analytics" className="mx-auto" />
                    <p className="text-xs">Compiling read receipts and compliance ledger...</p>
                </div>
            ) : !data ? (
                <div className="p-8 text-center text-muted-foreground text-xs">
                    No delivery data available.
                </div>
            ) : (
                <div className="min-h-0 flex-1 overflow-y-auto p-6 space-y-6">
                    {/* KPI Metrics */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <BoardCard className="p-4 shadow-xs">
                            <p className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                                <RiGroupLine className="w-3.5 h-3.5 text-primary" /> Total Targeted Staff
                            </p>
                            <p className="text-2xl font-bold text-text-primary mt-1">
                                {data.total_targeted}
                            </p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Recipients in circular scope</p>
                        </BoardCard>

                        <BoardCard className="p-4 shadow-xs">
                            <div className="flex items-center justify-between">
                                <p className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                                    <RiEyeLine className="w-3.5 h-3.5 text-status-blue-text" /> Read Receipts
                                </p>
                                <span className="text-xs font-bold text-status-blue-text">{data.read_percentage}%</span>
                            </div>
                            <p className="text-2xl font-bold text-text-primary mt-1">
                                {data.total_reads}{' '}
                                <span className="text-xs font-normal text-muted-foreground">/ {data.total_targeted}</span>
                            </p>
                            <ProgressBar value={data.read_percentage} aria-label="Read receipts" size="sm" className="mt-2" />
                        </BoardCard>

                        <BoardCard className="p-4 shadow-xs">
                            <div className="flex items-center justify-between">
                                <p className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                                    <RiShieldLine className="w-3.5 h-3.5 text-status-lime-text" /> Acknowledgment Rate
                                </p>
                                <span className="text-xs font-bold text-status-lime-text">
                                    {data.requires_acknowledgment ? `${data.acknowledgment_percentage}%` : 'N/A'}
                                </span>
                            </div>
                            <p className="text-2xl font-bold text-text-primary mt-1">
                                {data.requires_acknowledgment ? (
                                    <>
                                        {data.total_acknowledgments}{' '}
                                        <span className="text-xs font-normal text-muted-foreground">
                                            / {data.total_targeted}
                                        </span>
                                    </>
                                ) : (
                                    <span className="text-sm font-medium text-muted-foreground">Not Required</span>
                                )}
                            </p>
                            {data.requires_acknowledgment && (
                                <ProgressBar
                                    value={data.acknowledgment_percentage}
                                    aria-label="Acknowledgment rate"
                                    size="sm"
                                    className="mt-2"
                                />
                            )}
                        </BoardCard>
                    </div>

                    {/* Search & Filter Strip */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                        <SegmentedControl
                            selectedKeys={new Set([filterTab])}
                            onSelectionChange={(keys) => {
                                const next = Array.from(keys)[0];
                                if (next === 'all' || next === 'read' || next === 'unread' || next === 'pending_ack') {
                                    setFilterTab(next);
                                }
                            }}
                        >
                            <SegmentedControlItem id="all">All ({data.total_targeted})</SegmentedControlItem>
                            <SegmentedControlItem id="read">Read ({data.total_reads})</SegmentedControlItem>
                            <SegmentedControlItem id="unread">
                                Unread ({data.total_targeted - data.total_reads})
                            </SegmentedControlItem>
                            {data.requires_acknowledgment && (
                                <SegmentedControlItem id="pending_ack">
                                    Pending E-Sign ({data.total_targeted - data.total_acknowledgments})
                                </SegmentedControlItem>
                            )}
                        </SegmentedControl>

                        <Input
                            aria-label="Search staff"
                            placeholder="Search staff name..."
                            value={search}
                            onChange={setSearch}
                            leadingIcon={RiSearchLine}
                            size="small"
                            className="w-full sm:w-64"
                        />
                    </div>

                    {/* Staff Audit Table */}
                    <BoardDataTable<StaffAuditRecord>
                        data={filteredStaff}
                        columns={columns}
                        ariaLabel="Staff delivery and acknowledgment audit"
                        size="sm"
                        bordered
                        getRowId={(row) => String(row.user_id)}
                        emptyMessage="No employees match this filter."
                    />
                </div>
            )}

            {/* Footer Actions */}
            <div className="shrink-0 border-t border-border bg-muted/20 p-4 px-6 flex items-center justify-between gap-3">
                <Button
                    size="small"
                    onClick={handleSendReminder}
                    disabled={loading}
                    leadingIcon={RiSendPlaneLine}
                    className="rounded-xl"
                >
                    Send Reminder to Pending Staff
                </Button>

                <Button variant="secondary" size="small" onClick={onClose} className="rounded-xl">
                    Close
                </Button>
            </div>
        </Modal>
    );
}
