import { useState, useEffect } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { parseDate } from '@internationalized/date';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePageTour } from '@/Components/TourProvider';
import { BoardCard, BoardCardContent } from '@/Components/board';
import { Chip, type ChipColor } from '@/Components/boardui/components/base/badges/chip';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { DatePicker } from '@/Components/boardui/components/base/date-picker/date-picker';
import { Textarea } from '@/Components/boardui/components/base/textarea/textarea';
import {
    AlertDialog,
    Modal,
    ModalBody,
    ModalFooter,
    ModalHeader,
} from '@/Components/boardui/components/base/modal/modal';
import ViewToggle, { useViewMode } from '@/Components/ViewToggle';
import ExcelColumnFilter from '@/Components/ExcelColumnFilter';
import {
    Table,
    TableBody,
    TableCell,
    TableColumn,
    TableHeader,
    TableRow,
} from '@/Components/boardui/components/base/table/table';
import {
    RiSearchLine,
    RiEyeLine,
    RiCalculatorLine,
    RiUserFollowLine,
    RiMoreLine,
} from '@remixicon/react';
import axios from 'axios';
import ReinstateEmployeeDialog, {
    type DepartmentOption,
    type ReinstateSeparationSummary,
    type ReinstateTargetEmployee,
    type WorkplaceOption,
} from '@/Components/ReinstateEmployeeDialog';

import {
    Dropdown,
    DropdownItem,
    DropdownPopover,
    DropdownTrigger,
} from '@/Components/boardui/components/base/dropdown/dropdown';
import { Checkbox } from '@/Components/boardui/components/base/checkbox/checkbox';
import { Input } from '@/Components/boardui/components/base/input/input';
import { Label } from '@/Components/boardui/components/base/input/label';
import { Select, SelectItem } from '@/Components/boardui/components/base/select/select';
interface SeparationItem {
    id: number;
    separation_type: string;
    effective_date: string;
    reason?: string;
    basic_salary_at_separation: number;
    completed_years_service: number;
    severance_amount: number;
    unused_leave_days?: number;
    leave_payout_amount?: number;
    severance_paid: boolean;
    reinstated_at?: string | null;
    reinstatement_type?: 'Rehire' | 'Rescinded' | null;
    reinstatement_effective_date?: string | null;
    reinstatement_reason?: string | null;
    reinstated_by?: { id: number; name: string } | null;
    employee: {
        id: number;
        file_no: string;
        full_name: string;
        status: string;
        department_id?: number | null;
        position?: string;
        work_place?: string;
        employment_type?: string;
        contract_type?: string;
        department?: { id?: number; name: string };
        current_salary?: { basic_salary: number } | null;
    };
}

interface ActiveStaffOption {
    id: number;
    file_no: string;
    full_name: string;
    employment_date: string;
}

interface Props {
    separations: {
        data: SeparationItem[];
        current_page: number;
        last_page: number;
        total: number;
        from: number;
        to: number;
        links: { url: string | null; label: string; active: boolean }[];
    };
    filters: {
        search?: string;
        separation_type?: string | string[];
        department_id?: string | string[];
        payment_status?: string | string[];
        sort_by?: string;
        sort_direction?: 'asc' | 'desc';
    };
    stats: {
        total_separations: number;
        total_severance_paid: number;
        pending_severance_liability: number;
        total_leave_paid?: number;
        pending_leave_liability?: number;
    };
    activeEmployees: ActiveStaffOption[];
    separationTypes?: string[];
    departments?: DepartmentOption[];
    workplaces?: WorkplaceOption[];
}

