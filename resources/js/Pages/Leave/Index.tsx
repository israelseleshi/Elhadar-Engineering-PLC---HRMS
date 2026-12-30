import { useState, useEffect } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InteractiveTour, { TourStep } from '@/Components/InteractiveTour';
import EmptyStateVisual from '@/Components/EmptyStateVisual';
import {
    BoardCard,
    BoardCardContent,
    BoardCardDescription,
    BoardCardHeader,
    BoardCardTitle,
    StatusChip,
} from '@/Components/board';
import { Chip } from '@/Components/boardui/components/base/badges/chip';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Input } from '@/Components/boardui/components/base/input/input';
import { NumberField } from '@/Components/boardui/components/base/number-field/number-field';
import { Textarea } from '@/Components/boardui/components/base/textarea/textarea';
import { Checkbox } from '@/Components/boardui/components/base/checkbox/checkbox';
import {
    SegmentedControl,
    SegmentedControlItem,
} from '@/Components/boardui/components/base/segmented-control/segmented-control';
import { Tabs, TabList, Tab, TabPanel } from '@/Components/boardui/components/base/tabs/tabs';
import { Select, SelectItem } from '@/Components/boardui/components/base/select/select';
import {
    Modal,
    ModalBody,
    ModalFooter,
    ModalHeader,
} from '@/Components/boardui/components/base/modal/modal';
import { toast } from '@/Components/board/toast';
import ViewToggle, { useViewMode } from '@/Components/ViewToggle';
import {
    Table,
    TableBody,
    TableCell,
    TableColumn,
    TableHeader,
    TableRow,
} from '@/Components/boardui/components/base/table/table';
import ExcelColumnFilter from '@/Components/ExcelColumnFilter';
import {
    RiSearchLine,
    RiEyeLine,
    RiIndeterminateCircleLine,
    RiCompass3Line,
    RiCalendarCheckLine,
    RiCheckboxCircleLine,
    RiCloseCircleLine,
    RiErrorWarningLine,
    RiTimeLine,
    RiHistoryLine,
    RiAttachment2,
    RiShieldCheckLine,
    RiCheckLine,
    RiCalendarLine,
    RiGroupLine,
    RiCloseLine,
    RiPencilLine,
} from '@remixicon/react';

const leaveTourSteps: TourStep[] = [
    {
        target: '[data-tour="leave-search"]',
        title: 'Search and leave cycle',
        content: 'Search active staff members, filter by department or employment status, and check the active statutory leave cycle.',
        placement: 'bottom',
    },
    {
        target: '[data-tour="leave-table"]',
        title: 'Leave balance ledger',
        content: 'Track statutory entitlement, carried over days, days taken, and remaining leave balances for active personnel.',
        placement: 'top',
    },
    {
        target: '[data-tour="balance-badge"]',
        title: 'Balance health',
        content: 'Color tags indicate healthy, low, or exhausted leave balances at a glance.',
        placement: 'left',
    },
    {
        target: '[data-tour="first-deduct-btn"]',
        title: 'Deduct leave',
        content: 'Record approved leave days taken and adjust remaining balances instantly.',
        placement: 'left',
    },
];

interface StaffLeave {
    id: number;
    file_no: string;
    full_name: string;
    position: string;
    employment_date_ec: string;
    status: 'Permanent' | 'Probation' | 'Contract';
    work_place?: string;
    department?: { name: string };
    statutory_entitlement: number;
    max_carryover?: number;
    carried_over_days: number;
    total_available: number;
    display_entitlement?: number;
    display_taken: number;
    display_remaining: number;
    balance_adjustments?: BalanceAdjustment[];
}

interface BalanceAdjustment {
    id: number;
    created_at: string | null;
    adjusted_by: string;
    reason: string;
    old: {
        entitled_days: number;
        carried_over_days: number;
        taken_days: number;
        remaining_days: number;
    };
    new: {
        entitled_days: number;
        carried_over_days: number;
        taken_days: number;
        remaining_days: number;
    };
}

interface LeaveRequest {
    id: number;
    employee_id: number;
    user_id: number;
    leave_type: string;
    start_date: string;
    start_date_ec: string;
    end_date: string;
    end_date_ec: string;
    requested_days: number;
    reason: string;
    handover_employee_id?: number | null;
    contact_phone?: string | null;
    attachment_path?: string | null;
    status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
    is_deducted: boolean;
    days_deducted: number;
    reviewed_by?: number | null;
    reviewed_at?: string | null;
    reviewer_notes?: string | null;
    created_at: string;
    employee?: {
        id: number;
        full_name: string;
        file_no: string;
        position?: string;
        department?: { name: string };
        current_leave_balance?: { remaining_days: number };
    };
    handover_employee?: {
        id: number;
        full_name: string;
        file_no: string;
        position?: string;
    } | null;
    reviewer?: {
        id: number;
        name: string;
    } | null;
    assigned_approver?: {
        id: number;
        name: string;
    } | null;
}

interface Props {
    employees: {
        data: StaffLeave[];
        current_page: number;
        last_page: number;
        total: number;
        from: number;
        to: number;
        links: { url: string | null; label: string; active: boolean }[];
    };
    filters: {
        search?: string;
        department_id?: string | string[];
        work_place?: string;
        status?: string;
        sort_by?: string;
        sort_direction?: 'asc' | 'desc';
    };
    departments?: { id: number; name: string }[];
    workplaces?: string[];
    stats: {
        total_leave_liability_days: number;
        average_entitlement: number;
        staff_tracked_count: number;
    };
    currentYear: number;
    pendingRequests?: {
        data: LeaveRequest[];
        total: number;
        current_page: number;
        last_page: number;
        prev_page_url: string | null;
        next_page_url: string | null;
    };
    recentRequests?: LeaveRequest[];
    pendingCount?: number;
    canManageBalances?: boolean;
}

