import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { BoardCard, BoardCardContent, StatusChip } from '@/Components/board';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Input } from '@/Components/boardui/components/base/input/input';
import EmployeeAvatar from '@/Components/EmployeeAvatar';
import ViewToggle, { useViewMode } from '@/Components/ViewToggle';
import ExcelColumnFilter from '@/Components/ExcelColumnFilter';
import { formatDate } from '@/lib/utils';
import { Select, SelectItem } from '@/Components/boardui/components/base/select/select';
import {
    Table,
    TableBody,
    TableCell,
    TableColumn,
    TableHeader,
    TableRow
} from '@/Components/boardui/components/base/table/table';
import {
    RiGroupLine,
    RiMapPinLine,
    RiEyeLine,
    RiSearchLine,
    RiCheckboxCircleLine,
    RiBriefcaseLine,
    RiCalendarLine,
    RiCloseLine,
} from '@remixicon/react';

interface NewHireItem {
    id: number;
    file_no: string;
    full_name: string;
    gender: 'Male' | 'Female';
    position: string;
    work_place: string;
    status: 'Permanent' | 'Contract' | 'Probation';
    employment_date_ec: string;
    employment_date: string;
    days_since_joining: number;
    profile_photo_url?: string | null;
    department?: {
        id: number;
        name: string;
    };
    current_salary?: {
        basic_salary: number;
        total_salary: number;
    };
}

interface Props {
    newHires: {
        data: NewHireItem[];
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        from: number;
        to: number;
        links: { url: string | null; label: string; active: boolean }[];
    };
    filters: {
        search?: string;
        department_id?: string | string[];
        position?: string | string[];
        work_place?: string | string[];
        status?: string | string[];
        sort_by?: string;
        sort_direction?: 'asc' | 'desc';
    };
    stats: {
        total_new_hires: number;
        probation_count: number;
        permanent_count: number;
        contract_count: number;
        separated_count?: number;
        head_office_count: number;
        project_count: number;
        joined_this_month: number;
        departments_represented: number;
    };
    departments: { id: number; name: string }[];
    workplaces?: string[];
    positions?: string[];
    cutoff: string;
}