export default function Index({
    separations,
    filters,
    stats,
    activeEmployees,
    separationTypes = [],
    departments = [],
    workplaces = [],
}: Props) {
    const toArray = (value?: string | string[] | null) =>
        Array.isArray(value) ? value : value ? [value] : [];

    const [search, setSearch] = useState(filters.search || '');
    const [separationType, setSeparationType] = useState<string[]>(toArray(filters.separation_type));
    const [departmentId, setDepartmentId] = useState<string[]>(toArray(filters.department_id));
    const [paymentStatus, setPaymentStatus] = useState<string[]>(toArray(filters.payment_status));
    const [sortBy, setSortBy] = useState(filters.sort_by || '');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>(filters.sort_direction || 'desc');
    const [viewMode, setViewMode] = useViewMode('separations');
    const [showModal, setShowModal] = useState(false);
    const [payoutToMarkPaid, setPayoutToMarkPaid] = useState<number | null>(null);
    const [reinstateTarget, setReinstateTarget] = useState<{
        employee: ReinstateTargetEmployee;
        separation: ReinstateSeparationSummary;
    } | null>(null);

    const firstDisbursableId = separations.data.find((item) => {
        const total = Number(item.severance_amount || 0) + Number(item.leave_payout_amount || 0);
        return !item.severance_paid && total > 0;
    })?.id;

    usePageTour('separations.index', {
        filterStep: (step) =>
            step.id === 'separations-disburse' ? Boolean(firstDisbursableId) : true,
    });
    const [previewCalc, setPreviewCalc] = useState<{
        years_service: number;
        basic_salary: number;
        first_year_amount: number;
        subsequent_amount: number;
        raw_total: number;
        statutory_cap: number;
        final_payout: number;
        is_capped: boolean;
        unused_leave_days: number;
        leave_payout_amount: number;
        total_settlement: number;
    } | null>(null);

    const { data, setData, post, processing, reset, errors } = useForm({
        employee_id: activeEmployees.length > 0 ? String(activeEmployees[0].id) : '',
        separation_type: 'Termination_Without_Cause',
        effective_date: new Date().toISOString().split('T')[0],
        reason: '',
        severance_paid: false,
    });

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-ET', {
            style: 'currency',
            currency: 'ETB',
            minimumFractionDigits: 2,
        }).format(val);
    };

    const handleFilter = (updates: Record<string, unknown>) => {
        router.get(
            route('separations.index'),
            {
                search,
                separation_type: separationType,
                department_id: departmentId,
                payment_status: paymentStatus,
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

    // Live calculate statutory severance when employee or date changes
    useEffect(() => {
        if (showModal && data.employee_id) {
            axios.get(route('separations.calculate', data.employee_id), {
                params: { effective_date: data.effective_date },
            })
            .then(res => setPreviewCalc(res.data))
            .catch(() => setPreviewCalc(null));
        }
    }, [data.employee_id, data.effective_date, showModal]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('separations.store'), {
            onSuccess: () => {
                setShowModal(false);
                reset();
            },
        });
    };

    const handleMarkPaid = (id: number) => {
        setPayoutToMarkPaid(id);
    };

    const confirmMarkPaid = () => {
        if (!payoutToMarkPaid) return;
        router.patch(route('separations.mark-paid', payoutToMarkPaid), {}, {
            preserveScroll: true,
            onFinish: () => setPayoutToMarkPaid(null),
        });
    };

    const openReinstate = (item: SeparationItem) => {
        setReinstateTarget({
            employee: {
                id: item.employee.id,
                file_no: item.employee.file_no,
                full_name: item.employee.full_name,
                status: item.employee.status,
                department_id: item.employee.department_id,
                department_name: item.employee.department?.name,
                position: item.employee.position,
                work_place: item.employee.work_place,
                employment_type: item.employee.employment_type,
                contract_type: item.employee.contract_type,
                current_basic_salary: item.employee.current_salary?.basic_salary ?? item.basic_salary_at_separation,
            },
            separation: {
                id: item.id,
                separation_type: item.separation_type,
                effective_date: item.effective_date,
                reason: item.reason,
                severance_amount: item.severance_amount,
                leave_payout_amount: item.leave_payout_amount,
                severance_paid: item.severance_paid,
            },
        });
    };

    const formatAmount = (val: number) =>
        Number(val || 0) > 0 ? formatCurrency(val) : '—';

    const formatType = (typeStr: string) => {
        return typeStr.replace(/_/g, ' ');
    };

    const getSeparationChipColor = (typeStr: string): ChipColor => {
        switch (typeStr) {
            case 'Resignation':
                return 'cyan';
            case 'Termination_Without_Cause':
                return 'rose';
            case 'Termination_With_Cause':
                return 'yellow';
            case 'Layoff':
                return 'purple';
            case 'Retirement':
                return 'lime';
            case 'Probation_Failed':
                return 'orange';
            case 'Contract_Expired':
                return 'gray';
            default:
                return 'neutral';
        }
    };

    return (
        <AuthenticatedLayout
            title="Separations & Severance Ledger"
            subtitle="Manage personnel exits and automated statutory severance calculations per Ethiopian Labour Proclamation 1156/2019 (Arts. 39â€“41)."
        >
            <Head title="Separations & Severance - Elhadar Engineering HRMS" />

            {/* Filter and Action Bar */}
            <BoardCard data-tour="separations-filters" className="border-border bg-card shadow-xs mb-6">
                <BoardCardContent className="p-4">
                    <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto flex-1">
                            <Input
                                placeholder="Search by name, file no..."
                                value={search}
                                onChange={(value) => setSearch(value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleFilter({ search });
                                }}
                                leadingIcon={RiSearchLine}
                                className="w-full sm:w-80"
                                fieldClassName="h-11"
                            />

                            <Select
                                aria-label="Separation type filter"
                                selectedKey={separationType.length === 1 ? separationType[0] : '__all__'}
                                onSelectionChange={(key) => {
                                    const v = key == null ? '__all__' : String(key);
                                    const next = v === '__all__' ? [] : [v];
                                    setSeparationType(next);
                                    handleFilter({ separation_type: next });
                                }}
                                className="w-full sm:w-auto"
                                triggerClassName="h-11 min-w-[200px] rounded-xl text-xs"
                            >
                                <SelectItem id="__all__">All Separation Types</SelectItem>
                                <SelectItem id="Resignation">Resignation</SelectItem>
                                <SelectItem id="Termination_Without_Cause">Termination Without Cause</SelectItem>
                                <SelectItem id="Termination_With_Cause">Termination With Cause</SelectItem>
                                <SelectItem id="Layoff">Workforce Layoff</SelectItem>
                                <SelectItem id="Retirement">Statutory Retirement</SelectItem>
                                <SelectItem id="Probation_Failed">Probation Failed</SelectItem>
                                <SelectItem id="Contract_Expired">Contract Expired</SelectItem>
                            </Select>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <ViewToggle value={viewMode} onChange={setViewMode} />
                            <Button
                                data-tour="separations-calculator-btn"
                                onClick={() => setShowModal(true)}
                                leadingIcon={RiCalculatorLine}
                                className="shrink-0"
                            >
                                Record Exit &amp; Estimate Severance
                            </Button>
                        </div>
                    </div>
                </BoardCardContent>
            </BoardCard>

            {/* Separations Table */}
            <BoardCard data-tour="separations-ledger" className="overflow-hidden border-border bg-card shadow-xs">
                {viewMode === 'table' ? (
                <Table aria-label="Separations and severance ledger" selectionMode="none" className="[&_td]:px-3 [&_th]:px-3">
                    <TableHeader>
                        <TableColumn isRowHeader={false} className="whitespace-nowrap">
                            <ExcelColumnFilter
                                title="File no"
                                enableSort
                                sortKey="file_no"
                                currentSortBy={sortBy}
                                currentSortDir={sortDirection}
                                onSort={handleSort}
                            />
                        </TableColumn>
                        <TableColumn isRowHeader={false} className="min-w-[170px]">
                            <ExcelColumnFilter
                                title="Staff name"
                                enableSort
                                sortKey="full_name"
                                currentSortBy={sortBy}
                                currentSortDir={sortDirection}
                                onSort={handleSort}
                            />
                        </TableColumn>
                        <TableColumn isRowHeader={false} className="min-w-[120px]">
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
                        <TableColumn isRowHeader={false} className="min-w-[120px] whitespace-nowrap">
                            <ExcelColumnFilter
                                title="Separation type"
                                columnKey="separation_type"
                                options={separationTypes.map((type) => ({ label: formatType(type), value: type }))}
                                selectedValues={separationType}
                                onApply={(vals) => { setSeparationType(vals); handleFilter({ separation_type: vals }); }}
                                onReset={() => { setSeparationType([]); handleFilter({ separation_type: [] }); }}
                                enableSort
                                sortKey="separation_type"
                                currentSortBy={sortBy}
                                currentSortDir={sortDirection}
                                onSort={handleSort}
                            />
                        </TableColumn>
                        <TableColumn isRowHeader={false} className="whitespace-nowrap">
                            <ExcelColumnFilter
                                title="Effective date"
                                enableSort
                                sortKey="effective_date"
                                currentSortBy={sortBy}
                                currentSortDir={sortDirection}
                                onSort={handleSort}
                            />
                        </TableColumn>
                        <TableColumn isRowHeader={false} className="text-center whitespace-nowrap">Service</TableColumn>
                        <TableColumn isRowHeader={false} className="text-right whitespace-nowrap">Severance pay</TableColumn>
                        <TableColumn isRowHeader={false} className="text-right whitespace-nowrap">Leave payout</TableColumn>
                        <TableColumn isRowHeader={false} className="text-right whitespace-nowrap">Total settlement</TableColumn>
                        <TableColumn isRowHeader={false}>
                            <ExcelColumnFilter
                                title="Status"
                                columnKey="payment_status"
                                options={[
                                    { label: 'Disbursed', value: 'paid' },
                                    { label: 'Unpaid', value: 'unpaid' },
                                ]}
                                selectedValues={paymentStatus}
                                onApply={(vals) => { setPaymentStatus(vals); handleFilter({ payment_status: vals }); }}
                                onReset={() => { setPaymentStatus([]); handleFilter({ payment_status: [] }); }}
                                enableSort
                                sortKey="payment_status"
                                currentSortBy={sortBy}
                                currentSortDir={sortDirection}
                                onSort={handleSort}
                            />
                        </TableColumn>
                        <TableColumn isRowHeader={false} className="w-24 text-right"><span className="sr-only">Actions</span></TableColumn>
                    </TableHeader>
                    <TableBody
                        renderEmptyState={() => (
                            <div className="py-16 text-center">
                                <div className="flex flex-col items-center gap-2">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                                        <RiSearchLine className="h-5 w-5" />
                                    </div>
                                    <p className="text-sm font-medium text-foreground">No separation records found</p>
                                    <p className="text-xs text-muted-foreground">Try a different name, file number or separation type.</p>
                                </div>
                            </div>
                        )}
                    >
                        {separations.data.map((item) => {
                            const leavePay = Number(item.leave_payout_amount || 0);
                            const totalSettlement = Number(item.severance_amount || 0) + leavePay;

                            return (
                            <TableRow key={item.id} id={String(item.id)} className="align-middle">
                                <TableCell className="whitespace-nowrap font-mono text-xs font-medium text-primary">
                                    {item.employee.file_no}
                                </TableCell>
                                <TableCell>
                                    <div className="text-sm font-medium text-foreground">{item.employee.full_name}</div>
                                    <div className="max-w-[220px] truncate text-xs text-muted-foreground">{item.reason || 'No exit notes'}</div>
                                </TableCell>
                                <TableCell className="text-xs text-foreground/90">
                                    {item.employee.department?.name || 'Operations'}
                                </TableCell>
                                <TableCell>
                                    <Chip
                                        variant="caption"
                                        color={getSeparationChipColor(item.separation_type)}
                                        className="whitespace-nowrap"
                                    >
                                        {formatType(item.separation_type)}
                                    </Chip>
                                </TableCell>
                                <TableCell className="whitespace-nowrap text-xs tabular-nums text-foreground/90">
                                    {item.effective_date}
                                </TableCell>
                                <TableCell className="whitespace-nowrap text-center text-xs tabular-nums text-foreground/90">
                                    {item.completed_years_service} yrs
                                </TableCell>
                                <TableCell className="whitespace-nowrap text-right text-xs tabular-nums text-foreground">
                                    {formatAmount(item.severance_amount)}
                                </TableCell>
                                <TableCell className="whitespace-nowrap text-right text-xs tabular-nums text-foreground">
                                    {formatAmount(leavePay)}
                                    {leavePay > 0 && item.unused_leave_days !== undefined && (
                                        <span className="block text-[11px] text-muted-foreground">
                                            {item.unused_leave_days} days
                                        </span>
                                    )}
                                </TableCell>
                                <TableCell className="whitespace-nowrap text-right text-sm font-semibold tabular-nums text-foreground">
                                    {formatAmount(totalSettlement)}
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <Chip variant="caption" color={item.severance_paid ? 'lime' : 'neutral'}>
                                            {item.severance_paid ? 'Disbursed' : 'Unpaid'}
                                        </Chip>
                                        {item.reinstated_at && (
                                            <Chip variant="caption" color="cyan">
                                                {item.reinstatement_type === 'Rescinded' ? 'Rescinded' : 'Rehired'}
                                            </Chip>
                                        )}
                                    </div>
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex items-center justify-end gap-1.5">
                                        {!item.severance_paid && totalSettlement > 0 && (
                                            <Button
                                                data-tour={item.id === firstDisbursableId ? 'separations-disburse-btn' : undefined}
                                                onClick={() => handleMarkPaid(item.id)}
                                                size="xs"
                                                className="px-3 text-xs"
                                            >
                                                Disburse
                                            </Button>
                                        )}
                                        <Dropdown>
                                            <DropdownTrigger
                                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-background-secondary-hover hover:text-text-primary"
                                                aria-label={`Actions for ${item.employee.full_name}`}
                                            >
                                                <RiMoreLine className="h-4 w-4" aria-hidden />
                                            </DropdownTrigger>
                                            <DropdownPopover
                                                aria-label={`Actions for ${item.employee.full_name}`}
                                                placement="bottom end"
                                                className="w-48"
                                            >
                                                {item.employee.status === 'Separated' && !item.reinstated_at && (
                                                    <DropdownItem onSelect={() => openReinstate(item)}>
                                                        <RiUserFollowLine className="h-4 w-4 text-text-secondary" aria-hidden />
                                                        <span>Reinstate</span>
                                                    </DropdownItem>
                                                )}
                                                <DropdownItem onSelect={() => router.visit(route('employees.show', item.employee.id))}>
                                                    <RiEyeLine className="h-4 w-4 text-text-secondary" aria-hidden />
                                                    <span>View profile</span>
                                                </DropdownItem>
                                            </DropdownPopover>
                                        </Dropdown>
                                    </div>
                                </TableCell>
                            </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
                ) : (
                    <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
                        {separations.data.length === 0 ? (
                            <div className="col-span-full py-12 text-center text-xs text-muted-foreground">
                                No employee separation records found matching your query.
                            </div>
                        ) : (
                            separations.data.map((item) => {
                                const leavePay = Number(item.leave_payout_amount || 0);
                                const totalSettlement = Number(item.severance_amount || 0) + leavePay;

                                return (
                                <div
                                    key={item.id}
                                    className="rounded-xl border border-border/60 bg-muted/40 p-4 transition-colors hover:border-border hover:bg-background-primary-default"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-bold text-foreground">{item.employee.full_name}</p>
                                            <p className="text-[11px] font-semibold text-primary">
                                                {item.employee.file_no} · {item.employee.department?.name || 'Operations'}
                                            </p>
                                        </div>
                                        <Chip
                                            variant="caption"
                                            color={getSeparationChipColor(item.separation_type)}
                                            className="shrink-0"
                                        >
                                            {formatType(item.separation_type)}
                                        </Chip>
                                    </div>

                                    <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border/60 pt-3 text-center">
                                        <div>
                                            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Service</p>
                                            <p className="text-sm font-bold text-foreground">{item.completed_years_service} Yrs</p>
                                        </div>
                                        <div className="border-x border-border/60">
                                            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Effective</p>
                                            <p className="text-[11px] font-bold text-foreground/90">{item.effective_date}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Settlement</p>
                                            <p className="text-[11px] font-bold text-foreground">
                                                {formatCurrency(totalSettlement)}
                                            </p>
                                        </div>
                                    </div>

                                    {leavePay > 0 && (
                                        <p className="mt-1 text-center text-[10px] text-muted-foreground">
                                            Severance: {formatCurrency(item.severance_amount)} | Leave: {formatCurrency(leavePay)}
                                        </p>
                                    )}

                                    {item.reason && (
                                        <p className="mt-2 line-clamp-2 text-[11px] text-muted-foreground">{item.reason}</p>
                                    )}

                                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-3 flex-wrap">
                                        <Chip variant="caption" color={item.severance_paid ? 'lime' : 'neutral'}>
                                            {item.severance_paid ? 'Disbursed' : 'Unpaid / Accrued'}
                                        </Chip>
                                        {item.reinstated_at && (
                                            <Chip variant="caption" color="lime">
                                                {item.reinstatement_type === 'Rescinded'
                                                    ? 'Rescinded'
                                                    : `Rehired${item.reinstatement_effective_date ? ` · ${item.reinstatement_effective_date}` : ''}`}
                                            </Chip>
                                        )}
                                    </div>

                                    <div className="mt-2 flex gap-2">
                                        {!item.severance_paid && totalSettlement > 0 && (
                                            <Button
                                                data-tour={item.id === firstDisbursableId ? 'separations-disburse-btn' : undefined}
                                                onClick={() => handleMarkPaid(item.id)}
                                                size="small"
                                                className="flex-1 text-xs"
                                            >
                                                Disburse
                                            </Button>
                                        )}
                                        {item.employee.status === 'Separated' && !item.reinstated_at && (
                                            <Button
                                                onClick={() => openReinstate(item)}
                                                size="small"
                                                variant="secondary"
                                                leadingIcon={RiUserFollowLine}
                                                className="flex-1 text-xs"
                                            >
                                                Reinstate
                                            </Button>
                                        )}
                                        <Button
                                            variant="secondary"
                                            size="small"
                                            leadingIcon={RiEyeLine}
                                            onClick={() => router.visit(route('employees.show', item.employee.id))}
                                            className="flex-1 text-xs"
                                        >
                                            Profile
                                        </Button>
                                    </div>
                                </div>
                                );
                            })
                        )}
                    </div>
                )}

                {/* Pagination */}
                {separations.last_page > 1 && (
                    <div className="flex flex-col gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            Showing{' '}
                            <span className="font-medium text-foreground">{separations.from || 0}</span> to{' '}
                            <span className="font-medium text-foreground">{separations.to || 0}</span> of{' '}
                            <span className="font-medium text-foreground">{separations.total}</span> records
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                            {separations.links.map((link, idx) => (
                                <Button
                                    key={idx}
                                    size="xs"
                                    variant={link.active ? 'primary' : 'secondary'}
                                    disabled={!link.url}
                                    onClick={() =>
                                        link.url &&
                                        router.visit(link.url, { preserveScroll: true, preserveState: true })
                                    }
                                    className="min-w-8 px-2.5 text-xs"
                                >
                                    <span dangerouslySetInnerHTML={{ __html: link.label }} />
                                </Button>
                            ))}
                        </div>
                    </div>
                )}
            </BoardCard>

            {/* Separation & Live Severance Calculator Modal */}
            <Modal
                isOpen={showModal}
                onOpenChange={setShowModal}
                size="lg"
                className="max-h-[90vh]"
            >
                <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-4">
                    <ModalHeader
                        title="Record Employee Separation"
                        description="Calculates statutory severance per Ethiopian Labour Proclamation 1156/2019."
                        icon={RiCalculatorLine}
                    />
                    <ModalBody className="space-y-4">
                        <div>
                            <Select
                                label="Exiting Employee"
                                isRequired
                                placeholder="Select employee"
                                selectedKey={data.employee_id ? String(data.employee_id) : null}
                                onSelectionChange={(key) => setData('employee_id', key ? String(key) : '')}
                                triggerClassName="h-11 rounded-xl text-xs"
                            >
                                {activeEmployees.map((emp) => (
                                    <SelectItem
                                        key={emp.id}
                                        id={String(emp.id)}
                                        textValue={`${emp.file_no} — ${emp.full_name}`}
                                    >
                                        {emp.file_no} — {emp.full_name}
                                    </SelectItem>
                                ))}
                            </Select>
                            {errors.employee_id && (
                                <p className="mt-1 text-xs text-destructive">{errors.employee_id}</p>
                            )}
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <Select
                                    label="Separation Type"
                                    isRequired
                                    selectedKey={data.separation_type}
                                    onSelectionChange={(key) =>
                                        key && setData('separation_type', String(key))
                                    }
                                    triggerClassName="h-11 rounded-xl text-xs"
                                >
                                    <SelectItem id="Termination_Without_Cause">Termination Without Cause</SelectItem>
                                    <SelectItem id="Layoff">Workforce Layoff / Reduction</SelectItem>
                                    <SelectItem id="Retirement">Statutory Retirement (Age 60)</SelectItem>
                                    <SelectItem id="Resignation">Resignation</SelectItem>
                                    <SelectItem id="Termination_With_Cause">Termination With Cause (No Severance)</SelectItem>
                                    <SelectItem id="Probation_Failed">Probation Failed (No Severance)</SelectItem>
                                    <SelectItem id="Contract_Expired">Contract Expired</SelectItem>
                                </Select>
                                {errors.separation_type && (
                                    <p className="mt-1 text-xs text-destructive">{errors.separation_type}</p>
                                )}
                            </div>

                            <div className="flex flex-col gap-1">
                                <Label isRequired>Effective Date</Label>
                                <DatePicker
                                    aria-label="Effective Date"
                                    value={data.effective_date ? parseDate(data.effective_date) : null}
                                    onChange={(val) =>
                                        setData('effective_date', val ? val.toString() : '')
                                    }
                                    className="w-full"
                                />
                                {errors.effective_date && (
                                    <p className="mt-1 text-xs text-destructive">{errors.effective_date}</p>
                                )}
                            </div>
                        </div>

                        <Textarea
                            label="Exit Reason & Reference Notes"
                            value={data.reason}
                            onChange={(val) => setData('reason', val)}
                            rows={2}
                            placeholder="Enter reference memo, board resolution or exit interview notes..."
                            isInvalid={Boolean(errors.reason)}
                            hint={errors.reason}
                        />

                        {/* Live Statutory Severance & Leave Pay Estimation Card */}
                        {previewCalc && (
                            <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2 text-xs">
                                <div className="flex justify-between items-center font-bold text-foreground border-b border-border/60 pb-1.5">
                                    <span className="flex items-center gap-1.5">
                                        <RiCalculatorLine className="w-3.5 h-3.5" />
                                        Statutory Settlement Calculation (Proc. 1156/2019)
                                    </span>
                                    <span>{previewCalc.years_service} Years Service</span>
                                </div>
                                <div className="flex justify-between text-foreground/90">
                                    <span>Monthly Basic Wage:</span>
                                    <span className="font-semibold text-foreground">{formatCurrency(previewCalc.basic_salary)}</span>
                                </div>
                                <div className="flex justify-between text-foreground/90">
                                    <span>Year 1 Entitlement (1 Month):</span>
                                    <span>{formatCurrency(previewCalc.first_year_amount)}</span>
                                </div>
                                <div className="flex justify-between text-foreground/90">
                                    <span>Subsequent Years (1/3 Month/Yr):</span>
                                    <span>{formatCurrency(previewCalc.subsequent_amount)}</span>
                                </div>
                                <div className="flex justify-between text-foreground/90">
                                    <span>Legal Maximum Cap (12 Months):</span>
                                    <span>{formatCurrency(previewCalc.statutory_cap)}</span>
                                </div>
                                <div className="flex justify-between text-foreground font-semibold pt-1 border-t border-border/40">
                                    <span>Severance Subtotal (Arts. 39–41):</span>
                                    <span>{formatCurrency(previewCalc.final_payout)}</span>
                                </div>
                                <div className="flex justify-between text-foreground/90 pt-1">
                                    <span className="flex items-center gap-1">
                                        Unused Annual Leave Payout (Art. 80(2)):
                                        <span className="text-[11px] text-muted-foreground font-mono">({previewCalc.unused_leave_days} Days)</span>
                                    </span>
                                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                        {formatCurrency(previewCalc.leave_payout_amount)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center pt-2 border-t border-border font-bold">
                                    <span className="text-foreground uppercase">Total Final Settlement:</span>
                                    <span className="text-primary text-base">
                                        {formatCurrency(previewCalc.total_settlement)}
                                    </span>
                                </div>
                            </div>
                        )}

                        <Checkbox
                            isSelected={data.severance_paid}
                            onChange={(checked) => setData('severance_paid', checked)}
                        >
                            Severance payment has already been disbursed
                        </Checkbox>
                    </ModalBody>

                    <ModalFooter className="border-t border-border/60 pt-3">
                        <Button
                            type="button"
                            variant="secondary"
                            size="small"
                            onClick={() => setShowModal(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            size="small"
                            disabled={processing}
                        >
                            {processing ? 'Processing...' : 'Confirm Separation'}
                        </Button>
                    </ModalFooter>
                </form>
            </Modal>

            {/* Severance Payout Disbursement Confirmation Dialog */}
            <AlertDialog
                isOpen={Boolean(payoutToMarkPaid)}
                onOpenChange={(open) => !open && setPayoutToMarkPaid(null)}
                title="Disburse Severance Payout?"
                description={
                    <span className="block space-y-2">
                        <span className="block">
                            Are you sure you want to mark this severance payout as disbursed?
                        </span>
                        <span className="block rounded-lg border border-border bg-muted/40 p-2.5 text-[11px] font-medium text-primary">
                            This closes out the financial severance liability and marks the payment timestamp in the audit log.
                        </span>
                    </span>
                }
                variant="default"
                icon={RiCalculatorLine}
                cancelLabel="Cancel"
                confirmLabel="Confirm Disbursement"
                onConfirm={confirmMarkPaid}
            />

            <ReinstateEmployeeDialog
                open={Boolean(reinstateTarget)}
                onOpenChange={(open) => {
                    if (!open) setReinstateTarget(null);
                }}
                employee={reinstateTarget?.employee ?? null}
                separation={reinstateTarget?.separation ?? null}
                departments={departments}
                workplaces={workplaces}
            />
        </AuthenticatedLayout>
    );
}