export default function Index({
    employees,
    filters,
    departments = [],
    workplaces = [],
    stats,
    currentYear,
    pendingRequests = { data: [], total: 0, current_page: 1, last_page: 1, prev_page_url: null, next_page_url: null },
    recentRequests = [],
    pendingCount = 0,
    canManageBalances = false,
}: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [departmentId, setDepartmentId] = useState<string[]>(
        Array.isArray(filters.department_id)
            ? filters.department_id
            : filters.department_id
              ? [filters.department_id]
              : []
    );
    const [sortBy, setSortBy] = useState(filters.sort_by || '');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>(filters.sort_direction || 'asc');
    const [workPlace, setWorkPlace] = useState(filters.work_place || '__all__');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [selectedStaff, setSelectedStaff] = useState<StaffLeave | null>(null);
    const [selectedEditStaff, setSelectedEditStaff] = useState<StaffLeave | null>(null);
    const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
    const [viewMode, setViewMode] = useViewMode('leave');
    const [isTourOpen, setIsTourOpen] = useState(false);

    useEffect(() => {
        const handleOpenTour = () => setIsTourOpen(true);
        window.addEventListener('open-leave-ledger-tour', handleOpenTour);

        if (typeof window !== 'undefined') {
            if (window.location.search.includes('tour=true')) {
                setIsTourOpen(true);
            }
        }

        return () => window.removeEventListener('open-leave-ledger-tour', handleOpenTour);
    }, []);

    const { data, setData, post, processing, reset, errors } = useForm({
        days_deducted: '1',
        reason: 'Annual Leave Deduction',
    });

    const {
        data: reviewData,
        setData: setReviewData,
        post: postReview,
        processing: reviewProcessing,
        reset: resetReview,
        errors: reviewErrors,
    } = useForm<{
        decision: 'approve' | 'reject';
        deduct_balance: boolean;
        days_to_deduct: string;
        reviewer_notes: string;
    }>({
        decision: 'approve',
        deduct_balance: true,
        days_to_deduct: '1',
        reviewer_notes: '',
    });

    const openReviewModal = (req: LeaveRequest) => {
        setSelectedRequest(req);
        setReviewData({
            decision: 'approve',
            deduct_balance: true,
            days_to_deduct: String(req.requested_days),
            reviewer_notes: '',
        });
    };

    const handleReviewSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedRequest) return;

        postReview(route('leave.requests.review', selectedRequest.id), {
            preserveScroll: true,
            onSuccess: () => {
                setSelectedRequest(null);
                resetReview();
                toast.success('Leave review decision submitted successfully.');
            },
        });
    };

    const handleFilter = (updates: Record<string, unknown>) => {
        const nextSearch = updates.search !== undefined ? String(updates.search) : search;
        const nextDept: string | string[] = Array.isArray(updates.department_id)
            ? (updates.department_id as string[])
            : updates.department_id !== undefined
              ? String(updates.department_id)
              : departmentId;
        const nextWorkplace = updates.work_place !== undefined ? String(updates.work_place) : workPlace;
        const nextStatus = updates.status !== undefined ? String(updates.status) : statusFilter;
        const nextSortBy = updates.sort_by !== undefined ? String(updates.sort_by) : sortBy;
        const nextSortDirection = updates.sort_direction !== undefined ? String(updates.sort_direction) : sortDirection;

        router.get(
            route('leave.index'),
            {
                search: nextSearch || undefined,
                department_id: Array.isArray(nextDept) ? (nextDept.length > 0 ? nextDept : undefined) : nextDept && nextDept !== '__all__' ? nextDept : undefined,
                work_place: nextWorkplace && nextWorkplace !== '__all__' ? nextWorkplace : undefined,
                status: nextStatus && nextStatus !== 'all' ? nextStatus : undefined,
                sort_by: nextSortBy || undefined,
                sort_direction: nextSortDirection,
            },
            { preserveState: true, replace: true }
        );
    };

    const handleSort = (key: string, direction: 'asc' | 'desc') => {
        setSortBy(key);
        setSortDirection(direction);
        handleFilter({ sort_by: key, sort_direction: direction });
    };

    const openAdjustModal = (staff: StaffLeave) => {
        setSelectedStaff(staff);
        setData({
            days_deducted: '1',
            reason: 'Annual Rest Leave',
        });
    };

    const handleDeductSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedStaff) return;

        post(route('leave.adjust', selectedStaff.id), {
            onSuccess: () => {
                setSelectedStaff(null);
                reset();
                toast.success('Leave deducted successfully.');
            },
        });
    };

    const {
        data: editData,
        setData: setEditData,
        patch: patchEdit,
        processing: editProcessing,
        reset: resetEdit,
        errors: editErrors,
        clearErrors: clearEditErrors,
    } = useForm({
        entitled_days: '16',
        carried_over_days: '0',
        taken_days: '0',
        reason: '',
    });

    const openEditModal = (staff: StaffLeave) => {
        setSelectedEditStaff(staff);
        clearEditErrors();
        setEditData({
            entitled_days: String(staff.display_entitlement ?? staff.statutory_entitlement ?? 16),
            carried_over_days: String(staff.carried_over_days ?? 0),
            taken_days: String(staff.display_taken ?? 0),
            reason: '',
        });
    };

    const handleEditSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedEditStaff) return;

        patchEdit(route('leave.balance.update', selectedEditStaff.id), {
            preserveScroll: true,
            onSuccess: () => {
                setSelectedEditStaff(null);
                resetEdit();
                toast.success('Leave balance updated successfully.');
            },
        });
    };

    const editPreviewRemaining = Math.max(
        0,
        Math.round(
            ((parseFloat(editData.entitled_days) || 0) +
                (parseFloat(editData.carried_over_days) || 0) -
                (parseFloat(editData.taken_days) || 0)) *
                2,
        ) / 2,
    );

    const formatDays = (value: number | string | undefined) => {
        const numeric = Number(value ?? 0);
        return Number.isInteger(numeric) ? String(numeric) : numeric.toFixed(1);
    };

    const getBalanceClass = (remaining: number) => {
        if (remaining <= 3) {
            return 'bg-destructive/10 text-destructive border border-destructive/25';
        }
        if (remaining <= 8) {
            return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25';
        }

        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20';
    };

    return (
        <AuthenticatedLayout
            title="Leave Ledger"
            subtitle="Automated leave administration under Ethiopian Labour Proclamation 1156/2019 (Art. 77: 16 days + 1 day per 2 years of service)."
        >
            <Head title="Leave Ledger - Elhadar Engineering HRMS" />

            {/* Primary Ledger Navigation Tabs */}
            <Tabs defaultSelectedKey={pendingCount > 0 ? 'queue' : 'balances'} className="w-full">
                <TabList aria-label="Leave ledger sections" className="mb-4">
                    <Tab id="balances">Staff Balances</Tab>
                    <Tab id="queue" count={pendingCount > 0 ? pendingCount : undefined}>
                        Pending Requests
                    </Tab>
                    <Tab id="history" icon={RiHistoryLine}>
                        Decisions History
                    </Tab>
                </TabList>

                {/* TAB 1: STAFF LEAVE BALANCES LEDGER */}
                <TabPanel id="balances" className="space-y-4">
                    {/* Filter and Command Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <SegmentedControl
                            aria-label="Employment status filter"
                            selectedKeys={new Set([statusFilter])}
                            onSelectionChange={(keys) => {
                                const next = Array.from(keys)[0];
                                if (typeof next === 'string') {
                                    setStatusFilter(next);
                                    handleFilter({ status: next });
                                }
                            }}
                        >
                            <SegmentedControlItem id="all">All Active</SegmentedControlItem>
                            <SegmentedControlItem id="Permanent">Permanent</SegmentedControlItem>
                            <SegmentedControlItem id="Probation">Probation</SegmentedControlItem>
                            <SegmentedControlItem id="Contract">Contract</SegmentedControlItem>
                        </SegmentedControl>

                        <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground hidden sm:inline">
                                Active Statutory Cycle: <strong className="text-foreground">{currentYear}</strong> G.C.
                            </span>
                            <Button
                                type="button"
                                onClick={() => setIsTourOpen(true)}
                                variant="secondary"
                                size="small"
                                leadingIcon={RiCompass3Line}
                            >
                                <span className="hidden sm:inline">Tour Ledger</span>
                            </Button>
                            <ViewToggle value={viewMode} onChange={setViewMode} />
                        </div>
                    </div>

                    {/* Search, Department, Workplace Filters */}
                    <BoardCard data-tour="leave-search" className="border-border bg-card shadow-xs">
                        <BoardCardContent className="p-3">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <div className="flex items-center gap-1.5 flex-1 min-w-[200px] max-w-sm">
                                    <Input
                                        aria-label="Search staff leave balances"
                                        placeholder="Search name, file no, position..."
                                        value={search}
                                        onChange={setSearch}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleFilter({ search });
                                        }}
                                        leadingIcon={RiSearchLine}
                                        className="flex-1"
                                        fieldClassName="h-9"
                                    />
                                    {search && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="xs"
                                            iconOnly
                                            leadingIcon={RiCloseLine}
                                            aria-label="Clear search"
                                            onClick={() => {
                                                setSearch('');
                                                handleFilter({ search: '' });
                                            }}
                                        />
                                    )}
                                </div>

                                <div className="w-44 sm:w-48">
                                    <Select
                                        aria-label="Department filter"
                                        selectedKey={departmentId.length === 1 ? departmentId[0] : '__all__'}
                                        onSelectionChange={(key) => {
                                            const val = key == null ? '__all__' : String(key);
                                            const next = val === '__all__' ? [] : [val];
                                            setDepartmentId(next);
                                            handleFilter({ department_id: next });
                                        }}
                                        triggerClassName="h-9 rounded-lg text-xs"
                                    >
                                        <SelectItem id="__all__">All Departments</SelectItem>
                                        {departments.map((d) => (
                                            <SelectItem key={d.id} id={String(d.id)}>{d.name}</SelectItem>
                                        ))}
                                    </Select>
                                </div>

                                <div className="w-36 sm:w-40">
                                    <Select
                                        aria-label="Workplace filter"
                                        selectedKey={workPlace}
                                        onSelectionChange={(key) => {
                                            const val = key == null ? '__all__' : String(key);
                                            setWorkPlace(val);
                                            handleFilter({ work_place: val });
                                        }}
                                        triggerClassName="h-9 rounded-lg text-xs"
                                    >
                                        <SelectItem id="__all__">All Workplaces</SelectItem>
                                        <SelectItem id="Head Office">Head Office</SelectItem>
                                        <SelectItem id="Project">Project Sites</SelectItem>
                                        {workplaces.filter(w => !['Head Office', 'H.O', 'Project'].includes(w)).map((w) => (
                                            <SelectItem key={w} id={w}>{w}</SelectItem>
                                        ))}
                                    </Select>
                                </div>

                                {(search || departmentId.length > 0 || workPlace !== '__all__' || statusFilter !== 'all') && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="small"
                                        onClick={() => {
                                            setSearch('');
                                            setDepartmentId([]);
                                            setWorkPlace('__all__');
                                            setStatusFilter('all');
                                            router.get(route('leave.index'), {}, { preserveState: true, replace: true });
                                        }}
                                        className="text-xs text-muted-foreground hover:text-foreground"
                                    >
                                        Reset filters
                                    </Button>
                                )}
                            </div>
                        </BoardCardContent>
                    </BoardCard>

                    {/* Leave Ledger Table */}
                    <BoardCard data-tour="leave-table" className="border-border bg-card overflow-hidden shadow-sm">
                        {viewMode === 'table' ? (
                        <Table aria-label="Staff leave balances" selectionMode="none">
                            <TableHeader>
                                <TableColumn isRowHeader={false} className="w-24 text-xs font-semibold text-muted-foreground">
                                    <ExcelColumnFilter
                                        title="File no"
                                        enableSort
                                        sortKey="file_no"
                                        currentSortBy={sortBy}
                                        currentSortDir={sortDirection}
                                        onSort={handleSort}
                                    />
                                </TableColumn>
                                <TableColumn isRowHeader={false} className="text-xs font-semibold text-muted-foreground">
                                    <ExcelColumnFilter
                                        title="Staff name"
                                        enableSort
                                        sortKey="full_name"
                                        currentSortBy={sortBy}
                                        currentSortDir={sortDirection}
                                        onSort={handleSort}
                                    />
                                </TableColumn>
                                <TableColumn isRowHeader={false} className="text-xs font-semibold text-muted-foreground">
                                    <ExcelColumnFilter
                                        title="Department"
                                        columnKey="department_id"
                                        options={departments.map((d) => ({ label: d.name, value: String(d.id) }))}
                                        selectedValues={departmentId}
                                        onApply={(vals) => { setDepartmentId(vals); handleFilter({ department_id: vals }); }}
                                        onReset={() => { setDepartmentId([]); handleFilter({ department_id: [] }); }}
                                        enableSort
                                        sortKey="department_id"
                                        currentSortBy={sortBy}
                                        currentSortDir={sortDirection}
                                        onSort={handleSort}
                                    />
                                </TableColumn>
                                <TableColumn isRowHeader={false} className="text-xs font-semibold text-muted-foreground">
                                    <ExcelColumnFilter
                                        title="Employment date (E.C)"
                                        enableSort
                                        sortKey="employment_date_ec"
                                        currentSortBy={sortBy}
                                        currentSortDir={sortDirection}
                                        onSort={handleSort}
                                    />
                                </TableColumn>
                                <TableColumn isRowHeader={false} className="text-center text-xs font-semibold text-muted-foreground" data-tour="col-entitlement">Annual entitlement</TableColumn>
                                <TableColumn isRowHeader={false} className="text-center text-xs font-semibold text-muted-foreground">Carried over</TableColumn>
                                <TableColumn isRowHeader={false} className="text-center text-xs font-semibold text-muted-foreground">Days taken</TableColumn>
                                <TableColumn isRowHeader={false} className="text-center text-xs font-semibold text-muted-foreground">Remaining balance</TableColumn>
                                <TableColumn isRowHeader={false} className="text-right text-xs font-semibold text-muted-foreground"><span className="sr-only">Actions</span></TableColumn>
                            </TableHeader>
                            <TableBody
                                renderEmptyState={() => (
                                    <div className="text-center py-12 text-muted-foreground">
                                        No personnel records found matching your query.
                                    </div>
                                )}
                            >
                                {employees.data.map((emp, index) => (
                                    <TableRow key={emp.id} id={String(emp.id)} className="hover:bg-muted/40">
                                        <TableCell className="font-bold text-primary text-xs">
                                            {emp.file_no}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <div className="font-bold text-foreground text-sm">{emp.full_name}</div>
                                                {emp.status === 'Probation' && (
                                                    <Chip variant="caption" color="yellow">Probation</Chip>
                                                )}
                                                {emp.status === 'Contract' && (
                                                    <Chip variant="caption" color="blue">Contract</Chip>
                                                )}
                                            </div>
                                            <div className="text-xs text-muted-foreground">{emp.position}</div>
                                        </TableCell>
                                        <TableCell className="text-xs text-foreground/90">
                                            {emp.department?.name || 'General Operations'}
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground">
                                            {emp.employment_date_ec}
                                        </TableCell>
                                        <TableCell className="text-center font-bold text-foreground text-xs">
                                            {emp.statutory_entitlement} Days
                                        </TableCell>
                                        <TableCell className="text-center text-xs text-foreground/80 font-medium">
                                            {emp.carried_over_days > 0 ? (
                                                <span className="text-foreground font-semibold">{emp.carried_over_days} Days</span>
                                            ) : (
                                                <span className="text-muted-foreground">0 Days</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-center text-xs text-muted-foreground">
                                            {emp.display_taken} Days
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <span
                                                data-tour={index === 0 ? 'balance-badge' : undefined}
                                                className={`inline-flex items-center px-2 py-0.5 rounded-xs text-xs font-bold ${
                                                    emp.display_remaining <= 3 ? 'bg-destructive/10 text-destructive border border-destructive/25' :
                                                    emp.display_remaining <= 8 ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25' :
                                                    'bg-muted/40 text-primary'
                                                }`}
                                            >
                                                {emp.display_remaining} Days
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex flex-wrap items-center justify-end gap-2">
                                                <Button
                                                    data-tour={index === 0 ? 'first-deduct-btn' : undefined}
                                                    onClick={() => openAdjustModal(emp)}
                                                    size="xs"
                                                    leadingIcon={RiIndeterminateCircleLine}
                                                    className="font-bold"
                                                >
                                                    Deduct Leave
                                                </Button>
                                                {canManageBalances && (
                                                    <Button
                                                        onClick={() => openEditModal(emp)}
                                                        variant="secondary"
                                                        size="xs"
                                                        leadingIcon={RiPencilLine}
                                                    >
                                                        Edit
                                                    </Button>
                                                )}
                                                <Button
                                                    data-tour={index === 0 ? 'first-profile-btn' : undefined}
                                                    variant="secondary"
                                                    size="xs"
                                                    leadingIcon={RiEyeLine}
                                                    onClick={() => router.visit(route('employees.show', emp.id))}
                                                >
                                                    Profile
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                        ) : (
                            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
                                {employees.data.length === 0 ? (
                                    <div className="col-span-full py-12 text-center text-xs text-muted-foreground">
                                        No personnel records found matching your query.
                                    </div>
                                ) : (
                                    employees.data.map((emp, index) => (
                                        <div
                                            key={emp.id}
                                            className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:shadow-xs"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-bold text-foreground">{emp.full_name}</p>
                                                    <p className="text-[11px] font-semibold text-primary">{emp.file_no}</p>
                                                    <p className="truncate text-[11px] text-muted-foreground">
                                                        {emp.position} · {emp.department?.name || 'General Operations'}
                                                    </p>
                                                </div>
                                                <div className="flex flex-col items-end gap-1">
                                                    <span
                                                        data-tour={index === 0 ? 'balance-badge' : undefined}
                                                        className={`inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-[11px] font-bold ${getBalanceClass(emp.display_remaining)}`}
                                                    >
                                                        {emp.display_remaining} Days
                                                    </span>
                                                    {emp.status === 'Probation' && (
                                                        <Chip variant="caption" color="yellow">Probation</Chip>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="mt-3 grid grid-cols-4 gap-1.5 border-t border-border/60 pt-3 text-center">
                                                <div>
                                                    <p className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">Annual</p>
                                                    <p className="text-xs font-bold text-foreground">{emp.statutory_entitlement}</p>
                                                </div>
                                                <div className="border-l border-border/60">
                                                    <p className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">Carried</p>
                                                    <p className="text-xs font-bold text-foreground/90">{emp.carried_over_days}</p>
                                                </div>
                                                <div className="border-l border-border/60">
                                                    <p className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">Taken</p>
                                                    <p className="text-xs font-bold text-foreground/90">{emp.display_taken}</p>
                                                </div>
                                                <div className="border-l border-border/60">
                                                    <p className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">Balance</p>
                                                    <p className="text-xs font-bold text-foreground">{emp.display_remaining}</p>
                                                </div>
                                            </div>

                                            <p className="mt-2 text-[11px] text-muted-foreground">
                                                Employed: {emp.employment_date_ec} E.C.
                                            </p>

                                            <div className="mt-3 flex gap-2">
                                                <Button
                                                    data-tour={index === 0 ? 'first-deduct-btn' : undefined}
                                                    onClick={() => openAdjustModal(emp)}
                                                    size="xs"
                                                    leadingIcon={RiIndeterminateCircleLine}
                                                    className="flex-1 font-bold"
                                                >
                                                    Deduct Leave
                                                </Button>
                                                {canManageBalances && (
                                                    <Button
                                                        onClick={() => openEditModal(emp)}
                                                        variant="secondary"
                                                        size="xs"
                                                        leadingIcon={RiPencilLine}
                                                        aria-label={`Edit leave balance for ${emp.full_name}`}
                                                    >
                                                        Edit
                                                    </Button>
                                                )}
                                                <Button
                                                    data-tour={index === 0 ? 'first-profile-btn' : undefined}
                                                    variant="secondary"
                                                    size="xs"
                                                    leadingIcon={RiEyeLine}
                                                    onClick={() => router.visit(route('employees.show', emp.id))}
                                                >
                                                    Profile
                                                </Button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}

                {/* Pagination */}
                {employees.last_page > 1 && (
                    <div data-tour="leave-pagination" className="p-4 border-t border-border/60 bg-muted/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-muted-foreground">
                        <div>
                            Showing <strong>{employees.from || 0}</strong> to <strong>{employees.to || 0}</strong> of <strong>{employees.total}</strong> records
                        </div>
                        <div className="flex gap-1">
                            {employees.links.map((link, idx) => (
                                <Link
                                    key={idx}
                                    href={link.url || '#'}
                                    preserveState
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                                        link.active
                                            ? 'bg-primary text-primary-foreground border-primary font-semibold shadow-xs'
                                            : link.url
                                            ? 'bg-card text-foreground border-border hover:bg-muted'
                                            : 'bg-muted/40 text-muted-foreground/40 border-border/40 cursor-not-allowed'
                                    }`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </BoardCard>
        </TabPanel>

        {/* TAB 2: PENDING LEAVE REQUESTS QUEUE */}
        <TabPanel id="queue" className="space-y-6">
            <BoardCard className="border-border bg-card shadow-xs overflow-hidden">
                <BoardCardHeader className="py-4 px-6 border-b border-border/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                        <BoardCardTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                            <RiCalendarCheckLine className="w-5 h-5 text-primary" />
                            <span>Pending Leave Requests Queue</span>
                        </BoardCardTitle>
                        <BoardCardDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                            Review staff leave applications, evaluate remaining balance, and approve with deduction or as excused leave
                        </BoardCardDescription>
                    </div>
                    <div className="flex items-center gap-2 self-start sm:self-auto">
                        <Chip variant="caption" color="neutral" className="font-mono">
                            {pendingRequests.total} Waiting Review
                        </Chip>
                        {pendingRequests.last_page > 1 && (
                            <div className="flex items-center gap-1 text-xs">
                                <a
                                    href={pendingRequests.prev_page_url || '#'}
                                    className={`px-2 py-1 rounded border border-border ${pendingRequests.prev_page_url ? 'hover:bg-muted/40' : 'pointer-events-none opacity-40'}`}
                                >
                                    Prev
                                </a>
                                <span className="font-mono text-muted-foreground">
                                    {pendingRequests.current_page}/{pendingRequests.last_page}
                                </span>
                                <a
                                    href={pendingRequests.next_page_url || '#'}
                                    className={`px-2 py-1 rounded border border-border ${pendingRequests.next_page_url ? 'hover:bg-muted/40' : 'pointer-events-none opacity-40'}`}
                                >
                                    Next
                                </a>
                            </div>
                        )}
                    </div>
                </BoardCardHeader>

                <BoardCardContent className="p-0">
                    {pendingRequests.data.length === 0 ? (
                        <div className="py-14">
                            <EmptyStateVisual
                                src="/images/illustrations/empty-leave.png"
                                alt="Calendar tile with emerald approval checkmark"
                                title="All Caught Up!"
                                description="There are no pending employee leave requests waiting for administrative review."
                            />
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <Table aria-label="Pending leave requests" selectionMode="none">
                                <TableHeader className="bg-muted/40">
                                    <TableColumn isRowHeader={false} className="text-xs font-semibold text-muted-foreground">Staff Member</TableColumn>
                                    <TableColumn isRowHeader={false} className="text-xs font-semibold text-muted-foreground">Leave Type</TableColumn>
                                    <TableColumn isRowHeader={false} className="text-xs font-semibold text-muted-foreground">Duration &amp; Dates</TableColumn>
                                    <TableColumn isRowHeader={false} className="text-xs font-semibold text-muted-foreground">Handover &amp; Contact</TableColumn>
                                    <TableColumn isRowHeader={false} className="text-center text-xs font-semibold text-muted-foreground">Current Balance</TableColumn>
                                    <TableColumn isRowHeader={false} className="text-xs font-semibold text-muted-foreground">Reason</TableColumn>
                                    <TableColumn isRowHeader={false} className="text-right text-xs font-semibold text-muted-foreground">Action</TableColumn>
                                </TableHeader>
                                <TableBody className="divide-y divide-border/60">
                                    {pendingRequests.data.map((req) => (
                                        <TableRow key={req.id} id={String(req.id)} className="hover:bg-muted/30">
                                            <TableCell>
                                                <div className="font-bold text-foreground text-sm">
                                                    {req.employee?.full_name || 'Staff Member'}
                                                </div>
                                                <div className="text-xs font-semibold text-primary">
                                                    {req.employee?.file_no}
                                                </div>
                                                <div className="text-[11px] text-muted-foreground">
                                                    {req.employee?.department?.name || 'Operations'} · {req.employee?.position}
                                                </div>
                                                {req.assigned_approver && (
                                                    <div className="mt-1">
                                                        <span className="text-[10px] font-semibold text-primary bg-primary/10 border border-primary/20 px-1.5 py-0.5 rounded">
                                                            Directed to: {req.assigned_approver.name}
                                                        </span>
                                                    </div>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Chip variant="caption" color="blue">
                                                    {req.leave_type} Leave
                                                </Chip>
                                                {req.attachment_path && (
                                                    <div className="mt-1">
                                                        <a
                                                            href={`/storage/${req.attachment_path}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline font-medium"
                                                        >
                                                            <RiAttachment2 className="w-3 h-3" />
                                                            <span>Attachment</span>
                                                        </a>
                                                    </div>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <div className="font-mono font-bold text-foreground text-xs">
                                                    {req.requested_days} Working Day{req.requested_days > 1 ? 's' : ''}
                                                </div>
                                                <div className="text-xs font-mono text-muted-foreground">
                                                    {req.start_date_ec} – {req.end_date_ec}
                                                </div>
                                                <div className="text-[10px] text-muted-foreground">
                                                    ({req.start_date} to {req.end_date})
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="text-xs font-medium text-foreground">
                                                    {req.handover_employee?.full_name || 'None'}
                                                </div>
                                                <div className="text-[11px] font-mono text-muted-foreground">
                                                    {req.contact_phone || '—'}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold font-mono bg-muted text-primary">
                                                    {req.employee?.current_leave_balance?.remaining_days ?? 16} Days
                                                </span>
                                            </TableCell>
                                            <TableCell className="max-w-xs">
                                                <p className="text-xs text-foreground/90 line-clamp-2" title={req.reason}>
                                                    {req.reason}
                                                </p>
                                                <p className="text-[10px] text-muted-foreground mt-1">
                                                    Applied: {new Date(req.created_at).toLocaleDateString()}
                                                </p>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    size="xs"
                                                    onClick={() => openReviewModal(req)}
                                                    className="font-semibold"
                                                >
                                                    Review &amp; Decide
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </BoardCardContent>
            </BoardCard>
        </TabPanel>

        {/* TAB 3: DECISIONS AUDIT HISTORY */}
        <TabPanel id="history" className="space-y-6">
            <BoardCard className="border-border bg-card shadow-xs overflow-hidden">
                <BoardCardHeader className="py-4 px-6 border-b border-border/70">
                    <BoardCardTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                        <RiHistoryLine className="w-5 h-5 text-primary" />
                        <span>Recent Leave Decisions History</span>
                    </BoardCardTitle>
                    <BoardCardDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                        Audit trail of approved, rejected, and cancelled leave applications
                    </BoardCardDescription>
                </BoardCardHeader>

                <BoardCardContent className="p-0">
                    {recentRequests.length === 0 ? (
                        <div className="py-16 text-center text-xs text-muted-foreground">
                            No historic leave decisions recorded yet.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <Table aria-label="Recent leave decisions history" selectionMode="none">
                                <TableHeader className="bg-muted/40">
                                    <TableColumn isRowHeader={false} className="text-xs font-semibold text-muted-foreground">Staff Member</TableColumn>
                                    <TableColumn isRowHeader={false} className="text-xs font-semibold text-muted-foreground">Type &amp; Period</TableColumn>
                                    <TableColumn isRowHeader={false} className="text-xs font-semibold text-muted-foreground">Balance Impact</TableColumn>
                                    <TableColumn isRowHeader={false} className="text-xs font-semibold text-muted-foreground">Decision</TableColumn>
                                    <TableColumn isRowHeader={false} className="text-xs font-semibold text-muted-foreground">Reviewed By</TableColumn>
                                    <TableColumn isRowHeader={false} className="text-xs font-semibold text-muted-foreground">Notes</TableColumn>
                                </TableHeader>
                                <TableBody className="divide-y divide-border/60">
                                    {recentRequests.map((req) => (
                                        <TableRow key={req.id} id={String(req.id)} className="hover:bg-muted/30">
                                            <TableCell>
                                                <div className="font-bold text-foreground text-sm">
                                                    {req.employee?.full_name || 'Staff Member'}
                                                </div>
                                                <div className="text-xs font-semibold text-primary">
                                                    {req.employee?.file_no}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="text-xs font-semibold text-foreground">
                                                    {req.leave_type} ({req.requested_days} Days)
                                                </div>
                                                <div className="text-[11px] font-mono text-muted-foreground">
                                                    {req.start_date_ec} to {req.end_date_ec}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {req.status === 'Approved' ? (
                                                    req.is_deducted ? (
                                                        <Chip variant="caption" color="yellow" className="font-mono">
                                                            -{req.days_deducted} days
                                                        </Chip>
                                                    ) : (
                                                        <Chip variant="caption" color="lime">
                                                            Excused (0 Deduction)
                                                        </Chip>
                                                    )
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">—</span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <StatusChip status={req.status} />
                                            </TableCell>
                                            <TableCell>
                                                <div className="text-xs font-medium text-foreground">
                                                    {req.reviewer?.name || 'HR Administrator'}
                                                </div>
                                                <div className="text-[10px] text-muted-foreground font-mono">
                                                    {req.reviewed_at ? new Date(req.reviewed_at).toLocaleDateString() : '—'}
                                                </div>
                                            </TableCell>
                                            <TableCell className="max-w-xs">
                                                <p className="text-xs text-muted-foreground truncate" title={req.reviewer_notes || req.reason}>
                                                    {req.reviewer_notes || req.reason || '—'}
                                                </p>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </BoardCardContent>
            </BoardCard>
        </TabPanel>
    </Tabs>

    {/* HR Review Decision Modal */}
    <Modal
        isOpen={Boolean(selectedRequest)}
        onOpenChange={(open) => !open && setSelectedRequest(null)}
        size="lg"
        className="max-h-[90vh]"
    >
        {selectedRequest && (
            <form onSubmit={handleReviewSubmit} className="flex min-h-0 flex-1 flex-col gap-4">
                <ModalHeader
                    title="Review Employee Leave Application"
                    description="Determine statutory eligibility, choose deduction treatment, or record rejection reason."
                    icon={RiShieldCheckLine}
                />
                <ModalBody className="space-y-4">
                    {/* Staff Dossier Summary Banner */}
                    <div className="p-3.5 bg-muted/40 border border-border/80 rounded-xl space-y-2">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="font-bold text-foreground text-sm">{selectedRequest.employee?.full_name}</p>
                                <p className="text-xs font-semibold text-primary">{selectedRequest.employee?.file_no} · {selectedRequest.employee?.position}</p>
                                <p className="text-[11px] text-muted-foreground">{selectedRequest.employee?.department?.name || 'General Operations'}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-[10px] font-bold text-muted-foreground uppercase">Current Balance</p>
                                <p className="text-sm font-extrabold text-primary font-mono">
                                    {selectedRequest.employee?.current_leave_balance?.remaining_days ?? 16} Working Days
                                </p>
                            </div>
                        </div>

                        <div className="pt-2 border-t border-border/60 grid grid-cols-2 gap-2 text-xs">
                            <div>
                                <span className="text-muted-foreground">Type: </span>
                                <strong className="text-foreground">{selectedRequest.leave_type} Leave</strong>
                            </div>
                            <div>
                                <span className="text-muted-foreground">Duration: </span>
                                <strong className="text-foreground">{selectedRequest.requested_days} Days</strong>
                            </div>
                            <div>
                                <span className="text-muted-foreground">Dates (E.C.): </span>
                                <span className="font-mono text-foreground font-medium">{selectedRequest.start_date_ec} – {selectedRequest.end_date_ec}</span>
                            </div>
                            <div>
                                <span className="text-muted-foreground">Dates (G.C.): </span>
                                <span className="font-mono text-muted-foreground">{selectedRequest.start_date} to {selectedRequest.end_date}</span>
                            </div>
                            {selectedRequest.handover_employee && (
                                <div className="col-span-2">
                                    <span className="text-muted-foreground">Handover: </span>
                                    <span className="text-foreground font-medium">{selectedRequest.handover_employee.full_name} ({selectedRequest.handover_employee.position})</span>
                                </div>
                            )}
                            {selectedRequest.contact_phone && (
                                <div className="col-span-2">
                                    <span className="text-muted-foreground">Contact Phone: </span>
                                    <span className="text-foreground font-mono">{selectedRequest.contact_phone}</span>
                                </div>
                            )}
                            <div className="col-span-2 pt-1">
                                <span className="text-muted-foreground">Reason: </span>
                                <span className="text-foreground">{selectedRequest.reason}</span>
                            </div>
                            {selectedRequest.attachment_path && (
                                <div className="col-span-2 pt-1">
                                    <a
                                        href={`/storage/${selectedRequest.attachment_path}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-semibold"
                                    >
                                        <RiAttachment2 className="w-3.5 h-3.5" />
                                        <span>View Attached Supporting Document</span>
                                    </a>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Decision Choice */}
                    <div>
                        <span className="block text-xs font-bold text-foreground mb-2">
                            Administrative Decision <span className="text-destructive">*</span>
                        </span>
                        <div className="grid grid-cols-2 gap-3">
                            <Button
                                type="button"
                                variant={reviewData.decision === 'approve' ? 'primary' : 'secondary'}
                                size="small"
                                leadingIcon={RiCheckboxCircleLine}
                                onClick={() => setReviewData('decision', 'approve')}
                                className="w-full"
                            >
                                Approve Request
                            </Button>
                            <Button
                                type="button"
                                variant={reviewData.decision === 'reject' ? 'danger' : 'secondary'}
                                size="small"
                                leadingIcon={RiCloseCircleLine}
                                onClick={() => setReviewData('decision', 'reject')}
                                className="w-full"
                            >
                                Reject Request
                            </Button>
                        </div>
                    </div>

                    {/* When Approved: Deduction Option */}
                    {reviewData.decision === 'approve' && (
                        <div className="space-y-3 p-3.5 rounded-xl border border-border/80 bg-muted/20">
                            <Checkbox
                                isSelected={reviewData.deduct_balance}
                                onChange={(checked) => setReviewData('deduct_balance', checked)}
                            >
                                Deduct from Annual Leave Balance
                            </Checkbox>

                            {reviewData.deduct_balance ? (
                                <NumberField
                                    label="Days to Deduct from Annual Balance"
                                    step={0.5}
                                    minValue={0.5}
                                    maxValue={60}
                                    value={Number(reviewData.days_to_deduct) || 0.5}
                                    onChange={(val) => setReviewData('days_to_deduct', String(val))}
                                    fieldClassName="h-9"
                                />
                            ) : (
                                <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg text-xs text-blue-700 dark:text-blue-300">
                                    <strong className="block font-semibold mb-0.5">Approved as Excused / Special Leave</strong>
                                    Zero days will be deducted from the employee&apos;s annual leave balance (Compassionate, statutory special leave, or extreme circumstance).
                                </div>
                            )}

                            <Input
                                label="Reviewer Notes (Optional)"
                                value={reviewData.reviewer_notes}
                                onChange={(val) => setReviewData('reviewer_notes', val)}
                                placeholder="e.g. Approved per medical note / Art. 81"
                                fieldClassName="h-9"
                            />
                        </div>
                    )}

                    {/* When Rejected: Mandatory Reason */}
                    {reviewData.decision === 'reject' && (
                        <div className="space-y-2 p-3.5 rounded-xl border border-destructive/20 bg-destructive/5">
                            <Textarea
                                label="Rejection Reason"
                                isRequired
                                rows={3}
                                value={reviewData.reviewer_notes}
                                onChange={(val) => setReviewData('reviewer_notes', val)}
                                placeholder="Explain to the employee why this leave request cannot be approved at this time..."
                                isInvalid={Boolean(reviewErrors.reviewer_notes)}
                                hint={reviewErrors.reviewer_notes}
                            />
                        </div>
                    )}
                </ModalBody>

                <ModalFooter className="border-t border-border/70 pt-3">
                    <Button
                        type="button"
                        variant="secondary"
                        size="small"
                        onClick={() => setSelectedRequest(null)}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        variant={reviewData.decision === 'reject' ? 'danger' : 'primary'}
                        size="small"
                        disabled={reviewProcessing}
                    >
                        {reviewProcessing ? 'Saving Decision...' : reviewData.decision === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
                    </Button>
                </ModalFooter>
            </form>
        )}
    </Modal>

            {/* Deduct Leave Modal */}
            <Modal
                isOpen={Boolean(selectedStaff)}
                onOpenChange={(open) => !open && setSelectedStaff(null)}
                size="md"
                className="max-h-[90vh]"
            >
                <form onSubmit={handleDeductSubmit} className="flex min-h-0 flex-1 flex-col gap-4">
                    <ModalHeader
                        title="Record Taken Annual Leave"
                        description={`${selectedStaff?.full_name ?? ''} (${selectedStaff?.file_no ?? ''})`}
                        icon={RiIndeterminateCircleLine}
                    />
                    <ModalBody className="space-y-4">
                        <div className="p-3 bg-muted/40 border border-border rounded-lg text-xs flex justify-between">
                            <span className="text-muted-foreground">Current Remaining Balance:</span>
                            <span className="font-bold text-primary">{selectedStaff?.display_remaining} Working Days</span>
                        </div>

                        <NumberField
                            label="Number of Days Deducted"
                            isRequired
                            step={0.5}
                            minValue={0.5}
                            maxValue={60}
                            value={Number(data.days_deducted) || 0.5}
                            onChange={(val) => setData('days_deducted', String(val))}
                            isInvalid={Boolean(errors.days_deducted)}
                            hint={errors.days_deducted}
                            fieldClassName="h-10"
                        />

                        <Input
                            label="Leave Reason / Description"
                            value={data.reason}
                            onChange={(val) => setData('reason', val)}
                            placeholder="e.g. Annual Vacation, Family Affairs"
                            fieldClassName="h-10"
                        />
                    </ModalBody>

                    <ModalFooter className="border-t border-border/60 pt-3">
                        <Button
                            type="button"
                            variant="secondary"
                            size="small"
                            onClick={() => setSelectedStaff(null)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            size="small"
                            disabled={processing}
                        >
                            {processing ? 'Recording...' : 'Deduct Days'}
                        </Button>
                    </ModalFooter>
                </form>
            </Modal>

            {/* Edit Leave Balance Modal (HR/SysAdmin only) */}
            {canManageBalances && (
                <Modal
                    isOpen={Boolean(selectedEditStaff)}
                    onOpenChange={(open) => {
                        if (!open) {
                            setSelectedEditStaff(null);
                            clearEditErrors();
                        }
                    }}
                    size="lg"
                    className="max-h-[90vh]"
                >
                    <form onSubmit={handleEditSubmit} className="flex min-h-0 flex-1 flex-col gap-4">
                        <ModalHeader
                            title="Edit Leave Balance"
                            description={`${selectedEditStaff?.full_name ?? ''} (${selectedEditStaff?.file_no ?? ''})${
                                selectedEditStaff?.department?.name ? ` · ${selectedEditStaff.department.name}` : ''
                            } · ${currentYear} Leave Year`}
                            icon={RiPencilLine}
                        />
                        <ModalBody className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <NumberField
                                    id="edit-entitled-days"
                                    label="Statutory Entitlement"
                                    isRequired
                                    step={0.5}
                                    minValue={0}
                                    maxValue={100}
                                    value={Number(editData.entitled_days) || 0}
                                    onChange={(val) => setEditData('entitled_days', String(val))}
                                    isInvalid={Boolean(editErrors.entitled_days)}
                                    hint={editErrors.entitled_days}
                                    fieldClassName="h-10"
                                />

                                <NumberField
                                    id="edit-carried-days"
                                    label="Carried Over"
                                    isRequired
                                    step={0.5}
                                    minValue={0}
                                    maxValue={100}
                                    value={Number(editData.carried_over_days) || 0}
                                    onChange={(val) => setEditData('carried_over_days', String(val))}
                                    isInvalid={Boolean(editErrors.carried_over_days)}
                                    hint={
                                        editErrors.carried_over_days ||
                                        (selectedEditStaff?.max_carryover !== undefined
                                            ? `Statutory cap: ${formatDays(selectedEditStaff.max_carryover)} days`
                                            : undefined)
                                    }
                                    fieldClassName="h-10"
                                />

                                <NumberField
                                    id="edit-taken-days"
                                    label="Days Taken"
                                    isRequired
                                    step={0.5}
                                    minValue={0}
                                    maxValue={100}
                                    value={Number(editData.taken_days) || 0}
                                    onChange={(val) => setEditData('taken_days', String(val))}
                                    isInvalid={Boolean(editErrors.taken_days)}
                                    hint={editErrors.taken_days}
                                    fieldClassName="h-10"
                                />
                            </div>

                            <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-4 py-3">
                                <div>
                                    <p className="text-xs font-semibold text-muted-foreground">Computed Remaining Balance</p>
                                    <p className="text-[11px] text-muted-foreground mt-0.5">
                                        Entitlement + Carried Over − Days Taken
                                    </p>
                                </div>
                                <span className={`inline-flex items-center rounded-md px-2.5 py-1 text-sm font-bold tabular-nums ${getBalanceClass(editPreviewRemaining)}`}>
                                    {formatDays(editPreviewRemaining)} Days
                                </span>
                            </div>

                            {((parseFloat(editData.entitled_days) || 0) > (selectedEditStaff?.statutory_entitlement ?? 0) ||
                                (selectedEditStaff?.max_carryover !== undefined && (parseFloat(editData.carried_over_days) || 0) > selectedEditStaff.max_carryover)) && (
                                <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                                    <RiErrorWarningLine className="w-4 h-4 shrink-0 mt-0.5" />
                                    <span>
                                        This entry exceeds the statutory entitlement or 2-year carryover cap. Saving is still allowed for authorized HR corrections and will be recorded in the audit history.
                                    </span>
                                </div>
                            )}

                            <Textarea
                                id="edit-adjustment-reason"
                                label="Reason for Adjustment"
                                isRequired
                                maxLength={500}
                                rows={3}
                                value={editData.reason}
                                onChange={(val) => setEditData('reason', val)}
                                placeholder="e.g. Correcting imported legacy balance, approved carryover correction, data entry fix..."
                                isInvalid={Boolean(editErrors.reason)}
                                hint={editErrors.reason}
                            />

                            {selectedEditStaff?.balance_adjustments && selectedEditStaff.balance_adjustments.length > 0 && (
                                <div className="border-t border-border/60 pt-4 mt-2">
                                    <div className="flex items-center gap-2 mb-2">
                                        <RiHistoryLine className="w-3.5 h-3.5 text-muted-foreground" />
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                            Recent Adjustment History
                                        </h4>
                                    </div>
                                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                        {selectedEditStaff.balance_adjustments.map((adj) => (
                                            <div key={adj.id} className="rounded-lg border border-border/70 bg-muted/20 px-3 py-2 text-xs">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-semibold text-foreground">{adj.adjusted_by}</span>
                                                    <span className="text-[11px] text-muted-foreground">{adj.created_at}</span>
                                                </div>
                                                <p className="text-[11px] text-muted-foreground mt-1">
                                                    Entitled {formatDays(adj.old.entitled_days)} → {formatDays(adj.new.entitled_days)}
                                                    {' · '}Carried {formatDays(adj.old.carried_over_days)} → {formatDays(adj.new.carried_over_days)}
                                                    {' · '}Taken {formatDays(adj.old.taken_days)} → {formatDays(adj.new.taken_days)}
                                                    {' · '}Remaining {formatDays(adj.old.remaining_days)} → {formatDays(adj.new.remaining_days)}
                                                </p>
                                                <p className="text-[11px] text-foreground/80 mt-1">“{adj.reason}”</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </ModalBody>

                        <ModalFooter className="border-t border-border/60 pt-3">
                            <Button
                                type="button"
                                variant="secondary"
                                size="small"
                                onClick={() => {
                                    setSelectedEditStaff(null);
                                    clearEditErrors();
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                size="small"
                                disabled={editProcessing}
                            >
                                {editProcessing ? 'Saving...' : 'Save Balance'}
                            </Button>
                        </ModalFooter>
                    </form>
                </Modal>
            )}

            {/* Interactive Element-Spotlight Joyride Tour */}
            <InteractiveTour
                steps={leaveTourSteps}
                isOpen={isTourOpen}
                onClose={() => setIsTourOpen(false)}
                tourTitle="Leave ledger tour"
            />
        </AuthenticatedLayout>
    );
}


