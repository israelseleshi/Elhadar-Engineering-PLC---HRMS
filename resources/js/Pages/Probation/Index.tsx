import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePageTour } from '@/Components/TourProvider';
import { BoardCard, BoardCardContent, StatusChip } from '@/Components/board';
import { Chip } from '@/Components/boardui/components/base/badges/chip';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Input } from '@/Components/boardui/components/base/input/input';
import { AlertDialog } from '@/Components/boardui/components/base/modal/modal';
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
    RiCalendarScheduleLine,
    RiCheckboxCircleLine,
    RiAlertLine,
    RiSearchLine,
    RiGroupLine,
    RiEyeLine,
    RiBuilding2Line,
    RiTimeLine,
} from '@remixicon/react';

interface Candidate {
    id: number;
    file_no: string;
    full_name: string;
    position: string;
    employment_type: string;
    employment_date_ec: string;
    probation_end_date?: string;
    probation_status: string;
    status: string;
    days_remaining: number;
    is_urgent: boolean;
    is_overdue: boolean;
    department?: { name: string };
    current_salary?: { basic_salary: number; total_salary: number };
}

interface Props {
    candidates: {
        data: Candidate[];
        current_page: number;
        last_page: number;
        total: number;
        from: number;
        to: number;
        links: { url: string | null; label: string; active: boolean }[];
    };
    filters: {
        status?: string;
        search?: string;
        department_id?: string | string[];
        sort_by?: string;
        sort_direction?: 'asc' | 'desc';
    };
    stats: {
        total_under_probation: number;
        urgent_reviews: number;
        confirmed_permanent: number;
    };
    departments?: { id: number; name: string }[];
}

