import { useState, useEffect } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePageTour } from '@/Components/TourProvider';
import { Card, CardContent } from '@/Components/ui/card';
import { cn } from '@/lib/utils';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Textarea } from '@/Components/ui/textarea';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/Components/ui/dialog';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/Components/ui/alert-dialog';
import ViewToggle, { useViewMode } from '@/Components/ViewToggle';
import ExcelColumnFilter from '@/Components/ExcelColumnFilter';
import { 
    Table, 
    TableBody, 
    TableCell, 
    TableHead, 
    TableHeader, 
    TableRow 
} from '@/Components/ui/table';
import {
    Search,
    Eye,
    Calculator,
    UserCheck,
    MoreHorizontal,
} from 'lucide-react';
import axios from 'axios';
import ReinstateEmployeeDialog, {
    type DepartmentOption,
    type ReinstateSeparationSummary,
    type ReinstateTargetEmployee,
    type WorkplaceOption,
} from '@/Components/ReinstateEmployeeDialog';

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/Components/ui/dropdown-menu';
import { Checkbox } from '@/Components/ui/checkbox';
import { Input } from '@/Components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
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

    const getSeparationBadgeClass = (typeStr: string) => {
        switch (typeStr) {
            case 'Resignation':
                return 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300';
            case 'Termination_Without_Cause':
                return 'border-destructive/25 bg-destructive/10 text-destructive';
            case 'Termination_With_Cause':
                return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300';
            case 'Layoff':
                return 'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300';
            case 'Retirement':
                return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
            case 'Probation_Failed':
                return 'border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300';
            case 'Contract_Expired':
                return 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300';
            default:
                return 'border-border bg-muted/80 text-foreground';
        }
    };

    return (
        <AuthenticatedLayout
            title="Separations & Severance Ledger"
            subtitle="Manage personnel exits and automated statutory severance calculations per Ethiopian Labour Proclamation 1156/2019 (Arts. 39â€“41)."
        >
            <Head title="Separations & Severance - Elhadar Engineering HRMS" />

            {/* Filter and Action Bar */}
            <Card data-tour="separations-filters" className="border-border bg-card shadow-xs mb-6">
                <CardContent className="p-4">
                    <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto flex-1">
                            <div className="relative w-full sm:w-80">
                                <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                                <Input
                                    placeholder="Search by name, file no..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleFilter({ search });
                                    }}
                                    className="pl-9 bg-background border-input text-foreground text-xs h-11"
                                />
                            </div>

                            <Select value={separationType.length === 1 ? separationType[0] : '__all__'} onValueChange={(v) => { const next = v === '__all__' ? [] : [v]; setSeparationType(next); handleFilter({ separation_type: next }); }}><SelectTrigger className="h-11 rounded-xl border-input bg-background text-foreground text-xs text-foreground/90"><SelectValue placeholder="All Separation Types" /></SelectTrigger><SelectContent><SelectItem value="__all__">All Separation Types</SelectItem>
                                <SelectItem value="Resignation">Resignation</SelectItem>
                                <SelectItem value="Termination_Without_Cause">Termination Without Cause</SelectItem>
                                <SelectItem value="Termination_With_Cause">Termination With Cause</SelectItem>
                                <SelectItem value="Layoff">Workforce Layoff</SelectItem>
                                <SelectItem value="Retirement">Statutory Retirement</SelectItem>
                                <SelectItem value="Probation_Failed">Probation Failed</SelectItem>
                                <SelectItem value="Contract_Expired">Contract Expired</SelectItem>
                            </SelectContent></Select>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <ViewToggle value={viewMode} onChange={setViewMode} />
                            <Button
                                data-tour="separations-calculator-btn"
                                onClick={() => setShowModal(true)}
                                className="shrink-0"
                            >
                                <Calculator className="w-4 h-4" />
                                Record Exit &amp; Estimate Severance
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Separations Table */}
            <Card data-tour="separations-ledger" className="overflow-hidden border-border bg-card shadow-xs">
                {viewMode === 'table' ? (
                <Table className="[&_td]:px-3 [&_th]:px-3">
                    <TableHeader>
                        <TableRow className="bg-muted/40 hover:bg-muted/40">
                            <TableHead className="whitespace-nowrap">
                                <ExcelColumnFilter
                                    title="File no"
                                    enableSort
                                    sortKey="file_no"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableHead>
                            <TableHead className="min-w-[170px]">
                                <ExcelColumnFilter
                                    title="Staff name"
                                    enableSort
                                    sortKey="full_name"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableHead>
                            <TableHead className="min-w-[120px]">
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
                            </TableHead>
                            <TableHead className="min-w-[120px] whitespace-nowrap">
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
                            </TableHead>
                            <TableHead className="whitespace-nowrap">
                                <ExcelColumnFilter
                                    title="Effective date"
                                    enableSort
                                    sortKey="effective_date"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableHead>
                            <TableHead className="text-center whitespace-nowrap">Service</TableHead>
                            <TableHead className="text-right whitespace-nowrap">Severance pay</TableHead>
                            <TableHead className="text-right whitespace-nowrap">Leave payout</TableHead>
                            <TableHead className="text-right whitespace-nowrap">Total settlement</TableHead>
                            <TableHead>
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
                            </TableHead>
                            <TableHead className="w-24 text-right"><span className="sr-only">Actions</span></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {separations.data.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={11} className="py-16 text-center">
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                                            <Search className="h-5 w-5" />
                                        </div>
                                        <p className="text-sm font-medium text-foreground">No separation records found</p>
                                        <p className="text-xs text-muted-foreground">Try a different name, file number or separation type.</p>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : (
                            separations.data.map((item) => {
                                const leavePay = Number(item.leave_payout_amount || 0);
                                const totalSettlement = Number(item.severance_amount || 0) + leavePay;

                                return (
                                <TableRow key={item.id} className="align-middle">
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
                                        <Badge
                                            variant="outline"
                                            className={cn('whitespace-nowrap', getSeparationBadgeClass(item.separation_type))}
                                        >
                                            {formatType(item.separation_type)}
                                        </Badge>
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
                                            <Badge variant={item.severance_paid ? 'lime' : 'outline'}>
                                                {item.severance_paid ? 'Disbursed' : 'Unpaid'}
                                            </Badge>
                                            {item.reinstated_at && (
                                                <Badge variant="mint">
                                                    {item.reinstatement_type === 'Rescinded' ? 'Rescinded' : 'Rehired'}
                                                </Badge>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-1.5">
                                            {!item.severance_paid && totalSettlement > 0 && (
                                                <Button
                                                    data-tour={item.id === firstDisbursableId ? 'separations-disburse-btn' : undefined}
                                                    onClick={() => handleMarkPaid(item.id)}
                                                    size="sm"
                                                    className="h-8 px-3 text-xs"
                                                >
                                                    Disburse
                                                </Button>
                                            )}
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 rounded-lg"
                                                        aria-label={`Actions for ${item.employee.full_name}`}
                                                    >
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="w-48">
                                                    {item.employee.status === 'Separated' && !item.reinstated_at && (
                                                        <DropdownMenuItem onClick={() => openReinstate(item)}>
                                                            <UserCheck className="mr-2 h-4 w-4" />
                                                            Reinstate
                                                        </DropdownMenuItem>
                                                    )}
                                                    <DropdownMenuItem asChild>
                                                        <Link href={route('employees.show', item.employee.id)}>
                                                            <Eye className="mr-2 h-4 w-4" />
                                                            View profile
                                                        </Link>
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </TableCell>
                                </TableRow>
                                );
                            })
                        )}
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
                                    className="rounded-xl border border-border/60 bg-muted/40 p-4 transition-colors hover:border-border hover:bg-white"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-bold text-foreground">{item.employee.full_name}</p>
                                            <p className="text-[11px] font-semibold text-primary">
                                                {item.employee.file_no} · {item.employee.department?.name || 'Operations'}
                                            </p>
                                        </div>
                                        <Badge
                                            variant="outline"
                                            className={cn('shrink-0', getSeparationBadgeClass(item.separation_type))}
                                        >
                                            {formatType(item.separation_type)}
                                        </Badge>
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
                                        <Badge variant={item.severance_paid ? 'secondary' : 'outline'}>
                                            {item.severance_paid ? 'Disbursed' : 'Unpaid / Accrued'}
                                        </Badge>
                                        {item.reinstated_at && (
                                            <Badge
                                                variant="outline"
                                                className="text-[10px] border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                            >
                                                {item.reinstatement_type === 'Rescinded'
                                                    ? 'Rescinded'
                                                    : `Rehired${item.reinstatement_effective_date ? ` · ${item.reinstatement_effective_date}` : ''}`}
                                            </Badge>
                                        )}
                                    </div>

                                    <div className="mt-2 flex gap-2">
                                        {!item.severance_paid && totalSettlement > 0 && (
                                            <Button
                                                data-tour={item.id === firstDisbursableId ? 'separations-disburse-btn' : undefined}
                                                onClick={() => handleMarkPaid(item.id)}
                                                size="sm"
                                                className="flex-1 h-9 text-xs"
                                            >
                                                Disburse
                                            </Button>
                                        )}
                                        {item.employee.status === 'Separated' && !item.reinstated_at && (
                                            <Button
                                                onClick={() =>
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
                                                    })
                                                }
                                                size="sm"
                                                variant="outline"
                                                className="flex-1 h-9 text-xs"
                                            >
                                                <UserCheck className="w-3.5 h-3.5 mr-1" />
                                                Reinstate
                                            </Button>
                                        )}
                                        <Link href={route('employees.show', item.employee.id)} className="flex-1">
                                            <Button 
                                                variant="outline" 
                                                size="sm"
                                                className="w-full h-9 text-xs"
                                            >
                                                <Eye className="w-3.5 h-3.5 mr-1" />
                                                Profile
                                            </Button>
                                        </Link>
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
                            {separations.links.map((link, idx) =>
                                link.url ? (
                                    <Button
                                        key={idx}
                                        asChild
                                        size="sm"
                                        variant={link.active ? 'default' : 'outline'}
                                        className="h-8 min-w-8 px-2.5 text-xs"
                                    >
                                        <Link href={link.url} preserveScroll preserveState>
                                            <span dangerouslySetInnerHTML={{ __html: link.label }} />
                                        </Link>
                                    </Button>
                                ) : (
                                    <Button
                                        key={idx}
                                        size="sm"
                                        variant="outline"
                                        disabled
                                        className="h-8 min-w-8 px-2.5 text-xs text-muted-foreground"
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                )
                            )}
                        </div>
                    </div>
                )}
            </Card>

            {/* Separation & Live Severance Calculator Modal (Shadcn Dialog) */}
            <Dialog open={showModal} onOpenChange={setShowModal}>
                <DialogContent className="max-w-xl bg-card border-border text-card-foreground p-6 max-h-[90vh] overflow-y-auto rounded-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                            <Calculator className="w-4 h-4 text-primary" />
                            Record Employee Separation
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground">
                            Calculates statutory severance per Ethiopian Labour Proclamation 1156/2019.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                        <div>
                            <label className="block text-xs font-bold text-foreground mb-1">
                                Exiting Employee <span className="text-[#ff3b30]">*</span>
                            </label>
                            <Select value={String(data.employee_id)} onValueChange={(v) => setData('employee_id', v)}><SelectTrigger className="w-full h-11 rounded-xl border-input bg-background text-foreground text-xs text-foreground/90"><SelectValue placeholder="Select employee" /></SelectTrigger><SelectContent>{activeEmployees.map((emp) => (<SelectItem key={emp.id} value={String(emp.id)}>{emp.file_no} â€” {emp.full_name}</SelectItem>))}</SelectContent></Select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-bold text-foreground mb-1">
                                    Separation Type <span className="text-[#ff3b30]">*</span>
                                </label>
                                <Select value={data.separation_type} onValueChange={(v) => setData('separation_type', v)}><SelectTrigger className="w-full h-11 rounded-xl border-input bg-background text-foreground text-xs text-foreground/90"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Termination_Without_Cause">Termination Without Cause</SelectItem>
                                    <SelectItem value="Layoff">Workforce Layoff / Reduction</SelectItem>
                                    <SelectItem value="Retirement">Statutory Retirement (Age 60)</SelectItem>
                                    <SelectItem value="Resignation">Resignation</SelectItem>
                                    <SelectItem value="Termination_With_Cause">Termination With Cause (No Severance)</SelectItem>
                                    <SelectItem value="Probation_Failed">Probation Failed (No Severance)</SelectItem>
                                    <SelectItem value="Contract_Expired">Contract Expired</SelectItem>
                                </SelectContent></Select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-foreground mb-1">
                                    Effective Date <span className="text-[#ff3b30]">*</span>
                                </label>
                                <Input
                                    type="date"
                                    required
                                    value={data.effective_date}
                                    onChange={(e) => setData('effective_date', e.target.value)}
                                    className="bg-background border-input text-foreground text-xs h-11"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-foreground mb-1">
                                Exit Reason &amp; Reference Notes
                            </label>
                            <Textarea
                                value={data.reason}
                                onChange={(e) => setData('reason', e.target.value)}
                                rows={2}
                                placeholder="Enter reference memo, board resolution or exit interview notes..."
                                className="w-full rounded-xl border border-input bg-background text-foreground p-2.5 text-xs text-foreground/90 focus-visible:ring-[#0066cc]"
                            />
                        </div>

                        {/* Live Statutory Severance & Leave Pay Estimation Card */}
                        {previewCalc && (
                            <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2 text-xs">
                                <div className="flex justify-between items-center font-bold text-foreground border-b border-border/60 pb-1.5">
                                    <span className="flex items-center gap-1.5">
                                        <Calculator className="w-3.5 h-3.5" />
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

                        <div className="flex flex-wrap items-center gap-2">
                            <Checkbox
                                id="severance_paid"
                                checked={data.severance_paid}
                                onCheckedChange={(checked) => setData('severance_paid', checked === true)}
                                className="rounded-xl border-border data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                            />
                            <label htmlFor="severance_paid" className="text-xs text-foreground font-medium">
                                Severance payment has already been disbursed
                            </label>
                        </div>

                        <DialogFooter className="flex justify-end gap-2 pt-2 border-t border-border/60">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setShowModal(false)}
                                className="text-xs border-border rounded-full"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={processing}
                                className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs text-xs font-medium rounded-full"
                            >
                                {processing ? 'Processing...' : 'Confirm Separation'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Severance Payout Disbursement Confirmation Dialog */}
            <AlertDialog open={Boolean(payoutToMarkPaid)} onOpenChange={(open) => !open && setPayoutToMarkPaid(null)}>
                <AlertDialogContent className="border-border bg-card shadow-xs">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                            <Calculator className="w-5 h-5 text-primary" />
                            Disburse Severance Payout?
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-xs text-muted-foreground space-y-2">
                            <p>
                                Are you sure you want to mark this severance payout as disbursed?
                            </p>
                            <p className="bg-muted/40 border border-border p-2.5 rounded-sm text-primary font-medium text-[11px]">
                                This closes out the financial severance liability and marks the payment timestamp in the audit log.
                            </p>
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="gap-2 sm:gap-0">
                        <AlertDialogCancel className="text-xs h-9 border-border bg-card hover:bg-muted rounded-full">
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={confirmMarkPaid}
                            className="text-xs h-9 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs font-medium rounded-full"
                        >
                            Confirm Disbursement
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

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


