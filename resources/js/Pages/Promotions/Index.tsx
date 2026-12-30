import { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePageTour } from '@/Components/TourProvider';
import { BoardCard, BoardCardContent } from '@/Components/board';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Input } from '@/Components/boardui/components/base/input/input';
import { Textarea } from '@/Components/boardui/components/base/textarea/textarea';
import { Select, SelectItem } from '@/Components/boardui/components/base/select/select';
import {
    Table,
    TableBody,
    TableCell,
    TableColumn,
    TableHeader,
    TableRow,
} from '@/Components/boardui/components/base/table/table';
import {
    Modal,
    ModalBody,
    ModalFooter,
    ModalHeader,
} from '@/Components/boardui/components/base/modal/modal';
import ViewToggle, { useViewMode } from '@/Components/ViewToggle';
import EmptyStateVisual from '@/Components/EmptyStateVisual';
import ExcelColumnFilter from '@/Components/ExcelColumnFilter';
import {
    RiArrowRightLine,
    RiSearchLine,
    RiEyeLine,
    RiAddLine,
} from '@remixicon/react';

interface PromotionItem {
    id: number;
    promotion_date: string;
    promotion_date_ec: string;
    previous_position: string;
    previous_grade?: string;
    previous_basic_salary: number;
    previous_total_salary: number;
    new_position: string;
    new_grade?: string;
    new_basic_salary: number;
    new_total_salary: number;
    remarks?: string;
    employee: {
        id: number;
        file_no: string;
        full_name: string;
        department?: { name: string };
    };
}

interface ActiveEmployee {
    id: number;
    file_no: string;
    full_name: string;
    position: string;
    grade?: string;
    current_salary?: { basic_salary: number; total_salary: number };
}

interface Props {
    promotions: {
        data: PromotionItem[];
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
        new_position?: string | string[];
        sort_by?: string;
        sort_direction?: 'asc' | 'desc';
    };
    stats: {
        total_promotions: number;
        promotions_this_year: number;
        average_wage_hike: number;
    };
    activeEmployees: ActiveEmployee[];
    departments?: { id: number; name: string }[];
    positions?: string[];
}

