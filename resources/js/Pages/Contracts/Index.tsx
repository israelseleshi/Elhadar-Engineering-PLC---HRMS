import { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePageTour } from '@/Components/TourProvider';
import { BoardCard, BoardCardContent, StatusChip } from '@/Components/board';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Textarea } from '@/Components/boardui/components/base/textarea/textarea';
import { Input } from '@/Components/boardui/components/base/input/input';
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
import {
    RiBriefcaseLine,
    RiAlertLine,
    RiCheckboxCircleLine,
    RiSearchLine,
    RiEyeLine,
    RiCalendarLine,
    RiRepeatLine,
    RiMapPinLine,
} from '@remixicon/react';

interface ContractStaff {
    id: number;
    file_no: string;
    full_name: string;
    position: string;
    work_place: string;
    contract_end_date?: string;
    status: string;
    days_until_expiration: number | null;
    is_expired: boolean;
    is_critical: boolean;
    department?: { name: string };
    current_salary?: { basic_salary: number; total_salary: number };
}

interface Props {
    contracts: {
        data: ContractStaff[];
        current_page: number;
        last_page: number;
        total: number;
        from: number;
        to: number;
        links: { url: string | null; label: string; active: boolean }[];
    };
    filters: {
        urgency?: string;
        search?: string;
        department_id?: string | string[];
        work_place?: string | string[];
        sort_by?: string;
        sort_direction?: 'asc' | 'desc';
    };
    stats: {
        total_contracts: number;
        expiring_soon: number;
        expired: number;
    };
    departments?: { id: number; name: string }[];
    workplaces?: string[];
}

