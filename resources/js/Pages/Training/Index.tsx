import { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePageTour } from '@/Components/TourProvider';
import { Card, CardContent } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/Components/ui/dialog';
import ViewToggle, { useViewMode } from '@/Components/ViewToggle';
import EmptyStateVisual from '@/Components/EmptyStateVisual';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { 
    Table, 
    TableBody, 
    TableCell, 
    TableHead, 
    TableHeader, 
    TableRow 
} from '@/Components/ui/table';
import ExcelColumnFilter from '@/Components/ExcelColumnFilter';
import { 
    Star, 
    Search, 
    Eye, 
    Plus, 
} from 'lucide-react';

interface TrainingItem {
    id: number;
    training_name: string;
    institution: string;
    provider_type?: string;
    start_date?: string;
    end_date?: string;
    certificate_number?: string;
    performance_impact_score: number;
    notes?: string;
    employee: {
        id: number;
        file_no: string;
        full_name: string;
        department?: { name: string };
    };
}

interface StaffOption {
    id: number;
    file_no: string;
    full_name: string;
}

interface Props {
    records: {
        data: TrainingItem[];
        current_page: number;
        last_page: number;
        total: number;
        from: number;
        to: number;
        links: { url: string | null; label: string; active: boolean }[];
    };
    filters: {
        search?: string;
        impact_score?: string | string[];
        institution?: string | string[];
        sort_by?: string;
        sort_direction?: 'asc' | 'desc';
    };
    stats: {
        total_certifications: number;
        average_impact_score: number;
        certified_staff_count: number;
    };
    employees: StaffOption[];
    institutions?: string[];
}

