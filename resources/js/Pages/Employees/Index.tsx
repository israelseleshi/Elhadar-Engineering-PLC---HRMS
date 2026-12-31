import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InteractiveTour, { TourStep } from '@/Components/InteractiveTour';
import { BoardCard, BoardDataTable, StatusChip } from '@/Components/board';
import { Chip } from '@/Components/boardui/components/base/badges/chip';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Input } from '@/Components/boardui/components/base/input/input';
import { Checkbox } from '@/Components/boardui/components/base/checkbox/checkbox';
import {
    Modal,
    ModalBody,
    ModalFooter,
    ModalHeader,
} from '@/Components/boardui/components/base/modal/modal';
import {
    Dropdown,
    DropdownDivider,
    DropdownItem,
    DropdownPopover,
    DropdownTrigger,
} from '@/Components/boardui/components/base/dropdown/dropdown';
import { toast } from '@/Components/board/toast';
import EmployeeAvatar from '@/Components/EmployeeAvatar';
import ViewToggle, { useViewMode } from '@/Components/ViewToggle';
import { Select, SelectItem } from '@/Components/boardui/components/base/select/select';
import {
    Table,
    TableBody,
    TableCell,
    TableColumn,
    TableHeader,
    TableRow,
} from '@/Components/boardui/components/base/table/table';
import ExcelColumnFilter, { FilterOption } from '@/Components/ExcelColumnFilter';
import {
    RiMapPinLine,
    RiSearchLine,
    RiCheckboxCircleLine,
    RiCalendarLine,
    RiDownloadLine,
    RiFileExcelLine,
    RiUploadCloud2Line,
    RiCloseLine,
    RiArrowDownSLine,
    RiLoader4Line,
    RiFileCopyLine,
    RiCheckLine,
    RiArrowRightUpLine,
} from '@remixicon/react';

interface EmployeeItem {
    id: number;
    file_no: string;
    full_name: string;
    gender: 'Male' | 'Female';
    position: string;
    work_place: string;
    status: 'Permanent' | 'Contract' | 'Probation' | 'Separated';
    employment_date_ec: string;
    employment_date: string;
    probation_end_date?: string;
    contract_end_date?: string;
    profile_photo_url?: string | null;
    department?: {
        id: number;
        name: string;
    };
    current_salary?: {
        basic_salary: number;
        total_salary: number;
        net_salary?: number;
    };
}

interface Props {
    employees: {
        data: EmployeeItem[];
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
        work_place?: string | string[];
        status?: string | string[];
        position?: string | string[];
        sort_by?: string;
        sort_direction?: 'asc' | 'desc';
    };
    stats: {
        total_headcount: number;
        permanent_count: number;
        project_count: number;
        head_office_count: number;
        probation_count: number;
        contract_count: number;
        separated_count: number;
    };
    departments: { id: number; name: string }[];
    workplaces?: string[];
    positions?: string[];
}

const toArray = (val: string | string[] | undefined): string[] => {
    if (!val) return [];
    if (Array.isArray(val)) return val.map(String).filter(Boolean);
    return String(val).split(',').map((s) => s.trim()).filter(Boolean);
};

const staffDirectoryTourSteps: TourStep[] = [
    {
        target: '[data-tour="filters-bar"]',
        title: 'Search and filters',
        content: 'Search by name, file number, or phone, and filter by department or workplace.',
        placement: 'bottom',
    },
    {
        target: '[data-tour="data-table"]',
        title: 'Personnel table',
        content: 'View employee records with compensation, employment dates, and status.',
        placement: 'top',
    },
    {
        target: '[data-tour="first-dossier-btn"]',
        title: 'View profile',
        content: "Open any employee's full profile to view credentials and career history.",
        placement: 'left',
    },
];