export default function Index({ candidates, filters, stats, departments = [] }: Props) {
    const toArray = (value?: string | string[] | null) =>
        Array.isArray(value) ? value : value ? [value] : [];

    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || 'Probation');
    const [departmentId, setDepartmentId] = useState<string[]>(toArray(filters.department_id));
    const [sortBy, setSortBy] = useState(filters.sort_by || '');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>(filters.sort_direction || 'asc');
    const [candidateToConfirm, setCandidateToConfirm] = useState<Candidate | null>(null);

    const firstConfirmableId = candidates.data.find((c) => c.status === 'Probation')?.id;
    const hasConfirmableCandidate = Boolean(firstConfirmableId);

    usePageTour('probation.index', {
        filterStep: (step) =>
            step.id === 'probation-confirm' ? hasConfirmableCandidate : true,
    });

    const handleFilter = (updates: Record<string, unknown>) => {
        router.get(
            route('probation.index'),
            {
                status,
                search,
                department_id: departmentId,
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

    const handleConfirm = (candidate: Candidate) => {
        setCandidateToConfirm(candidate);
    };

    const executePermanentConfirm = () => {
        if (!candidateToConfirm) return;
        router.post(route('probation.confirm', candidateToConfirm.id), {}, {
            preserveScroll: true,
            onFinish: () => setCandidateToConfirm(null),
        });
    };

    return (
        <AuthenticatedLayout
            title="Statutory Probation Pipeline"
            subtitle="Track 60-working-day evaluation periods and confirm permanent appointments per Ethiopian Labour Proclamation 1156/2019."
        >
            <Head title="Probation Pipeline - Elhadar Engineering HRMS" />

            {/* Quick Metrics Bar */}
            <div data-tour="probation-kpis" className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <BoardCard>
                    <BoardCardContent className="p-4 flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                                Active Probation
                            </p>
                            <p className="text-2xl font-bold text-foreground mt-0.5">
                                {stats.total_under_probation}
                            </p>
                        </div>
                        <div className="w-10 h-10 rounded-xs bg-muted/40 text-primary flex items-center justify-center font-bold">
                            <RiTimeLine className="w-5 h-5" />
                        </div>
                    </BoardCardContent>
                </BoardCard>

                <BoardCard>
                    <BoardCardContent className="p-4 flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                                Urgent Reviews (&lt;15 Days)
                            </p>
                            <p className="text-2xl font-bold text-[#de2828] mt-0.5">
                                {stats.urgent_reviews}
                            </p>
                        </div>
                        <div className="w-10 h-10 rounded-xs bg-destructive/10 text-destructive border border-destructive/25 flex items-center justify-center font-bold">
                            <RiAlertLine className="w-5 h-5" />
                        </div>
                    </BoardCardContent>
                </BoardCard>

                <BoardCard>
                    <BoardCardContent className="p-4 flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                                Confirmed Permanent
                            </p>
                            <p className="text-2xl font-bold text-primary mt-0.5">
                                {stats.confirmed_permanent}
                            </p>
                        </div>
                        <div className="w-10 h-10 rounded-xs bg-muted/40 text-primary flex items-center justify-center font-bold">
                            <RiCheckboxCircleLine className="w-5 h-5" />
                        </div>
                    </BoardCardContent>
                </BoardCard>
            </div>

            {/* Filter and Search Bar */}
            <BoardCard data-tour="probation-filters" className="mb-6">
                <BoardCardContent className="p-4">
                    <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                        <div className="w-full sm:w-80">
                            <Input
                                aria-label="Search by name, file no"
                                placeholder="Search by name, file no..."
                                value={search}
                                onChange={(value) => setSearch(value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleFilter({ search });
                                }}
                                leadingIcon={RiSearchLine}
                                fieldClassName="h-10 bg-background border-input text-foreground"
                                inputClassName="text-xs"
                            />
                        </div>

                        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                            <div className="inline-flex rounded-lg border border-border p-1 bg-muted/40">
                                <button
                                    onClick={() => {
                                        setStatus('Probation');
                                        handleFilter({ status: 'Probation' });
                                    }}
                                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                                        status === 'Probation'
                                            ? 'bg-card text-foreground shadow-xs border border-border'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    Under Review
                                </button>
                                <button
                                    onClick={() => {
                                        setStatus('Passed');
                                        handleFilter({ status: 'Passed' });
                                    }}
                                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                                        status === 'Passed'
                                            ? 'bg-card text-foreground shadow-xs border border-border'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    Confirmed Permanent
                                </button>
                                <button
                                    onClick={() => {
                                        setStatus('All');
                                        handleFilter({ status: 'All' });
                                    }}
                                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                                        status === 'All'
                                            ? 'bg-card text-foreground shadow-xs border border-border'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    All Records
                                </button>
                            </div>
                        </div>
                    </div>
                </BoardCardContent>
            </BoardCard>

            {/* Candidate Table */}
            <BoardCard data-tour="probation-table" className="overflow-hidden">
                <Table aria-label="Probation candidates" selectionMode="none">
                    <TableHeader>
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
                            <TableColumn isRowHeader={false}>
                                <ExcelColumnFilter
                                    title="Staff name"
                                    enableSort
                                    sortKey="full_name"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableColumn>
                            <TableColumn isRowHeader={false}>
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
                            <TableColumn isRowHeader={false}>
                                <ExcelColumnFilter
                                    title="Employment date (E.C)"
                                    enableSort
                                    sortKey="employment_date_ec"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableColumn>
                            <TableColumn isRowHeader={false}>
                                <ExcelColumnFilter
                                    title="Deadline date"
                                    enableSort
                                    sortKey="probation_end_date"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableColumn>
                            <TableColumn isRowHeader={false} className="text-center">Working days left</TableColumn>
                            <TableColumn isRowHeader={false}>Status</TableColumn>
                        <TableColumn isRowHeader={false} className="text-right"><span className="sr-only">Actions</span></TableColumn>
                    </TableHeader>
                    <TableBody
                        renderEmptyState={() => (
                            <div className="py-12 text-center text-muted-foreground">
                                No personnel records found for the selected probation filter.
                            </div>
                        )}
                    >
                        {candidates.data.map((candidate) => (
                            <TableRow key={candidate.id} id={String(candidate.id)} className="hover:bg-muted/40">
                                <TableCell className="font-bold text-primary text-xs">
                                    {candidate.file_no}
                                </TableCell>
                                <TableCell>
                                    <div className="font-bold text-foreground text-sm">{candidate.full_name}</div>
                                    <div className="text-xs text-muted-foreground">{candidate.position}</div>
                                </TableCell>
                                <TableCell className="text-xs text-foreground/90">
                                    {candidate.department?.name || 'General Operations'}
                                </TableCell>
                                <TableCell className="text-xs text-muted-foreground">
                                    {candidate.employment_date_ec}
                                </TableCell>
                                <TableCell className="text-xs font-medium text-foreground">
                                    {candidate.probation_end_date || '60 days from start'}
                                </TableCell>
                                <TableCell className="text-center">
                                    {candidate.status === 'Probation' ? (
                                        <Chip
                                            variant="bold"
                                            color={candidate.is_overdue ? 'rose' : candidate.is_urgent ? 'yellow' : 'neutral'}
                                            className="text-xs font-bold rounded-xs"
                                        >
                                            {candidate.is_overdue ? 'Overdue' : `${candidate.days_remaining} Days`}
                                        </Chip>
                                    ) : (
                                        <span className="text-xs text-muted-foreground">â€”</span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <StatusChip
                                        status={
                                            candidate.probation_status === 'Passed'
                                                ? 'Confirmed Permanent'
                                                : candidate.is_urgent
                                                ? 'Urgent'
                                                : 'Under Probation'
                                        }
                                        label={
                                            candidate.probation_status === 'Passed'
                                                ? 'Confirmed Permanent'
                                                : 'Under Probation'
                                        }
                                    />
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex flex-wrap items-center justify-end gap-2">
                                        {candidate.status === 'Probation' && (
                                            <Button
                                                data-tour={candidate.id === firstConfirmableId ? 'probation-confirm-btn' : undefined}
                                                onClick={() => handleConfirm(candidate)}
                                                size="small"
                                                leadingIcon={RiCheckboxCircleLine}
                                                className="font-bold text-xs"
                                            >
                                                Confirm
                                            </Button>
                                        )}
                                        <Link href={route('employees.show', candidate.id)}>
                                            <Button
                                                variant="secondary"
                                                size="small"
                                                leadingIcon={RiEyeLine}
                                                className="font-semibold text-xs"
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
                {candidates.last_page > 1 && (
                    <div className="p-4 border-t border-border/60 bg-muted/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-muted-foreground">
                        <div>
                            Showing <strong>{candidates.from || 0}</strong> to <strong>{candidates.to || 0}</strong> of <strong>{candidates.total}</strong> candidates
                        </div>
                        <div className="flex gap-1">
                            {candidates.links.map((link, idx) => (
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

            {/* Statutory Permanent Confirmation Dialog */}
            <AlertDialog
                isOpen={Boolean(candidateToConfirm)}
                onOpenChange={(open) => !open && setCandidateToConfirm(null)}
                title={
                    <span className="flex items-center gap-2">
                        <RiCheckboxCircleLine className="w-5 h-5 text-primary" />
                        Confirm Permanent Appointment
                    </span>
                }
                description={
                    <span className="block space-y-2">
                        <span className="block">
                            Are you sure you want to officially confirm{' '}
                            <strong className="text-foreground">
                                {candidateToConfirm?.full_name} ({candidateToConfirm?.file_no})
                            </strong>{' '}
                            as a Permanent Employee?
                        </span>
                        <span className="block bg-muted/40 border border-border p-2.5 rounded-sm text-primary font-medium text-[11px]">
                            Legal Reference: Ethiopian Labour Proclamation 1156/2019. This converts the probationary tenure to permanent status and seals statutory pension & seniority entitlements.
                        </span>
                    </span>
                }
                variant="default"
                icon={false}
                cancelLabel="Cancel"
                confirmLabel="Approve Permanent Appointment"
                onConfirm={executePermanentConfirm}
            />
        </AuthenticatedLayout>
    );
}