export default function Index({ newHires, filters, stats, departments, workplaces = [], positions = [], cutoff }: Props) {
    const toArray = (value?: string | string[] | null) =>
        Array.isArray(value) ? value : value ? [value] : [];

    const [search, setSearch] = useState(filters.search || '');
    const [departmentId, setDepartmentId] = useState<string[]>(toArray(filters.department_id));
    const [position, setPosition] = useState<string[]>(toArray(filters.position));
    const [workPlace, setWorkPlace] = useState<string[]>(toArray(filters.work_place));
    const [status, setStatus] = useState<string[]>(toArray(filters.status));
    const [sortBy, setSortBy] = useState(filters.sort_by || '');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>(filters.sort_direction || 'asc');
    const [viewMode, setViewMode] = useViewMode('new-employees');

    const handleFilter = (updates: Record<string, unknown>) => {
        router.get(
            route('new-employees.index'),
            {
                search,
                department_id: departmentId,
                position,
                work_place: workPlace,
                status,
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

    const clearFilters = () => {
        setSearch('');
        setDepartmentId([]);
        setPosition([]);
        setWorkPlace([]);
        setStatus([]);
        router.get(route('new-employees.index'), {}, { preserveState: false, replace: true });
    };

    const hasActiveFilters = Boolean(search) || departmentId.length > 0 || position.length > 0 || workPlace.length > 0 || status.length > 0;

    const formatCurrency = (amount?: number) => {
        if (!amount || amount <= 0) return 'â€”';
        return new Intl.NumberFormat('en-ET', {
            style: 'currency',
            currency: 'ETB',
            maximumFractionDigits: 0,
        }).format(amount);
    };

    const formatTenure = (days: number) => {
        if (days < 1) return 'Today';
        if (days < 30) return `${days} day${days === 1 ? '' : 's'}`;
        const months = Math.floor(days / 30);
        const remainder = days % 30;
        return remainder > 0 ? `${months}m ${remainder}d` : `${months} month${months === 1 ? '' : 's'}`;
    };

    const getStatusBadge = (empStatus: string) => {
        switch (empStatus) {
            case 'Permanent':
                return (
                    <StatusChip
                        status="Permanent"
                        color="lime"
                        variant="subtle"
                        showDot={false}
                        label={<span className="inline-flex items-center gap-1"><RiCheckboxCircleLine className="w-3 h-3" /> Permanent</span>}
                    />
                );
            case 'Contract':
                return <StatusChip status="Contract" color="gray" variant="subtle" showDot={false} />;
            case 'Probation':
                return <StatusChip status="Probation" color="yellow" variant="subtle" showDot={false} label="Under Probation" />;
            case 'Separated':
                return <StatusChip status="Separated" color="rose" variant="subtle" showDot={false} />;
            default:
                return <StatusChip status={empStatus} color="neutral" variant="subtle" showDot={false} />;
        }
    };

    return (
        <AuthenticatedLayout
            title="New Employees"
            subtitle={`Onboarding roster of personnel hired on or after ${formatDate(cutoff)}.${stats.joined_this_month > 0 ? ` ${stats.joined_this_month} joined this month.` : ''}`}
        >
            <Head title="New Employees - Elhadar Engineering HRMS" />

            {/* Quick Actions & Header Info */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
                        Cutoff: Hamle 1, 2018 E.C.
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {hasActiveFilters && (
                        <Button
                            type="button"
                            onClick={clearFilters}
                            variant="secondary"
                            size="small"
                            leadingIcon={RiCloseLine}
                            className="gap-1.5 rounded-md text-xs font-medium"
                        >
                            Clear Filters
                        </Button>
                    )}
                    <Link href={route('employees.index')}>
                        <Button
                            size="small"
                            variant="secondary"
                            leadingIcon={RiGroupLine}
                            className="gap-1.5 rounded-md text-xs font-medium"
                        >
                            Full Staff Directory
                        </Button>
                    </Link>
                </div>
            </div>

            {/* Lifecycle Filter Tabs */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
                {[
                    { label: 'All New Hires', val: '', count: stats.total_new_hires },
                    { label: 'Probation', val: 'Probation', count: stats.probation_count },
                    { label: 'Permanent', val: 'Permanent', count: stats.permanent_count },
                    { label: 'Contracts', val: 'Contract', count: stats.contract_count },
                ].map((tab) => {
                                                const isActive = (status.length === 1 ? status[0] : '') === tab.val;
                    return (
                        <button
                            key={tab.label}
                            type="button"
                            onClick={() => {
                                setStatus(tab.val ? [tab.val] : []);
                                handleFilter({ status: tab.val ? [tab.val] : [] });
                            }}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 transition-all border ${
                                isActive
                                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                                    : 'bg-card text-foreground border-border hover:bg-muted'
                            }`}
                        >
                            <span>{tab.label}</span>
                            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                                isActive ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-muted text-muted-foreground'
                            }`}>
                                {tab.count}
                            </span>
                        </button>
                    );
                })}

                <div className="ml-auto">
                    <ViewToggle value={viewMode} onChange={setViewMode} />
                </div>
            </div>

            {/* Filter and Search Bar */}
            <BoardCard className="border-border bg-card shadow-xs mb-6">
                <BoardCardContent className="p-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
                        <Input
                            placeholder="Search name, file no, phone, position..."
                            value={search}
                            onChange={(value) => setSearch(value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handleFilter({ search });
                            }}
                            leadingIcon={RiSearchLine}
                            className="md:col-span-1"
                            fieldClassName="h-10 bg-background border-input text-foreground"
                        />

                        <Select
                            aria-label="Filter by department"
                            selectedKey={departmentId.length === 1 ? departmentId[0] : '__all__'}
                            onSelectionChange={(key) => {
                                const v = key == null ? '__all__' : String(key);
                                const next = v === '__all__' ? [] : [v];
                                setDepartmentId(next);
                                handleFilter({ department_id: next });
                            }}
                            placeholder={`All Departments (${departments.length})`}
                            className="w-full"
                            size="sm"
                            triggerClassName="h-10 rounded-xl bg-background"
                        >
                            <SelectItem id="__all__">All Departments ({departments.length})</SelectItem>
                            {departments.map((d) => (
                                <SelectItem key={d.id} id={String(d.id)}>{d.name}</SelectItem>
                            ))}
                        </Select>

                        <Select
                            aria-label="Filter by workplace"
                            selectedKey={workPlace.length === 1 ? workPlace[0] : '__all__'}
                            onSelectionChange={(key) => {
                                const v = key == null ? '__all__' : String(key);
                                const next = v === '__all__' ? [] : [v];
                                setWorkPlace(next);
                                handleFilter({ work_place: next });
                            }}
                            placeholder="All Workplaces"
                            className="w-full"
                            size="sm"
                            triggerClassName="h-10 rounded-xl bg-background"
                        >
                            <SelectItem id="__all__">All Workplaces ({workplaces.length > 0 ? workplaces.length : 'All'})</SelectItem>
                            <SelectItem id="H.O">Head Office (H.O)</SelectItem>
                            <SelectItem id="Project">All Project Sites</SelectItem>
                            {Array.from(new Set(workplaces))
                                .filter((w) => w && w !== 'H.O' && w !== 'Head Office' && w !== 'Project')
                                .map((w) => (
                                    <SelectItem key={w} id={w}>{w}</SelectItem>
                                ))}
                        </Select>

                        <div className="flex flex-wrap gap-2">
                            <Select
                                aria-label="Filter by status"
                                selectedKey={status.length === 1 ? status[0] : '__all__'}
                                onSelectionChange={(key) => {
                                    const v = key == null ? '__all__' : String(key);
                                    const next = v === '__all__' ? [] : [v];
                                    setStatus(next);
                                    handleFilter({ status: next });
                                }}
                                placeholder="All Statuses"
                                className="w-full"
                                size="sm"
                                triggerClassName="h-10 rounded-xl bg-background"
                            >
                                <SelectItem id="__all__">All Statuses</SelectItem>
                                <SelectItem id="Permanent">Permanent</SelectItem>
                                <SelectItem id="Contract">Contract</SelectItem>
                                <SelectItem id="Probation">Probation</SelectItem>
                            </Select>

                            <Button
                                onClick={() => handleFilter({ search })}
                                variant="primary"
                                size="small"
                                className="h-10 px-4 text-xs font-bold uppercase rounded-xl"
                            >
                                Filter
                            </Button>
                        </div>
                    </div>
                </BoardCardContent>
            </BoardCard>

            {/* New Hires Table */}
            <BoardCard className="border-border bg-card shadow-xs overflow-hidden shadow-sm">
                {viewMode === 'table' ? (
                <Table aria-label="New employees">
                    <TableHeader>
                            <TableColumn isRowHeader={false} className="w-14 text-center">Photo</TableColumn>
                            <TableColumn isRowHeader={false} className="w-24">
                                <ExcelColumnFilter
                                    title="File no"
                                    enableSort
                                    sortKey="file_no"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableColumn>
                            <TableColumn isRowHeader>
                                <ExcelColumnFilter
                                    title="Staff name"
                                    enableSort
                                    sortKey="full_name"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableColumn>
                            <TableColumn>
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
                            <TableColumn>
                                <ExcelColumnFilter
                                    title="Position"
                                    columnKey="position"
                                    options={positions.map((p) => ({ label: p, value: p }))}
                                    selectedValues={position}
                                    onApply={(vals) => { setPosition(vals); handleFilter({ position: vals }); }}
                                    onReset={() => { setPosition([]); handleFilter({ position: [] }); }}
                                    enableSort
                                    sortKey="position"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableColumn>
                            <TableColumn>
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
                            <TableColumn>
                                <ExcelColumnFilter
                                    title="Joined (G.C)"
                                    enableSort
                                    sortKey="employment_date"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableColumn>
                            <TableColumn>
                                <ExcelColumnFilter
                                    title="Joined (E.C)"
                                    enableSort
                                    sortKey="employment_date_ec"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableColumn>
                            <TableColumn className="text-center">Tenure</TableColumn>
                            <TableColumn className="text-right">Total salary</TableColumn>
                            <TableColumn>
                                <ExcelColumnFilter
                                    title="Status"
                                    columnKey="status"
                                    options={[
                                        { label: 'Permanent', value: 'Permanent' },
                                        { label: 'Contract', value: 'Contract' },
                                        { label: 'Probation', value: 'Probation' },
                                    ]}
                                    selectedValues={status}
                                    onApply={(vals) => { setStatus(vals); handleFilter({ status: vals }); }}
                                    onReset={() => { setStatus([]); handleFilter({ status: [] }); }}
                                    enableSort
                                    sortKey="status"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableColumn>
                            <TableColumn isRowHeader={false} className="text-right"><span className="sr-only">Actions</span></TableColumn>
                    </TableHeader>
                    <TableBody
                        renderEmptyState={() => (
                            <div className="py-12 text-center text-muted-foreground">
                                No new employees found on or after {formatDate(cutoff)} matching your filter criteria.
                            </div>
                        )}
                    >
                        {newHires.data.map((emp) => (
                            <TableRow key={emp.id} id={String(emp.id)} className="hover:bg-muted/40/50">
                                <TableCell className="w-14 text-center py-2.5">
                                    <EmployeeAvatar name={emp.full_name} src={emp.profile_photo_url} size="sm" className="mx-auto" />
                                </TableCell>
                                <TableCell className="font-bold text-primary text-xs">
                                    {emp.file_no}
                                </TableCell>
                                <TableCell>
                                    <div>
                                        <div className="font-bold text-foreground text-sm">{emp.full_name}</div>
                                        <div className="text-xs text-muted-foreground">{emp.gender}</div>
                                    </div>
                                </TableCell>
                                <TableCell className="text-xs text-foreground/90">
                                    {emp.department?.name || 'General Operations'}
                                </TableCell>
                                <TableCell className="text-xs font-medium text-foreground">
                                    {emp.position}
                                </TableCell>
                                <TableCell>
                                    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${
                                        emp.work_place === 'Project' ? 'text-primary' : 'text-foreground/90'
                                    }`}>
                                        <RiMapPinLine className="w-3 h-3" />
                                        {emp.work_place}
                                    </span>
                                </TableCell>
                                <TableCell className="text-xs font-semibold text-foreground">
                                    {formatDate(emp.employment_date)}
                                </TableCell>
                                <TableCell className="text-xs text-muted-foreground">
                                    {emp.employment_date_ec}
                                </TableCell>
                                <TableCell className="text-center">
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-xl bg-muted/40 text-primary border border-border font-bold text-[11px] whitespace-nowrap">
                                        {formatTenure(emp.days_since_joining)}
                                    </span>
                                </TableCell>
                                <TableCell className="text-right font-bold text-foreground text-sm">
                                    {formatCurrency(emp.current_salary?.total_salary || emp.current_salary?.basic_salary)}
                                </TableCell>
                                <TableCell>
                                    {getStatusBadge(emp.status)}
                                </TableCell>
                                <TableCell className="text-right">
                                    <Link href={route('employees.show', emp.id)}>
                                        <Button
                                            variant="secondary"
                                            size="small"
                                            leadingIcon={RiEyeLine}
                                            className="gap-1.5 rounded-xl text-xs font-semibold"
                                        >
                                            View Profile
                                        </Button>
                                    </Link>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                ) : (
                    <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
                        {newHires.data.length === 0 ? (
                            <div className="col-span-full py-12 text-center text-xs text-muted-foreground">
                                No new employees found on or after {formatDate(cutoff)} matching your filter criteria.
                            </div>
                        ) : (
                            newHires.data.map((emp) => (
                                <div
                                    key={emp.id}
                                    className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:shadow-xs"
                                >
                                    <div className="flex items-start gap-3">
                                        <EmployeeAvatar name={emp.full_name} src={emp.profile_photo_url} size="md" />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-bold text-foreground">{emp.full_name}</p>
                                            <p className="text-[11px] font-semibold text-primary">
                                                {emp.file_no} Â· {emp.gender}
                                            </p>
                                            <p className="mt-1.5 truncate text-xs font-medium text-foreground/90">{emp.position}</p>
                                            <p className="truncate text-[11px] text-muted-foreground">
                                                {emp.department?.name || 'General Operations'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                                        <span className="inline-flex items-center gap-1">
                                            <RiMapPinLine className="h-3 w-3" />
                                            {emp.work_place}
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                            <RiCalendarLine className="h-3 w-3" />
                                            {formatDate(emp.employment_date)}
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                            <RiBriefcaseLine className="h-3 w-3" />
                                            {formatTenure(emp.days_since_joining)}
                                        </span>
                                    </div>

                                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                                        {getStatusBadge(emp.status)}
                                        <span className="text-xs font-bold text-foreground">
                                            {formatCurrency(emp.current_salary?.total_salary || emp.current_salary?.basic_salary)}
                                        </span>
                                    </div>

                                    <Link href={route('employees.show', emp.id)} className="mt-3 block">
                                        <Button
                                            variant="secondary"
                                            size="small"
                                            leadingIcon={RiEyeLine}
                                            className="w-full gap-1.5 rounded-xl text-xs font-semibold"
                                        >
                                            View Profile
                                        </Button>
                                    </Link>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {/* Pagination */}
                {newHires.last_page > 1 && (
                    <div className="p-4 border-t border-border/60 bg-muted/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-muted-foreground">
                        <div>
                            Showing <strong>{newHires.from || 0}</strong> to <strong>{newHires.to || 0}</strong> of <strong>{newHires.total}</strong> new hires
                        </div>
                        <div className="flex gap-1">
                            {newHires.links.map((link, idx) => (
                                <Link
                                    key={idx}
                                    href={link.url || '#'}
                                    preserveState
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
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

            {/* Cutoff Notice */}
            <div className="mt-4 flex items-start gap-2 text-[11px] text-muted-foreground">
                <RiBriefcaseLine className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                <p>
                    This roster is scoped to employees whose employment date is on or after{' '}
                    <strong className="text-foreground/90">{formatDate(cutoff)}</strong> (Hamle 1, 2018 E.C.).
                    Change the cutoff from <strong className="text-foreground/90">Settings</strong> by
                    editing the <code className="px-1 py-0.5 bg-muted/40 border border-border/60 rounded-xl">new_hire_cutoff_date</code> parameter.
                </p>
            </div>
        </AuthenticatedLayout>
    );
}