export default function Index({ contracts, filters, stats, departments = [], workplaces = [] }: Props) {
    const toArray = (value?: string | string[] | null) =>
        Array.isArray(value) ? value : value ? [value] : [];

    const [search, setSearch] = useState(filters.search || '');
    const [urgency, setUrgency] = useState(filters.urgency || 'all');
    const [departmentId, setDepartmentId] = useState<string[]>(toArray(filters.department_id));
    const [workPlace, setWorkPlace] = useState<string[]>(toArray(filters.work_place));
    const [sortBy, setSortBy] = useState(filters.sort_by || '');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>(filters.sort_direction || 'asc');
    const [selectedStaff, setSelectedStaff] = useState<ContractStaff | null>(null);

    usePageTour('contracts.index', {
        filterStep: (step) =>
            step.id === 'contracts-renew' ? contracts.data.length > 0 : true,
    });

    const { data, setData, post, processing, reset, errors } = useForm({
        start_date: new Date().toISOString().split('T')[0],
        end_date: '',
        project_name: '',
        agreed_salary: '',
        terms_summary: '',
    });

    const handleFilter = (updates: Record<string, unknown>) => {
        router.get(
            route('contracts.index'),
            {
                urgency,
                search,
                department_id: departmentId,
                work_place: workPlace,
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

    const openRenewalModal = (staff: ContractStaff) => {
        setSelectedStaff(staff);
        setData({
            start_date: new Date().toISOString().split('T')[0],
            end_date: '',
            project_name: staff.work_place === 'Project' ? 'Lalibela Project' : 'Head Office Construction Management',
            agreed_salary: staff.current_salary?.basic_salary ? String(staff.current_salary.basic_salary) : '20000',
            terms_summary: 'Fixed-term project extension agreement.',
        });
    };

    const handleRenewalSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedStaff) return;

        post(route('contracts.renew', selectedStaff.id), {
            onSuccess: () => {
                setSelectedStaff(null);
                reset();
            },
        });
    };

    return (
        <AuthenticatedLayout
            title="Project Contract Renewal Pipeline"
            subtitle="Manage fixed-term construction project contracts, track 30-day expiration alerts, and execute contract renewals."
        >
            <Head title="Contracts Pipeline - Elhadar Engineering HRMS" />

            {/* Quick Metrics Bar */}
            <div data-tour="contracts-kpis" className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <BoardCard className="border-border bg-card shadow-xs">
                    <BoardCardContent className="p-4 flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                                Active Contract Staff
                            </p>
                            <p className="text-2xl font-bold text-foreground mt-0.5">
                                {stats.total_contracts}
                            </p>
                        </div>
                        <div className="w-10 h-11 rounded-xl bg-muted/40 text-primary flex items-center justify-center font-bold">
                            <RiBriefcaseLine className="w-5 h-5" />
                        </div>
                    </BoardCardContent>
                </BoardCard>

                <BoardCard className="border-border bg-card shadow-xs">
                    <BoardCardContent className="p-4 flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                                Expiring (&lt;30 Days)
                            </p>
                            <p className="text-2xl font-bold text-[#8a5a00] mt-0.5">
                                {stats.expiring_soon}
                            </p>
                        </div>
                        <div className="w-10 h-11 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center justify-center font-bold">
                            <RiAlertLine className="w-5 h-5" />
                        </div>
                    </BoardCardContent>
                </BoardCard>

                <BoardCard className="border-border bg-card shadow-xs">
                    <BoardCardContent className="p-4 flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                                Expired / Needs Renewal
                            </p>
                            <p className="text-2xl font-bold text-[#ff3b30] mt-0.5">
                                {stats.expired}
                            </p>
                        </div>
                        <div className="w-10 h-11 rounded-xl bg-destructive/10 text-destructive border border-destructive/25 flex items-center justify-center font-bold">
                            <RiRepeatLine className="w-5 h-5" />
                        </div>
                    </BoardCardContent>
                </BoardCard>
            </div>

            {/* Filter and Search Bar */}
            <BoardCard data-tour="contracts-filters" className="border-border bg-card shadow-xs mb-6">
                <BoardCardContent className="p-4">
                    <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                        <Input
                            placeholder="Search by name, file no..."
                            value={search}
                            onChange={(value) => setSearch(value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handleFilter({ search });
                            }}
                            leadingIcon={RiSearchLine}
                            aria-label="Search contracts"
                            className="w-full sm:w-80"
                            fieldClassName="h-11"
                        />

                        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                            <div className="inline-flex rounded-xl border border-border p-1 bg-muted/40">
                                <button
                                    onClick={() => {
                                        setUrgency('all');
                                        handleFilter({ urgency: 'all' });
                                    }}
                                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                                        urgency === 'all'
                                            ? 'bg-card text-foreground shadow-xs border border-border'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    All Contracts
                                </button>
                                <button
                                    onClick={() => {
                                        setUrgency('expiring_30');
                                        handleFilter({ urgency: 'expiring_30' });
                                    }}
                                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                                        urgency === 'expiring_30'
                                            ? 'bg-card text-foreground shadow-xs border border-border'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    &lt; 30 Days
                                </button>
                                <button
                                    onClick={() => {
                                        setUrgency('expiring_15');
                                        handleFilter({ urgency: 'expiring_15' });
                                    }}
                                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                                        urgency === 'expiring_15'
                                            ? 'bg-card text-foreground shadow-xs border border-border'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    &lt; 15 Days
                                </button>
                                <button
                                    onClick={() => {
                                        setUrgency('expired');
                                        handleFilter({ urgency: 'expired' });
                                    }}
                                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                                        urgency === 'expired'
                                            ? 'bg-card text-foreground shadow-xs border border-border'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    Expired
                                </button>
                            </div>
                        </div>
                    </div>
                </BoardCardContent>
            </BoardCard>

            {/* Contracts Table */}
            <BoardCard data-tour="contracts-table" className="border-border bg-card shadow-xs overflow-hidden shadow-sm">
                <Table aria-label="Contract staff contracts">
                    <TableHeader>
                        <TableRow>
                            <TableColumn id="file_no" isRowHeader className="w-24">
                                <ExcelColumnFilter
                                    title="File no"
                                    enableSort
                                    sortKey="file_no"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableColumn>
                            <TableColumn id="full_name">
                                <ExcelColumnFilter
                                    title="Staff name"
                                    enableSort
                                    sortKey="full_name"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableColumn>
                            <TableColumn id="department">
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
                            <TableColumn id="work_place">
                                <ExcelColumnFilter
                                    title="Work place"
                                    columnKey="work_place"
                                    options={[
                                        { label: 'Head Office', value: 'Head Office' },
                                        { label: 'All Project Sites', value: 'Project' },
                                        ...workplaces
                                            .filter((w) => w !== 'H.O' && w !== 'Head Office')
                                            .map((w) => ({ label: w, value: w })),
                                    ]}
                                    selectedValues={workPlace}
                                    onApply={(vals) => { setWorkPlace(vals); handleFilter({ work_place: vals }); }}
                                    onReset={() => { setWorkPlace([]); handleFilter({ work_place: [] }); }}
                                    enableSort
                                    sortKey="work_place"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableColumn>
                            <TableColumn id="contract_end_date">
                                <ExcelColumnFilter
                                    title="Expiration date"
                                    enableSort
                                    sortKey="contract_end_date"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableColumn>
                            <TableColumn id="days_left" className="text-center">Days left</TableColumn>
                            <TableColumn id="status">Status</TableColumn>
                            <TableColumn id="actions" className="text-right"><span className="sr-only">Actions</span></TableColumn>
                        </TableRow>
                    </TableHeader>
                    <TableBody
                        renderEmptyState={() => (
                            <div className="text-center py-12 text-muted-foreground">
                                No contract staff found matching your filter criteria.
                            </div>
                        )}
                    >
                        {contracts.data.map((emp, idx) => (
                            <TableRow key={emp.id} id={emp.id}>
                                <TableCell className="font-bold text-primary text-xs">
                                    {emp.file_no}
                                </TableCell>
                                <TableCell>
                                    <div className="font-bold text-foreground text-sm">{emp.full_name}</div>
                                    <div className="text-xs text-muted-foreground">{emp.position}</div>
                                </TableCell>
                                <TableCell className="text-xs text-foreground/90">
                                    {emp.department?.name || 'General Operations'}
                                </TableCell>
                                <TableCell>
                                    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${
                                        emp.work_place === 'Project' ? 'text-primary' : 'text-foreground/90'
                                    }`}>
                                        <RiMapPinLine className="w-3 h-3" />
                                        {emp.work_place}
                                    </span>
                                </TableCell>
                                <TableCell className="text-xs font-bold text-foreground">
                                    {emp.contract_end_date || 'Project completion'}
                                </TableCell>
                                <TableCell className="text-center">
                                    {emp.days_until_expiration !== null ? (
                                        <span className={`inline-flex items-center px-2 py-0.5 rounded-xl text-xs font-bold ${
                                            emp.is_expired ? 'bg-destructive/10 text-destructive border border-destructive/25' :
                                            emp.is_critical ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20' :
                                            'bg-muted/40 text-primary'
                                        }`}>
                                            {emp.is_expired ? 'Expired' : `${emp.days_until_expiration} Days`}
                                        </span>
                                    ) : (
                                        <span className="text-xs text-muted-foreground">Continuous</span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <StatusChip
                                        color={
                                            emp.is_expired ? 'rose' :
                                            emp.is_critical ? 'lime' : 'gray'
                                        }
                                        variant="caption"
                                        showDot={false}
                                        label={emp.is_expired ? 'Expired' : emp.is_critical ? 'Urgent Renewal' : 'Active Contract'}
                                    />
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex flex-wrap items-center justify-end gap-2">
                                        <Button
                                            data-tour={idx === 0 ? 'contracts-renew-btn' : undefined}
                                            onClick={() => openRenewalModal(emp)}
                                            size="small"
                                            leadingIcon={RiRepeatLine}
                                            className="h-9 px-3 rounded-full shadow-xs font-medium text-xs"
                                        >
                                            Renew
                                        </Button>
                                        <Link href={route('employees.show', emp.id)}>
                                            <Button 
                                                variant="secondary" 
                                                size="small"
                                                leadingIcon={RiEyeLine}
                                                className="h-9 px-3 rounded-full font-medium text-xs text-primary"
                                            >
                                                Profile
                                            </Button>
                                        </Link>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>

                {/* Pagination */}
                {contracts.last_page > 1 && (
                    <div className="p-4 border-t border-border/60 bg-muted/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-muted-foreground">
                        <div>
                            Showing <strong>{contracts.from || 0}</strong> to <strong>{contracts.to || 0}</strong> of <strong>{contracts.total}</strong> contracts
                        </div>
                        <div className="flex gap-1">
                            {contracts.links.map((link, idx) => (
                                <Link
                                    key={idx}
                                    href={link.url || '#'}
                                    preserveState
                                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                                        link.active
                                            ? 'bg-primary text-primary-foreground border-primary font-bold shadow-xs'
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

            {/* Contract Renewal Modal */}
            <Modal
                isOpen={Boolean(selectedStaff)}
                onOpenChange={(open) => {
                    if (!open) setSelectedStaff(null);
                }}
                size="md"
                aria-label="Renew Project Contract"
            >
                <form onSubmit={handleRenewalSubmit} className="flex min-h-0 flex-1 flex-col">
                    <ModalHeader
                        title={
                            <span className="flex items-center gap-2">
                                <RiRepeatLine className="w-4 h-4 text-primary" />
                                Renew Project Contract
                            </span>
                        }
                        description={
                            <span className="text-xs text-primary font-semibold">
                                {selectedStaff?.full_name} ({selectedStaff?.file_no})
                            </span>
                        }
                    />

                    <ModalBody className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            <Input
                                label="Commence Date"
                                type="date"
                                isRequired
                                value={data.start_date}
                                onChange={(value) => setData('start_date', value)}
                                fieldClassName="h-11"
                            />
                            <Input
                                label="New End Date"
                                type="date"
                                isRequired
                                value={data.end_date}
                                onChange={(value) => setData('end_date', value)}
                                fieldClassName="h-11"
                                isInvalid={Boolean(errors.end_date)}
                                errorMessage={errors.end_date}
                            />
                        </div>

                        <Input
                            label="Project Assignment Name"
                            isRequired
                            value={data.project_name}
                            onChange={(value) => setData('project_name', value)}
                            placeholder="e.g. Lalibela Water Works Project"
                            fieldClassName="h-11"
                        />

                        <Input
                            label="Agreed Monthly Basic Wage (ETB)"
                            type="number"
                            isRequired
                            value={data.agreed_salary}
                            onChange={(value) => setData('agreed_salary', value)}
                            placeholder="20000.00"
                            fieldClassName="h-11"
                        />

                        <Textarea
                            label="Summary Terms & Conditions"
                            value={data.terms_summary}
                            onChange={(value) => setData('terms_summary', value)}
                            rows={2}
                            placeholder="Special project site obligations, perdiem, or responsibilities..."
                        />
                    </ModalBody>

                    <ModalFooter className="justify-end gap-2 border-t border-border/60 pt-2">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={() => setSelectedStaff(null)}
                            className="text-xs rounded-full"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="text-xs font-medium rounded-full"
                        >
                            {processing ? 'Saving...' : 'Confirm Renewal'}
                        </Button>
                    </ModalFooter>
                </form>
            </Modal>
        </AuthenticatedLayout>
    );
}