export default function Index({ promotions, filters, stats, activeEmployees, departments = [], positions = [] }: Props) {
    const toArray = (value?: string | string[] | null) =>
        Array.isArray(value) ? value : value ? [value] : [];

    const [search, setSearch] = useState(filters.search || '');
    const [departmentId, setDepartmentId] = useState<string[]>(toArray(filters.department_id));
    const [position, setPosition] = useState<string[]>(toArray(filters.new_position));
    const [sortBy, setSortBy] = useState(filters.sort_by || '');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>(filters.sort_direction || 'desc');
    const [viewMode, setViewMode] = useViewMode('promotions');
    const [showModal, setShowModal] = useState(false);

    usePageTour('promotions.index');

    const { data, setData, post, processing, reset, errors } = useForm({
        employee_id: activeEmployees.length > 0 ? String(activeEmployees[0].id) : '',
        promotion_date: new Date().toISOString().split('T')[0],
        promotion_date_ec: '',
        new_position: '',
        new_grade: '',
        new_basic_salary: '',
        new_total_salary: '',
        remarks: '',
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
            route('promotions.index'),
            {
                search,
                department_id: departmentId,
                new_position: position,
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

    const selectedEmployeeObj = activeEmployees.find(e => String(e.id) === data.employee_id);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('promotions.store'), {
            onSuccess: () => {
                setShowModal(false);
                reset();
            },
        });
    };

    return (
        <AuthenticatedLayout
            title="Internal Career Progression & Promotions"
            subtitle="Track salary scale advancements, position adjustments, and historical compensation milestones across the workforce."
        >
            <Head title="Promotions & Career Ledger - Elhadar Engineering HRMS" />

            {/* Filter and Action Bar */}
            <BoardCard data-tour="promotions-filters" className="mb-6">
                <BoardCardContent className="p-4">
                    <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                        <div className="w-full sm:w-80">
                            <Input
                                leadingIcon={RiSearchLine}
                                placeholder="Search by staff name, title..."
                                value={search}
                                onChange={(value) => setSearch(value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleFilter({ search });
                                }}
                                className="text-xs"
                            />
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <ViewToggle value={viewMode} onChange={setViewMode} />
                            <Button
                                data-tour="promotions-record-btn"
                                onClick={() => setShowModal(true)}
                                leadingIcon={RiAddLine}
                                className="h-10 px-4 shrink-0"
                            >
                                Record Career Promotion
                            </Button>
                        </div>
                    </div>
                </BoardCardContent>
            </BoardCard>

            {/* Promotions Table */}
            <BoardCard data-tour="promotions-ledger" className="overflow-hidden">
                {viewMode === 'table' ? (
                <Table aria-label="Promotions ledger" size="sm">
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
                            <TableColumn id="department_id">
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
                            <TableColumn id="new_position">
                                <ExcelColumnFilter
                                    title="Career transition"
                                    columnKey="new_position"
                                    options={positions.map((p) => ({ label: p, value: p }))}
                                    selectedValues={position}
                                    onApply={(vals) => { setPosition(vals); handleFilter({ new_position: vals }); }}
                                    onReset={() => { setPosition([]); handleFilter({ new_position: [] }); }}
                                    enableSort
                                    sortKey="new_position"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableColumn>
                            <TableColumn id="salary_adjustment">Salary adjustment</TableColumn>
                            <TableColumn id="wage_hike" className="text-center">Wage hike</TableColumn>
                            <TableColumn id="promotion_date">
                                <ExcelColumnFilter
                                    title="Effective date"
                                    enableSort
                                    sortKey="promotion_date"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableColumn>
                            <TableColumn id="actions" className="text-right"><span className="sr-only">Actions</span></TableColumn>
                        </TableRow>
                    </TableHeader>
                    <TableBody
                        renderEmptyState={() => (
                            <div className="py-12">
                                <EmptyStateVisual
                                    src="/images/illustrations/empty-promotions.png"
                                    alt="Ascending steps with career promotion trophy"
                                    title="No promotional records found"
                                    description="No promotional records found matching your filter criteria."
                                />
                            </div>
                        )}
                    >
                        {promotions.data.map((item) => {
                            const diff = item.new_basic_salary - item.previous_basic_salary;
                            return (
                                <TableRow key={item.id} id={item.id} className="hover:bg-muted/40/50">
                                    <TableCell className="font-bold text-primary text-xs">
                                        {item.employee.file_no}
                                    </TableCell>
                                    <TableCell>
                                        <div className="font-bold text-foreground text-sm">{item.employee.full_name}</div>
                                        <div className="text-xs text-muted-foreground truncate max-w-xs">{item.remarks || 'Standard promotion'}</div>
                                    </TableCell>
                                    <TableCell className="text-xs text-foreground/90">
                                        {item.employee.department?.name || 'Operations'}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1.5 text-xs">
                                            <span className="text-muted-foreground line-through">{item.previous_position}</span>
                                            <RiArrowRightLine className="w-3 h-3 text-primary shrink-0" />
                                            <span className="font-bold text-foreground">{item.new_position}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="text-xs">
                                            <span className="text-muted-foreground">{formatCurrency(item.previous_basic_salary)}</span>
                                            <span className="mx-1 text-muted-foreground">â†’</span>
                                            <span className="font-bold text-primary">{formatCurrency(item.new_basic_salary)}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-center">
                                        <span className="inline-flex items-center px-2 py-0.5 rounded-xl bg-muted/40 text-primary border border-border font-bold text-xs">
                                            +{formatCurrency(diff)}
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-xs font-semibold text-foreground">
                                        {item.promotion_date_ec}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Link href={route('employees.show', item.employee.id)}>
                                            <Button
                                                variant="secondary"
                                                size="small"
                                                leadingIcon={RiEyeLine}
                                                className="text-xs h-8 px-2.5"
                                            >
                                                Profile
                                            </Button>
                                        </Link>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
                ) : (
                    <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
                        {promotions.data.length === 0 ? (
                            <div className="col-span-full py-12">
                                <EmptyStateVisual
                                    src="/images/illustrations/empty-promotions.png"
                                    alt="Ascending steps with career promotion trophy"
                                    title="No promotional records found"
                                    description="No promotional records found matching your filter criteria."
                                />
                            </div>
                        ) : (
                            promotions.data.map((item) => {
                                const diff = item.new_basic_salary - item.previous_basic_salary;

                                return (
                                    <div
                                        key={item.id}
                                        className="rounded-xl border border-border/60 bg-muted/40 p-4 transition-colors hover:border-border hover:bg-white"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-bold text-foreground">{item.employee.full_name}</p>
                                                <p className="text-[11px] font-semibold text-primary">
                                                    {item.employee.file_no} Â· {item.employee.department?.name || 'Operations'}
                                                </p>
                                            </div>
                                            <span className="inline-flex shrink-0 items-center rounded-xl border border-input bg-background text-foreground px-2 py-0.5 text-[11px] font-bold text-primary">
                                                +{formatCurrency(diff)}
                                            </span>
                                        </div>

                                        <div className="mt-3 rounded-xl border border-border/60 bg-white p-2.5 text-[11px]">
                                            <div className="flex items-center gap-1.5">
                                                <span className="truncate text-muted-foreground line-through">{item.previous_position}</span>
                                                <RiArrowRightLine className="h-3 w-3 shrink-0 text-primary" />
                                                <span className="truncate font-bold text-foreground">{item.new_position}</span>
                                            </div>
                                            <div className="mt-1.5 flex items-center justify-between gap-2">
                                                <span className="text-muted-foreground">{formatCurrency(item.previous_basic_salary)}</span>
                                                <span className="font-bold text-primary">{formatCurrency(item.new_basic_salary)}</span>
                                            </div>
                                        </div>

                                        <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                                            <span>Effective: <strong className="text-foreground/90">{item.promotion_date_ec}</strong> E.C.</span>
                                            {item.new_grade && <span className="truncate">Grade: {item.new_grade}</span>}
                                        </div>

                                        {item.remarks && (
                                            <p className="mt-2 line-clamp-2 text-[11px] text-muted-foreground">{item.remarks}</p>
                                        )}

                                        <Link href={route('employees.show', item.employee.id)} className="mt-3 block">
                                            <Button
                                                variant="secondary"
                                                size="small"
                                                leadingIcon={RiEyeLine}
                                                className="w-full text-xs h-8"
                                            >
                                                View Profile
                                            </Button>
                                        </Link>
                                    </div>
                                );
                            })
                        )}
                    </div>
                )}

                {/* Pagination */}
                {promotions.last_page > 1 && (
                    <div className="p-4 border-t border-border/60 bg-muted/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-muted-foreground">
                        <div>
                            Showing <strong>{promotions.from || 0}</strong> to <strong>{promotions.to || 0}</strong> of <strong>{promotions.total}</strong> promotions
                        </div>
                        <div className="flex gap-1">
                            {promotions.links.map((link, idx) => (
                                <Link
                                    key={idx}
                                    href={link.url || '#'}
                                    preserveState
                                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                                        link.active
                                            ? 'bg-primary text-white border-[#0066cc] font-semibold rounded-full'
                                            : link.url
                                            ? 'bg-white text-foreground/90 border-border bg-card hover:bg-muted'
                                            : 'bg-white/50 text-muted-foreground/60 border-border/60 cursor-not-allowed'
                                    }`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </BoardCard>

            {/* Record Promotion Modal */}
            <Modal
                isOpen={showModal}
                onOpenChange={setShowModal}
                size="md"
                aria-label="Record Career Promotion"
            >
                <ModalHeader
                    title="Record Career Promotion"
                    description="Promote an active employee, update salary scale, and maintain an immutable audit trail."
                />
                <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-4">
                    <ModalBody className="space-y-4">
                        <Select
                            label={
                                <span>
                                    Promoted Employee <span className="text-[#de2828]">*</span>
                                </span>
                            }
                            selectedKey={data.employee_id ? String(data.employee_id) : null}
                            onSelectionChange={(key) => {
                                if (key == null) return;
                                const v = String(key);
                                setData('employee_id', v);
                                const found = activeEmployees.find(emp => String(emp.id) === v);
                                if (found?.current_salary) {
                                    setData(prev => ({
                                        ...prev,
                                        employee_id: v,
                                        new_basic_salary: String(found.current_salary?.basic_salary ? found.current_salary.basic_salary + 2000 : ''),
                                    }));
                                }
                            }}
                            placeholder="Select employee"
                            className="w-full"
                        >
                            {activeEmployees.map((emp) => (
                                <SelectItem key={emp.id} id={String(emp.id)}>
                                    {emp.file_no} â€” {emp.full_name} ({emp.position})
                                </SelectItem>
                            ))}
                        </Select>

                        {selectedEmployeeObj && (
                            <div className="p-3 bg-muted/40 border border-border/60 rounded-xl text-xs flex justify-between">
                                <span className="text-muted-foreground">Current Role: <strong>{selectedEmployeeObj.position}</strong></span>
                                <span className="text-primary font-bold">
                                    Current Basic: {formatCurrency(selectedEmployeeObj.current_salary?.basic_salary || 0)}
                                </span>
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-3">
                            <Input
                                label="New Position Title"
                                isRequired
                                isInvalid={Boolean(errors.new_position)}
                                errorMessage={errors.new_position}
                                value={data.new_position}
                                onChange={(value) => setData('new_position', value)}
                                placeholder="e.g. Senior Project Manager"
                                className="text-xs"
                            />
                            <Input
                                label="New Salary Grade"
                                value={data.new_grade}
                                onChange={(value) => setData('new_grade', value)}
                                placeholder="e.g. Grade VIII / Step 2"
                                className="text-xs"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <Input
                                label="New Monthly Basic Salary (ETB)"
                                type="number"
                                isRequired
                                value={data.new_basic_salary}
                                onChange={(value) => setData('new_basic_salary', value)}
                                placeholder="35000.00"
                                className="text-xs"
                            />
                            <Input
                                label="New Gross Total Salary (Optional)"
                                type="number"
                                value={data.new_total_salary}
                                onChange={(value) => setData('new_total_salary', value)}
                                placeholder="Leave empty to use basic"
                                className="text-xs"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <Input
                                label="Effective Date (Gregorian)"
                                type="date"
                                isRequired
                                value={data.promotion_date}
                                onChange={(value) => setData('promotion_date', value)}
                                className="text-xs"
                            />
                            <Input
                                label="Effective Date (Ethiopian E.C)"
                                value={data.promotion_date_ec}
                                onChange={(value) => setData('promotion_date_ec', value)}
                                placeholder="e.g. 20/02/2018 (Auto-calculated if blank)"
                                className="text-xs"
                            />
                        </div>

                        <Textarea
                            label="Promotional Remarks / Executive Resolution"
                            value={data.remarks}
                            onChange={(value) => setData('remarks', value)}
                            rows={2}
                            placeholder="Approved during Q3 performance appraisal review..."
                            className="text-xs"
                        />
                    </ModalBody>

                    <ModalFooter className="pt-2 border-t border-border/60">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={() => setShowModal(false)}
                            className="text-xs"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="text-xs"
                        >
                            {processing ? 'Registering...' : 'Confirm Promotion'}
                        </Button>
                    </ModalFooter>
                </form>
            </Modal>
        </AuthenticatedLayout>
    );
}