export default function Index({ records, filters, stats, employees, institutions = [] }: Props) {
    const toArray = (value?: string | string[] | null) =>
        Array.isArray(value) ? value : value ? [value] : [];

    const [search, setSearch] = useState(filters.search || '');
    const [impactScore, setImpactScore] = useState<string[]>(toArray(filters.impact_score));
    const [institution, setInstitution] = useState<string[]>(toArray(filters.institution));
    const [sortBy, setSortBy] = useState(filters.sort_by || '');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>(filters.sort_direction || 'desc');
    const [viewMode, setViewMode] = useViewMode('training');
    const [showModal, setShowModal] = useState(false);

    usePageTour('training.index');

    const { data, setData, post, processing, reset, errors } = useForm({
        employee_id: employees.length > 0 ? String(employees[0].id) : '',
        training_name: '',
        institution: '',
        provider_type: 'Accredited External',
        start_date: '',
        end_date: '',
        certificate_number: '',
        performance_impact_score: '4',
        notes: '',
    });

    const handleFilter = (updates: Record<string, unknown>) => {
        router.get(
            route('training.index'),
            {
                search,
                impact_score: impactScore,
                institution,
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

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('training.store'), {
            onSuccess: () => {
                setShowModal(false);
                reset();
            },
        });
    };

    return (
        <AuthenticatedLayout
            title="Training & Performance Registry"
            subtitle="Catalog accredited professional certifications, vocational courses, and measurable performance impact scores."
        >
            <Head title="Training Registry - Elhadar Engineering HRMS" />

            {/* Filter and Action Bar */}
            <Card data-tour="training-filters" className="border-border bg-card shadow-xs mb-6">
                <CardContent className="p-4">
                    <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto flex-1">
                            <div className="relative w-full sm:w-80">
                                <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                                <Input
                                    placeholder="Search course, institution, staff..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleFilter({ search });
                                    }}
                                    className="pl-9 bg-background border-input text-foreground text-xs h-10"
                                />
                            </div>

                            <Select value={impactScore.length === 1 ? impactScore[0] : '__all__'} onValueChange={(v) => { const next = v === '__all__' ? [] : [v]; setImpactScore(next); handleFilter({ impact_score: next }); }}><SelectTrigger className="h-10 rounded-xl border-input bg-background text-foreground text-xs text-foreground/90"><SelectValue placeholder="All Impact Ratings" /></SelectTrigger><SelectContent><SelectItem value="__all__">All Impact Ratings</SelectItem><option value="">All Impact Ratings</option>
                                <SelectItem value="5">Score 5: Exceptional Impact</SelectItem>
                                <SelectItem value="4">Score 4: High Impact</SelectItem>
                                <SelectItem value="3">Score 3: Moderate Impact</SelectItem>
                                <SelectItem value="2">Score 2: Minimal Impact</SelectItem>
                                <SelectItem value="1">Score 1: Low Impact</SelectItem>
                            </SelectContent></Select>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <ViewToggle value={viewMode} onChange={setViewMode} />
                            <Button
                                data-tour="training-log-btn"
                                onClick={() => setShowModal(true)}
                                className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs text-xs font-bold uppercase rounded-xl h-10 px-4 gap-2 shrink-0"
                            >
                                <Plus className="w-4 h-4" />
                                Log Training Record
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Training Table */}
            <Card data-tour="training-ledger" className="border-border bg-card shadow-xs overflow-hidden shadow-sm">
                {viewMode === 'table' ? (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-24">
                                <ExcelColumnFilter
                                    title="File no"
                                    enableSort
                                    sortKey="file_no"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableHead>
                            <TableHead>
                                <ExcelColumnFilter
                                    title="Staff name"
                                    enableSort
                                    sortKey="full_name"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableHead>
                            <TableHead>
                                <ExcelColumnFilter
                                    title="Course / certificate"
                                    enableSort
                                    sortKey="training_name"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableHead>
                            <TableHead>
                                <ExcelColumnFilter
                                    title="Institution"
                                    columnKey="institution"
                                    options={institutions.map((i) => ({ label: i, value: i }))}
                                    selectedValues={institution}
                                    onApply={(vals) => { setInstitution(vals); handleFilter({ institution: vals }); }}
                                    onReset={() => { setInstitution([]); handleFilter({ institution: [] }); }}
                                    enableSort
                                    sortKey="institution"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableHead>
                            <TableHead className="text-center">
                                <ExcelColumnFilter
                                    title="Impact score"
                                    columnKey="impact_score"
                                    align="center"
                                    options={[
                                        { label: 'Score 5', value: '5' },
                                        { label: 'Score 4', value: '4' },
                                        { label: 'Score 3', value: '3' },
                                        { label: 'Score 2', value: '2' },
                                        { label: 'Score 1', value: '1' },
                                    ]}
                                    selectedValues={impactScore}
                                    onApply={(vals) => { setImpactScore(vals); handleFilter({ impact_score: vals }); }}
                                    onReset={() => { setImpactScore([]); handleFilter({ impact_score: [] }); }}
                                    enableSort
                                    sortKey="performance_impact_score"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableHead>
                            <TableHead>
                                <ExcelColumnFilter
                                    title="Date / period"
                                    enableSort
                                    sortKey="start_date"
                                    currentSortBy={sortBy}
                                    currentSortDir={sortDirection}
                                    onSort={handleSort}
                                />
                            </TableHead>
                            <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {records.data.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="py-12">
                                    <EmptyStateVisual
                                        src="/images/illustrations/empty-training.png"
                                        alt="Engineering certificate, graduation cap, and clipboard"
                                        title="No training certifications logged"
                                        description="No training certifications logged yet matching your filters."
                                    />
                                </TableCell>
                            </TableRow>
                        ) : (
                            records.data.map((record) => (
                                <TableRow key={record.id} className="hover:bg-muted/40/50">
                                    <TableCell className="font-bold text-primary text-xs">
                                        {record.employee.file_no}
                                    </TableCell>
                                    <TableCell>
                                        <div className="font-bold text-foreground text-sm">{record.employee.full_name}</div>
                                        <div className="text-xs text-muted-foreground">{record.employee.department?.name || 'Operations'}</div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="font-semibold text-foreground text-xs">{record.training_name}</div>
                                        {record.certificate_number && (
                                            <div className="text-[11px] text-muted-foreground">Cert #: {record.certificate_number}</div>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-xs text-foreground/90">
                                        {record.institution}
                                    </TableCell>
                                    <TableCell className="text-center">
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-primary/10 text-primary border border-primary/25 font-semibold text-xs">
                                            <Star className="w-3 h-3 fill-primary" />
                                            {record.performance_impact_score} / 5
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-xs text-muted-foreground">
                                        {record.end_date || record.start_date || 'Certified'}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Link href={route('employees.show', record.employee.id)}>
                                            <Button 
                                                variant="outline" 
                                                size="sm"
                                                className="border-border bg-card hover:bg-muted text-primary font-semibold text-xs h-8 px-2.5 rounded-xl"
                                            >
                                                <Eye className="w-3.5 h-3.5 mr-1" />
                                                Profile
                                            </Button>
                                        </Link>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
                ) : (
                    <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
                        {records.data.length === 0 ? (
                            <div className="col-span-full py-12">
                                <EmptyStateVisual
                                    src="/images/illustrations/empty-training.png"
                                    alt="Engineering certificate, graduation cap, and clipboard"
                                    title="No training certifications logged"
                                    description="No training certifications logged yet matching your filters."
                                />
                            </div>
                        ) : (
                            records.data.map((record) => (
                                <div
                                    key={record.id}
                                    className="rounded-xl border border-border/60 bg-muted/40 p-4 transition-colors hover:border-border hover:bg-white"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-bold text-foreground">{record.training_name}</p>
                                            <p className="mt-0.5 text-[11px] font-semibold text-primary">
                                                {record.employee.file_no} Â· {record.employee.full_name}
                                            </p>
                                            <p className="truncate text-[11px] text-muted-foreground">
                                                {record.employee.department?.name || 'Operations'}
                                            </p>
                                        </div>
                                        <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-input bg-background text-foreground px-2 py-0.5 text-[11px] font-bold text-primary">
                                            <Star className="h-3 w-3 fill-primary" />
                                            {record.performance_impact_score}/5
                                        </span>
                                    </div>

                                    <div className="mt-3 space-y-1 text-[11px] text-muted-foreground">
                                        <p className="truncate">
                                            <span className="font-semibold text-foreground/90">Institution:</span> {record.institution}
                                        </p>
                                        {record.certificate_number && (
                                            <p className="truncate">
                                                <span className="font-semibold text-foreground/90">Cert #:</span> {record.certificate_number}
                                            </p>
                                        )}
                                        <p>
                                            <span className="font-semibold text-foreground/90">Date:</span>{' '}
                                            {record.end_date || record.start_date || 'Certified'}
                                        </p>
                                    </div>

                                    <Link href={route('employees.show', record.employee.id)} className="mt-3 block">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="w-full border-border bg-card hover:bg-muted text-primary font-semibold text-xs h-8 gap-1.5 rounded-xl"
                                        >
                                            <Eye className="w-3.5 h-3.5" />
                                            View Profile
                                        </Button>
                                    </Link>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {/* Pagination */}
                {records.last_page > 1 && (
                    <div className="p-4 border-t border-border/60 bg-muted/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-muted-foreground">
                        <div>
                            Showing <strong>{records.from || 0}</strong> to <strong>{records.to || 0}</strong> of <strong>{records.total}</strong> records
                        </div>
                        <div className="flex gap-1">
                            {records.links.map((link, idx) => (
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
            </Card>

            {/* Log Training Modal (Shadcn Dialog) */}
            <Dialog open={showModal} onOpenChange={setShowModal}>
                <DialogContent className="max-w-md bg-card border-border text-card-foreground p-6 max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                            <Plus className="w-4 h-4 text-primary" />
                            Log Certified Training Record
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground">
                            Register formal vocational, engineering, or safety accreditation for staff.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                        <div>
                            <label className="block text-xs font-bold text-foreground mb-1">
                                Employee Candidate <span className="text-[#de2828]">*</span>
                            </label>
                            <Select value={String(data.employee_id)} onValueChange={(v) => setData('employee_id', v)}><SelectTrigger className="w-full h-10 rounded-xl border-input bg-background text-foreground text-xs text-foreground/90"><SelectValue placeholder="Select employee" /></SelectTrigger><SelectContent>{employees.map((emp) => (<SelectItem key={emp.id} value={String(emp.id)}>{emp.file_no} â€” {emp.full_name}</SelectItem>))}</SelectContent></Select>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-foreground mb-1">
                                Training Course / Certificate Title <span className="text-[#de2828]">*</span>
                            </label>
                            <Input
                                required
                                value={data.training_name}
                                onChange={(e) => setData('training_name', e.target.value)}
                                placeholder="e.g. Structural Concrete Safety Certification"
                                className="bg-background border-input text-foreground text-xs h-10"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-foreground mb-1">
                                Training Institution / Provider <span className="text-[#de2828]">*</span>
                            </label>
                            <Input
                                required
                                value={data.institution}
                                onChange={(e) => setData('institution', e.target.value)}
                                placeholder="e.g. Ethiopian Institute of Architecture, Building & Construction"
                                className="bg-background border-input text-foreground text-xs h-10"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-bold text-foreground mb-1">
                                    Certificate Number
                                </label>
                                <Input
                                    value={data.certificate_number}
                                    onChange={(e) => setData('certificate_number', e.target.value)}
                                    placeholder="CERT-2025-081"
                                    className="bg-background border-input text-foreground text-xs h-10"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-foreground mb-1">
                                    Performance Impact (1-5)
                                </label>
                                <Select value={String(data.performance_impact_score)} onValueChange={(v) => setData('performance_impact_score', v)}><SelectTrigger className="w-full h-10 rounded-xl border-input bg-background text-foreground text-xs text-foreground/90"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="5">5 - Transformational</SelectItem>
                                    <SelectItem value="4">4 - High Productivity Gain</SelectItem>
                                    <SelectItem value="3">3 - Moderate Standard</SelectItem>
                                    <SelectItem value="2">2 - Basic Compliance</SelectItem>
                                    <SelectItem value="1">1 - Minimal Impact</SelectItem>
                                </SelectContent></Select>
                            </div>
                        </div>

                        <DialogFooter className="flex justify-end gap-2 pt-2 border-t border-border/60">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setShowModal(false)}
                                className="text-xs border-border rounded-xl"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={processing}
                                className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs text-xs font-bold uppercase rounded-xl"
                            >
                                {processing ? 'Registering...' : 'Register Certificate'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AuthenticatedLayout>
    );
}