export default function Index({ employees, filters, stats, departments, workplaces = [], positions = [] }: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [departmentId, setDepartmentId] = useState<string[]>(toArray(filters.department_id));
    const [workPlace, setWorkPlace] = useState<string[]>(toArray(filters.work_place));
    const [position, setPosition] = useState<string[]>(toArray(filters.position));
    const [sortBy, setSortBy] = useState(filters.sort_by || 'file_no');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>(filters.sort_direction || 'asc');
    const [viewMode, setViewMode] = useViewMode('employees');
    const [isTourOpen, setIsTourOpen] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [copiedFileNo, setCopiedFileNo] = useState<string | null>(null);
    const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchWrapperRef = useRef<HTMLDivElement>(null);
    const importFileInputRef = useRef<HTMLInputElement>(null);

    // Sync filters state from Inertia query props
    useEffect(() => {
        setSearch(filters.search || '');
        setDepartmentId(toArray(filters.department_id));
        setWorkPlace(toArray(filters.work_place));
        setPosition(toArray(filters.position));
        setSortBy(filters.sort_by || 'file_no');
        setSortDirection(filters.sort_direction || 'asc');
    }, [filters.search, filters.department_id, filters.work_place, filters.position, filters.sort_by, filters.sort_direction]);

    const executeFilter = useCallback((updates: Record<string, any>) => {
        const queryParams: Record<string, any> = {
            search,
            department_id: departmentId,
            work_place: workPlace,
            position,
            sort_by: sortBy,
            sort_direction: sortDirection,
            ...updates,
        };

        // Clean empty parameters
        Object.keys(queryParams).forEach((k) => {
            if (queryParams[k] === undefined || queryParams[k] === null || queryParams[k] === '') {
                delete queryParams[k];
            } else if (Array.isArray(queryParams[k]) && queryParams[k].length === 0) {
                delete queryParams[k];
            }
        });

        router.get(route('employees.index'), queryParams, { preserveState: true, replace: true });
    }, [search, departmentId, workPlace, position, sortBy, sortDirection]);

    const debouncedFilter = useCallback((updates: Record<string, any>) => {
        if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = setTimeout(() => {
            executeFilter(updates);
        }, 250);
    }, [executeFilter]);

    const handleSort = (newSortBy: string, direction: 'asc' | 'desc') => {
        setSortBy(newSortBy);
        setSortDirection(direction);
        executeFilter({ sort_by: newSortBy, sort_direction: direction });
    };

    const handleFilterUpdate = (updates: Record<string, any>) => {
        if ('department_id' in updates) setDepartmentId(updates.department_id);
        if ('work_place' in updates) setWorkPlace(updates.work_place);
        if ('position' in updates) setPosition(updates.position);
        if ('search' in updates) setSearch(updates.search);
        executeFilter(updates);
    };

    const resetAllFilters = () => {
        setSearch('');
        setDepartmentId([]);
        setWorkPlace([]);
        setPosition([]);
        setSortBy('file_no');
        setSortDirection('asc');
        router.get(route('employees.index'), {}, { preserveState: true, replace: true });
    };

    // Keyboard Shortcuts: '/' to focus search, 'Escape' to clear
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const searchEl = searchWrapperRef.current?.querySelector('input');
            if (e.key === '/' && document.activeElement !== searchEl && !(document.activeElement instanceof HTMLInputElement) && !(document.activeElement instanceof HTMLTextAreaElement)) {
                e.preventDefault();
                searchEl?.focus();
            } else if (e.key === 'Escape') {
                if (search) {
                    setSearch('');
                    debouncedFilter({ search: '' });
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [search, debouncedFilter]);

    // Copy to clipboard helper
    const copyFileNo = (fileNo: string, e: React.MouseEvent) => {
        e.stopPropagation();
        navigator.clipboard.writeText(fileNo);
        setCopiedFileNo(fileNo);
        toast.success(`Copied ${fileNo} to clipboard`);
        setTimeout(() => setCopiedFileNo(null), 1800);
    };

    const departmentOptions: FilterOption[] = useMemo(() => {
        return departments.map((d) => ({
            label: d.name,
            value: String(d.id),
        }));
    }, [departments]);

    const workplaceOptions: FilterOption[] = useMemo(() => {
        const list = ['Head Office'];
        (workplaces || []).forEach((w) => {
            if (w && w !== 'H.O' && w !== 'Head Office' && !list.includes(w)) {
                list.push(w);
            }
        });
        return list.map((w) => ({
            label: w,
            value: w,
        }));
    }, [workplaces]);

    const positionOptions: FilterOption[] = useMemo(() => {
        return (positions || []).map((p) => ({
            label: p,
            value: p,
        }));
    }, [positions]);

    const toggleSelect = (id: number) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const selectAllOnPage = () => {
        const ids = new Set(employees.data.map((e) => e.id));
        if ([...ids].every((id) => selectedIds.has(id))) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(ids);
        }
    };

    const isSelected = (id: number) => selectedIds.has(id);

    // Export & Excel Sync Modal State
    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);
    const [importFile, setImportFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [previewData, setPreviewData] = useState<any | null>(null);
    const [importError, setImportError] = useState<string | null>(null);

    useEffect(() => {
        const handleOpenTour = () => setIsTourOpen(true);
        window.addEventListener('open-staff-directory-tour', handleOpenTour);

        if (typeof window !== 'undefined') {
            if (window.location.search.includes('tour=true')) {
                setIsTourOpen(true);
            }
            if (window.location.search.includes('openImport=true')) {
                setShowImportModal(true);
            }
        }

        return () => {
            window.removeEventListener('open-staff-directory-tour', handleOpenTour);
            if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
        };
    }, []);

    const handleUploadPreview = async () => {
        if (!importFile) return;
        setIsUploading(true);
        setImportError(null);
        try {
            const formData = new FormData();
            formData.append('file', importFile);
            const res = await fetch(route('import.preview'), {
                method: 'POST',
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRF-TOKEN': (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '',
                },
                body: formData,
            });
            if (!res.ok) {
                const errJson = await res.json().catch(() => ({}));
                throw new Error(errJson.message || errJson.errors?.file?.[0] || 'Spreadsheet validation failed.');
            }
            const data = await res.json();
            setPreviewData(data);
        } catch (err: any) {
            setImportError(err.message || 'Failed to process spreadsheet.');
        } finally {
            setIsUploading(false);
        }
    };

    const handleExecuteImport = () => {
        if (!previewData?.all_valid_payload) return;
        router.post(
            route('import.execute'),
            { records: previewData.all_valid_payload },
            {
                onSuccess: () => {
                    setShowImportModal(false);
                    setImportFile(null);
                    setPreviewData(null);
                },
            }
        );
    };

    const formatCurrency = (amount?: number) => {
        if (!amount || amount <= 0) return '—';
        return new Intl.NumberFormat('en-ET', {
            style: 'currency',
            currency: 'ETB',
            maximumFractionDigits: 0,
        }).format(amount);
    };

    const getStatusBadge = (empStatus: string) => {
        switch (empStatus) {
            case 'Permanent':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                        <RiCheckboxCircleLine className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        Permanent
                    </span>
                );
            case 'Contract':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-sky-500/10 text-sky-700 dark:text-sky-400 border border-sky-500/20">
                        Contract
                    </span>
                );
            case 'Probation':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                        Probation
                    </span>
                );
            case 'Separated':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border">
                        Separated
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-foreground border border-border">
                        {empStatus}
                    </span>
                );
        }
    };

    const activeFilterCount = (departmentId.length > 0 ? 1 : 0) + (workPlace.length > 0 ? 1 : 0) + (position.length > 0 ? 1 : 0) + (search ? 1 : 0);

    const columns = useMemo<ColumnDef<EmployeeItem>[]>(
        () => [
            {
                id: 'select',
                header: () => (
                    <Checkbox
                        aria-label="Select all staff on page"
                        isSelected={employees.data.length > 0 && employees.data.every((e) => selectedIds.has(e.id))}
                        isIndeterminate={
                            selectedIds.size > 0 &&
                            employees.data.some((e) => selectedIds.has(e.id)) &&
                            !employees.data.every((e) => selectedIds.has(e.id))
                        }
                        onChange={() => selectAllOnPage()}
                    />
                ),
                cell: ({ row }) => {
                    const emp = row.original;
                    return (
                        <div className="flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
                            <Checkbox
                                aria-label={`Select ${emp.full_name}`}
                                isSelected={selectedIds.has(emp.id)}
                                onChange={() => toggleSelect(emp.id)}
                            />
                        </div>
                    );
                },
            },
            {
                accessorKey: 'file_no',
                header: () => (
                    <ExcelColumnFilter
                        title="File no"
                        enableSort
                        sortKey="file_no"
                        currentSortBy={sortBy}
                        currentSortDir={sortDirection}
                        onSort={handleSort}
                    />
                ),
                cell: ({ row }) => {
                    const emp = row.original;
                    return (
                        <div onClick={(e) => e.stopPropagation()}>
                            <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                onClick={(e) => copyFileNo(emp.file_no, e)}
                                title="Click to copy file number"
                                trailingIcon={copiedFileNo === emp.file_no ? RiCheckLine : RiFileCopyLine}
                                className="font-mono text-xs font-semibold text-primary px-1.5"
                            >
                                {emp.file_no}
                            </Button>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'full_name',
                header: () => (
                    <ExcelColumnFilter
                        title="Staff name"
                        enableSort
                        sortKey="full_name"
                        currentSortBy={sortBy}
                        currentSortDir={sortDirection}
                        onSort={handleSort}
                    />
                ),
                cell: ({ row }) => {
                    const emp = row.original;
                    return (
                        <div className="flex items-center gap-2">
                            <EmployeeAvatar name={emp.full_name} src={emp.profile_photo_url} size="sm" className="shrink-0" />
                            <div className="min-w-0">
                                <div className="font-medium text-foreground text-xs truncate max-w-[160px] sm:max-w-[200px]">
                                    {emp.full_name}
                                </div>
                            </div>
                        </div>
                    );
                },
            },
            {
                id: 'department',
                header: () => (
                    <ExcelColumnFilter
                        title="Department"
                        columnKey="department_id"
                        options={departmentOptions}
                        selectedValues={departmentId}
                        onApply={(vals) => handleFilterUpdate({ department_id: vals })}
                        onReset={() => handleFilterUpdate({ department_id: [] })}
                        enableSort
                        sortKey="department_id"
                        currentSortBy={sortBy}
                        currentSortDir={sortDirection}
                        onSort={handleSort}
                    />
                ),
                cell: ({ row }) => (
                    <span className="text-xs text-foreground/80 truncate block max-w-[150px]">
                        {row.original.department?.name || 'General Operations'}
                    </span>
                ),
            },
            {
                accessorKey: 'position',
                header: () => (
                    <ExcelColumnFilter
                        title="Position"
                        columnKey="position"
                        options={positionOptions}
                        selectedValues={position}
                        onApply={(vals) => handleFilterUpdate({ position: vals })}
                        onReset={() => handleFilterUpdate({ position: [] })}
                        enableSort
                        sortKey="position"
                        currentSortBy={sortBy}
                        currentSortDir={sortDirection}
                        onSort={handleSort}
                    />
                ),
                cell: ({ row }) => (
                    <span className="text-xs text-foreground font-normal truncate block max-w-[150px]">
                        {row.original.position}
                    </span>
                ),
            },
            {
                accessorKey: 'work_place',
                header: () => (
                    <ExcelColumnFilter
                        title="Workplace"
                        columnKey="work_place"
                        options={workplaceOptions}
                        selectedValues={workPlace}
                        onApply={(vals) => handleFilterUpdate({ work_place: vals })}
                        onReset={() => handleFilterUpdate({ work_place: [] })}
                        enableSort
                        sortKey="work_place"
                        currentSortBy={sortBy}
                        currentSortDir={sortDirection}
                        onSort={handleSort}
                    />
                ),
                cell: ({ row }) => {
                    const emp = row.original;
                    return (
                        <span className="inline-flex items-center gap-1.5 text-xs text-foreground/90">
                            <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                    emp.work_place.toLowerCase().includes('head') || emp.work_place.includes('H.O')
                                        ? 'bg-purple-600 dark:bg-purple-400'
                                        : 'bg-sky-600 dark:bg-sky-400'
                                }`}
                            />
                            <span className="truncate max-w-[110px]">{emp.work_place}</span>
                        </span>
                    );
                },
            },
            {
                accessorKey: 'employment_date_ec',
                header: () => (
                    <ExcelColumnFilter
                        title="Hired (E.C)"
                        enableSort
                        sortKey="employment_date_ec"
                        currentSortBy={sortBy}
                        currentSortDir={sortDirection}
                        onSort={handleSort}
                    />
                ),
                cell: ({ row }) => (
                    <span className="text-xs font-mono text-muted-foreground">
                        {row.original.employment_date_ec}
                    </span>
                ),
            },
            {
                id: 'total_salary',
                header: () => <span className="block text-right font-medium">Total salary</span>,
                cell: ({ row }) => (
                    <span className="block text-right font-mono text-xs font-semibold text-foreground tabular-nums">
                        {formatCurrency(row.original.current_salary?.total_salary || row.original.current_salary?.basic_salary)}
                    </span>
                ),
            },
            {
                accessorKey: 'status',
                header: () => <span className="text-xs font-semibold text-muted-foreground">Status</span>,
                cell: ({ row }) => <StatusChip status={row.original.status} />,
            },
            {
                id: 'actions',
                header: () => <span className="sr-only">Actions</span>,
                cell: ({ row }) => {
                    const emp = row.original;
                    return (
                        <div className="flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
                            <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                trailingIcon={RiArrowRightUpLine}
                                {...(row.index === 0 ? { 'data-tour': 'first-dossier-btn' } : {})}
                                title="Open full employee profile"
                                onClick={() => router.visit(route('employees.show', emp.id))}
                                className="text-primary hover:text-primary"
                            >
                                View Profile
                            </Button>
                        </div>
                    );
                },
            },
        ],
        [
            employees.data,
            selectedIds,
            copiedFileNo,
            sortBy,
            sortDirection,
            departmentOptions,
            departmentId,
            positionOptions,
            position,
            workplaceOptions,
            workPlace,
        ],
    );

    return (
        <AuthenticatedLayout
            title="Staff Directory"
            subtitle="Search, verify, and inspect verified personnel records across Head Office and active project sites."
        >
            <Head title="Staff Directory - Elhadar Engineering HRMS" />

            {/* Top Workspace Command Strip: Unified Info & Utility Tools */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 mb-5">
                <div className="flex items-center gap-2.5">
                    <Chip variant="subtle" color="lime" className="gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
                        <RiCheckboxCircleLine className="w-3.5 h-3.5 shrink-0" aria-hidden />
                        <span>Permanent Staff Directory</span>
                    </Chip>
                    <span className="text-xs text-muted-foreground font-mono">
                        ({employees.total} active permanent staff)
                    </span>
                </div>

                {/* Utility Actions: Export, Excel Sync, Table/Grid View Switcher */}
                <div className="flex items-center gap-2 self-end sm:self-auto">
                    {/* Excel Export Menu */}
                    <Dropdown isOpen={exportMenuOpen} onOpenChange={setExportMenuOpen}>
                        <DropdownTrigger className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-button-default bg-background-primary-default px-3 text-xs font-medium text-text-primary shadow-xs transition-colors hover:bg-background-primary-hover">
                            <RiDownloadLine className="w-3.5 h-3.5 text-text-secondary" aria-hidden />
                            <span>Export</span>
                            <RiArrowDownSLine className="w-3 h-3 text-text-secondary" aria-hidden />
                        </DropdownTrigger>
                        <DropdownPopover aria-label="Export employee records" placement="bottom end" className="w-60">
                            <DropdownItem
                                onSelect={() => {
                                    setExportMenuOpen(false);
                                    window.location.href = route('export.employees', {
                                        search,
                                        department_id: departmentId,
                                        work_place: workPlace,
                                        position,
                                    });
                                }}
                            >
                                <RiDownloadLine className="w-3.5 h-3.5 text-primary" aria-hidden />
                                <span>Export Filtered View (Excel)</span>
                            </DropdownItem>
                            <DropdownItem
                                onSelect={() => {
                                    setExportMenuOpen(false);
                                    window.location.href = route('export.employees');
                                }}
                            >
                                <RiCheckboxCircleLine className="w-3.5 h-3.5 text-primary" aria-hidden />
                                <span>Export Active Roster (Excel)</span>
                            </DropdownItem>
                            <DropdownDivider />
                            <DropdownItem
                                onSelect={() => {
                                    setExportMenuOpen(false);
                                    window.location.href = route('import.template');
                                }}
                            >
                                <RiFileExcelLine className="w-3.5 h-3.5 text-primary" aria-hidden />
                                <span>Blank Excel Template</span>
                            </DropdownItem>
                        </DropdownPopover>
                    </Dropdown>

                    {/* Excel Master Sync */}
                    <Button
                        type="button"
                        onClick={() => setShowImportModal(true)}
                        variant="secondary"
                        size="small"
                        leadingIcon={RiFileExcelLine}
                    >
                        Excel Sync
                    </Button>

                    {/* Table / Grid Mode Switcher */}
                    <ViewToggle value={viewMode} onChange={setViewMode} />
                </div>
            </div>

            {/* Unified Filter Bar (No heavy cards; clean single-tier command strip) */}
            <div data-tour="filters-bar" className="mb-4 space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                    {/* Instant Search with Keyboard Shortcut Indicator */}
                    <div ref={searchWrapperRef} className="relative flex-1 min-w-[240px] max-w-md flex items-center gap-1.5">
                        <Input
                            aria-label="Search employees"
                            placeholder="Search name, file no, phone, TIN, POESSA..."
                            value={search}
                            onChange={(val) => {
                                setSearch(val);
                                debouncedFilter({ search: val });
                            }}
                            leadingIcon={RiSearchLine}
                            className="flex-1"
                            fieldClassName="h-9 rounded-lg"
                        />
                        {search ? (
                            <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                iconOnly
                                leadingIcon={RiCloseLine}
                                aria-label="Clear search"
                                title="Clear search"
                                onClick={() => {
                                    setSearch('');
                                    debouncedFilter({ search: '' });
                                }}
                            />
                        ) : (
                            <kbd className="hidden sm:inline-flex text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted border border-border text-muted-foreground select-none pointer-events-none">
                                /
                            </kbd>
                        )}
                    </div>

                    {/* Department Dropdown */}
                    <div className="w-44 sm:w-48">
                        <Select
                            aria-label="Filter by department"
                            selectedKey={departmentId.length === 1 ? departmentId[0] : departmentId.length > 1 ? '__multi__' : '__all__'}
                            onSelectionChange={(key) => {
                                const v = key == null ? '__all__' : String(key);
                                if (v === '__multi__') return;
                                const next = v === '__all__' ? [] : [v];
                                handleFilterUpdate({ department_id: next });
                            }}
                            triggerClassName="h-9 rounded-lg text-xs"
                        >
                            <SelectItem id="__all__">All Departments ({departments.length})</SelectItem>
                            {departmentId.length > 1 ? (
                                <SelectItem id="__multi__">{departmentId.length} Depts Selected</SelectItem>
                            ) : null}
                            {departments.map((d) => (
                                <SelectItem key={d.id} id={String(d.id)}>{d.name}</SelectItem>
                            ))}
                        </Select>
                    </div>

                    {/* Workplace Dropdown */}
                    <div className="w-40 sm:w-44">
                        <Select
                            aria-label="Filter by workplace"
                            selectedKey={workPlace.length === 1 ? workPlace[0] : workPlace.length > 1 ? '__multi__' : '__all__'}
                            onSelectionChange={(key) => {
                                const v = key == null ? '__all__' : String(key);
                                if (v === '__multi__') return;
                                const next = v === '__all__' ? [] : [v];
                                handleFilterUpdate({ work_place: next });
                            }}
                            triggerClassName="h-9 rounded-lg text-xs"
                        >
                            <SelectItem id="__all__">
                                All Workplaces ({workplaces.length > 0 ? workplaces.length : 'All'})
                            </SelectItem>
                            {workPlace.length > 1 ? (
                                <SelectItem id="__multi__">{workPlace.length} Sites Selected</SelectItem>
                            ) : null}
                            <SelectItem id="Head Office">Head Office (H.O)</SelectItem>
                            <SelectItem id="Project">All Project Sites</SelectItem>
                            {Array.from(new Set(workplaces))
                                .filter((w) => w && w !== 'H.O' && w !== 'Head Office' && w !== 'Project')
                                .map((w) => (
                                    <SelectItem key={w} id={w}>{w}</SelectItem>
                                ))}
                        </Select>
                    </div>

                    {/* Active Filters Clear Shortcut */}
                    {activeFilterCount > 0 && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="small"
                            onClick={resetAllFilters}
                            className="text-xs text-muted-foreground hover:text-foreground"
                        >
                            Reset filters
                        </Button>
                    )}
                </div>

                {/* Active Filter Chips */}
                {(departmentId.length > 0 || workPlace.length > 0 || position.length > 0) && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
                        <span className="text-xs font-medium text-muted-foreground">Filtered by:</span>
                        {departmentId.length > 0 && (
                            <Chip variant="caption" color="neutral" className="gap-1 pr-1">
                                <span>
                                    Department: {departmentId.length === 1 ? departments.find(d => String(d.id) === departmentId[0])?.name : `${departmentId.length} selected`}
                                </span>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    iconOnly
                                    leadingIcon={RiCloseLine}
                                    aria-label="Clear department filter"
                                    onClick={() => handleFilterUpdate({ department_id: [] })}
                                    className="size-4 p-0"
                                />
                            </Chip>
                        )}
                        {workPlace.length > 0 && (
                            <Chip variant="caption" color="neutral" className="gap-1 pr-1">
                                <span>Workplace: {workPlace.join(', ')}</span>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    iconOnly
                                    leadingIcon={RiCloseLine}
                                    aria-label="Clear workplace filter"
                                    onClick={() => handleFilterUpdate({ work_place: [] })}
                                    className="size-4 p-0"
                                />
                            </Chip>
                        )}
                        {position.length > 0 && (
                            <Chip variant="caption" color="neutral" className="gap-1 pr-1">
                                <span>Position: {position.length} selected</span>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    iconOnly
                                    leadingIcon={RiCloseLine}
                                    aria-label="Clear position filter"
                                    onClick={() => handleFilterUpdate({ position: [] })}
                                    className="size-4 p-0"
                                />
                            </Chip>
                        )}
                    </div>
                )}
            </div>

            {/* High-Scannability Master Data Table */}
            <BoardCard data-tour="data-table" className="border-border bg-card shadow-xs rounded-xl overflow-hidden">
                {viewMode === 'table' ? (
                    <BoardDataTable
                        data={employees.data}
                        columns={columns}
                        ariaLabel="Staff directory"
                        size="sm"
                        getRowId={(emp) => String(emp.id)}
                        onRowClick={(emp) => router.visit(route('employees.show', emp.id))}
                        rowClassName={(row) =>
                            [
                                'group cursor-pointer transition-colors',
                                row.original.status === 'Separated' ? 'opacity-60 bg-muted/10' : '',
                                isSelected(row.original.id) ? 'bg-primary/5' : '',
                            ]
                                .filter(Boolean)
                                .join(' ')
                        }
                        emptyMessage={
                            <div className="flex flex-col items-center gap-3 py-10">
                                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                                    <RiSearchLine className="w-6 h-6" />
                                </div>
                                <h4 className="text-sm font-semibold text-foreground">No personnel records match filters</h4>
                                <p className="text-xs text-muted-foreground max-w-xs text-center">
                                    Try broadening your search keywords or resetting specific filters.
                                </p>
                                <Button
                                    size="small"
                                    variant="secondary"
                                    onClick={resetAllFilters}
                                >
                                    Reset all filters
                                </Button>
                            </div>
                        }
                    />
                ) : (
                    /* Grid Card View */
                    <div className="grid grid-cols-1 gap-3.5 p-4 sm:grid-cols-2 xl:grid-cols-3">
                        {employees.data.length === 0 ? (
                            <div className="col-span-full py-16 flex flex-col items-center gap-3">
                                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                                    <RiSearchLine className="w-6 h-6" />
                                </div>
                                <h4 className="text-sm font-semibold text-foreground">No personnel records match filters</h4>
                                <p className="text-xs text-muted-foreground max-w-xs text-center">
                                    Try broadening your search keywords or resetting specific filters.
                                </p>
                                <Button
                                    size="small"
                                    variant="secondary"
                                    onClick={resetAllFilters}
                                >
                                    Reset all filters
                                </Button>
                            </div>
                        ) : (
                            employees.data.map((emp) => (
                                <div
                                    key={emp.id}
                                    onClick={() => router.visit(route('employees.show', emp.id))}
                                    className="rounded-xl border border-border bg-card p-5 transition-all hover:shadow-md hover:border-primary/40 cursor-pointer flex flex-col justify-between"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-3 mb-3">
                                            <div className="flex items-center gap-2.5">
                                                <EmployeeAvatar name={emp.full_name} src={emp.profile_photo_url} size="md" />
                                                <div>
                                                    <h4 className="text-xs font-semibold text-foreground leading-tight">{emp.full_name}</h4>
                                                    <span className="font-mono text-[11px] font-medium text-primary">{emp.file_no} &bull; {emp.gender}</span>
                                                </div>
                                            </div>
                                            <StatusChip status={emp.status} />
                                        </div>

                                        <div className="space-y-1 text-xs text-muted-foreground pt-1">
                                            <p className="font-medium text-foreground truncate">{emp.position}</p>
                                            <p className="truncate text-[11px]">{emp.department?.name || 'General Operations'}</p>
                                            <div className="flex items-center gap-3 pt-2 text-[11px]">
                                                <span className="inline-flex items-center gap-1">
                                                    <RiMapPinLine className="w-3 h-3" />
                                                    {emp.work_place}
                                                </span>
                                                <span className="inline-flex items-center gap-1 font-mono">
                                                    <RiCalendarLine className="w-3 h-3" />
                                                    {emp.employment_date_ec} E.C.
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
                                        <span className="font-mono text-xs font-semibold text-foreground">
                                            {formatCurrency(emp.current_salary?.total_salary || emp.current_salary?.basic_salary)}
                                        </span>
                                        <Link
                                            href={route('employees.show', emp.id)}
                                            onClick={(e) => e.stopPropagation()}
                                            className="text-xs font-medium text-primary inline-flex items-center gap-1 hover:underline cursor-pointer"
                                        >
                                            <span>View Profile</span>
                                            <RiArrowRightUpLine className="w-3.5 h-3.5" />
                                        </Link>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {/* Streamlined Pagination Footer */}
                {employees.last_page > 1 && (
                    <div className="px-4 py-3 border-t border-border/80 bg-muted/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                            <span>Showing</span>
                            <strong className="text-foreground font-semibold">{employees.from || 0}</strong>
                            <span>to</span>
                            <strong className="text-foreground font-semibold">{employees.to || 0}</strong>
                            <span>of</span>
                            <strong className="text-foreground font-semibold">{employees.total}</strong>
                            <span>records</span>
                        </div>

                        {/* Pagination Links */}
                        <div className="flex items-center gap-1">
                            {employees.links.map((link, idx) => {
                                const isPrev = link.label.includes('Previous') || link.label.includes('&laquo;');
                                const isNext = link.label.includes('Next') || link.label.includes('&raquo;');
                                const isDots = link.label === '...';

                                if (isDots) {
                                    return (
                                        <span key={idx} className="w-8 h-8 flex items-center justify-center text-xs text-muted-foreground">
                                            ...
                                        </span>
                                    );
                                }

                                return (
                                    <Link
                                        key={idx}
                                        href={link.url || '#'}
                                        preserveState
                                        className={`h-8 px-2.5 flex items-center justify-center rounded-lg text-xs font-medium transition-colors ${
                                            link.active
                                                ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                                                : link.url
                                                    ? 'bg-card text-foreground border border-border hover:bg-muted'
                                                    : 'text-muted-foreground/40 cursor-not-allowed pointer-events-none'
                                        }`}
                                    >
                                        {isPrev ? 'Prev' : isNext ? 'Next' : link.label}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                )}
            </BoardCard>

            {/* Excel Sync & Ingestion Modal */}
            <Modal isOpen={showImportModal} onOpenChange={setShowImportModal} size="xl" className="max-h-[90vh]">
                <ModalHeader
                    title="Excel Master List Sync & Ingestion"
                    description="Ingest or update staff records directly from official master spreadsheet with automated column mapping."
                    icon={RiFileExcelLine}
                />

                <ModalBody className="space-y-4">
                    {!previewData ? (
                        <div className="space-y-4">
                            <div className="border-2 border-dashed border-input bg-muted/20 rounded-xl p-6 text-center hover:border-primary transition-colors">
                                <RiUploadCloud2Line className="w-10 h-10 text-primary mx-auto mb-2" />
                                <p className="text-xs font-semibold text-foreground mb-1">
                                    Select an Excel (.xlsx, .xls) or CSV spreadsheet file
                                </p>
                                <p className="text-[11px] text-muted-foreground mb-4">
                                    Accepts 2019/2025 E.C. Master List formats with column mapping.
                                </p>
                                <input
                                    ref={importFileInputRef}
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    className="sr-only"
                                    onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                                />
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="small"
                                    leadingIcon={RiUploadCloud2Line}
                                    onClick={() => importFileInputRef.current?.click()}
                                >
                                    {importFile ? 'Change Spreadsheet' : 'Choose Spreadsheet'}
                                </Button>
                                {importFile && (
                                    <p className="mt-3 text-xs font-semibold text-primary">
                                        Selected: {importFile.name} ({(importFile.size / 1024).toFixed(1)} KB)
                                    </p>
                                )}
                            </div>

                            {importError && (
                                <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-xs text-destructive">
                                    {importError}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {/* Summary Stats */}
                            <div className="grid grid-cols-4 gap-2 text-center">
                                <div className="p-2.5 bg-muted/40 border border-border rounded-lg">
                                    <p className="text-[10px] font-semibold uppercase text-muted-foreground">Scanned</p>
                                    <p className="text-xl font-bold text-foreground">{previewData.summary.total_scanned}</p>
                                </div>
                                <div className="p-2.5 bg-muted/40 border border-border rounded-lg">
                                    <p className="text-[10px] font-semibold uppercase text-muted-foreground">New Staff</p>
                                    <p className="text-xl font-bold text-primary">{previewData.summary.new_count}</p>
                                </div>
                                <div className="p-2.5 bg-muted/40 border border-border rounded-lg">
                                    <p className="text-[10px] font-semibold uppercase text-muted-foreground">Updates</p>
                                    <p className="text-xl font-bold text-foreground">{previewData.summary.update_count}</p>
                                </div>
                                <div className={`p-2.5 border rounded-lg ${previewData.summary.error_count > 0 ? 'bg-destructive/10 border-destructive/20' : 'bg-muted/40 border-border'}`}>
                                    <p className="text-[10px] font-semibold uppercase text-destructive">Errors</p>
                                    <p className={`text-xl font-bold ${previewData.summary.error_count > 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
                                        {previewData.summary.error_count}
                                    </p>
                                </div>
                            </div>

                            {/* Preview Samples Table */}
                            <div className="border border-border rounded-lg overflow-hidden max-h-56 overflow-y-auto">
                                <Table aria-label="Import preview samples" size="sm" selectionMode="none">
                                    <TableHeader>
                                        <TableColumn isRowHeader>File no</TableColumn>
                                        <TableColumn isRowHeader={false}>Full name</TableColumn>
                                        <TableColumn isRowHeader={false}>Department</TableColumn>
                                        <TableColumn isRowHeader={false}>Position</TableColumn>
                                        <TableColumn isRowHeader={false} className="text-right">Salary</TableColumn>
                                    </TableHeader>
                                    <TableBody>
                                        {previewData.all_valid_payload.slice(0, 8).map((r: any, i: number) => (
                                            <TableRow key={i} id={String(i)}>
                                                <TableCell className="font-mono font-semibold text-primary">{r.file_no}</TableCell>
                                                <TableCell className="font-medium text-foreground">{r.full_name}</TableCell>
                                                <TableCell className="text-foreground/80">{r.department_name}</TableCell>
                                                <TableCell className="text-muted-foreground">{r.position}</TableCell>
                                                <TableCell className="font-mono font-semibold text-foreground text-right">{formatCurrency(r.basic_salary)}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    )}
                </ModalBody>

                <ModalFooter className="border-t border-border pt-3 sm:justify-between">
                    {!previewData ? (
                        <>
                            <a
                                href={route('import.template')}
                                className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
                            >
                                <RiDownloadLine className="w-3.5 h-3.5" />
                                Download Sample Template
                            </a>
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="small"
                                    onClick={() => setShowImportModal(false)}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="button"
                                    size="small"
                                    disabled={!importFile || isUploading}
                                    onClick={handleUploadPreview}
                                    leadingIcon={isUploading ? RiLoader4Line : RiCheckboxCircleLine}
                                >
                                    {isUploading ? 'Validating...' : 'Upload & Preview'}
                                </Button>
                            </div>
                        </>
                    ) : (
                        <>
                            <Button
                                type="button"
                                variant="secondary"
                                size="small"
                                onClick={() => setPreviewData(null)}
                            >
                                Re-upload File
                            </Button>
                            <Button
                                type="button"
                                size="small"
                                onClick={handleExecuteImport}
                                leadingIcon={RiCheckboxCircleLine}
                            >
                                Confirm &amp; Sync {previewData.all_valid_payload.length} Records
                            </Button>
                        </>
                    )}
                </ModalFooter>
            </Modal>

            {/* Bottom Multi-Select Floating Command Bar */}
            {selectedIds.size > 0 && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-zinc-950 dark:bg-zinc-900 text-white px-5 py-2.5 rounded-full shadow-2xl border border-white/10 flex items-center gap-4 transition-all duration-200">
                    <span className="text-xs font-medium">
                        <strong className="text-white font-semibold">{selectedIds.size}</strong> staff selected
                    </span>
                    <div className="h-3.5 w-px bg-white/20" />
                    <a
                        href={route('export.employees', {
                            ids: Array.from(selectedIds).join(','),
                        })}
                        onClick={() => {
                            toast.success(`Exporting ${selectedIds.size} selected employee records...`);
                        }}
                        className="text-xs font-medium text-zinc-300 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <RiDownloadLine className="w-3.5 h-3.5" />
                        <span>Export Excel</span>
                    </a>
                    <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => setSelectedIds(new Set())}
                        className="text-zinc-300 hover:text-white hover:bg-white/10 ml-1"
                    >
                        Clear
                    </Button>
                </div>
            )}

            {/* Interactive Element-Spotlight Joyride Tour */}
            <InteractiveTour
                steps={staffDirectoryTourSteps}
                isOpen={isTourOpen}
                onClose={() => setIsTourOpen(false)}
                tourTitle="Staff directory tour"
            />
        </AuthenticatedLayout>
    );
}
