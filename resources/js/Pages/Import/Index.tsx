import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePageTour } from '@/Components/TourProvider';
import { Button, ButtonLink } from '@/Components/boardui/components/base/buttons/button';
import {
    BoardCard,
    BoardCardContent,
    BoardCardHeader,
    BoardCardTitle,
} from '@/Components/board';
import { Chip } from '@/Components/boardui/components/base/badges/chip';
import {
    Table,
    TableBody,
    TableCell,
    TableColumn,
    TableHeader,
    TableRow,
} from '@/Components/boardui/components/base/table/table';
import {
    RiUploadCloud2Line,
    RiDownloadLine,
    RiFileExcelLine,
    RiCheckboxCircleLine,
    RiAlertLine,
    RiRefreshLine,
    RiGroupLine,
    RiShieldCheckLine,
    RiArrowRightLine,
    RiFileTextLine,
    RiHistoryLine,
} from '@remixicon/react';

interface Props {
    stats: {
        total_employees: number;
        permanent_count: number;
        contract_count: number;
        probation_count: number;
    };
    recentImports: {
        id: number;
        action: string;
        created_at: string;
        user?: { name: string };
        ip_address: string;
    }[];
}

interface PreviewSummary {
    total_scanned: number;
    new_count: number;
    update_count: number;
    error_count: number;
}

interface RecordItem {
    row: number;
    file_no: string;
    full_name: string;
    department_name: string;
    position: string;
    work_place: string;
    gender: string;
    basic_salary: number;
    employment_date: string;
    employment_date_ec: string;
    errors?: string[];
}

export default function Index({ stats, recentImports }: Props) {
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [committing, setCommitting] = useState(false);
    const [previewData, setPreviewData] = useState<{
        summary: PreviewSummary;
        new_records: RecordItem[];
        update_records: RecordItem[];
        error_records: RecordItem[];
        all_valid_payload: any[];
    } | null>(null);
    const [activeTab, setActiveTab] = useState<'new' | 'update' | 'errors'>('new');
    const [uploadError, setUploadError] = useState<string | null>(null);

    usePageTour('import.index', {
        filterStep: (step) =>
            step.id === 'import-preview' ? Boolean(previewData) : true,
    });

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setUploadError(null);
            setPreviewData(null);
        }
    };

    const runSimulation = async () => {
        if (!file) return;
        setLoading(true);
        setUploadError(null);

        const formData = new FormData();
        formData.append('file', file);

        try {
            const token = (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content;
            const res = await fetch(route('import.preview'), {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': token || '',
                    'Accept': 'application/json',
                },
                body: formData,
            });

            if (!res.ok) {
                const errJson = await res.json();
                throw new Error(errJson.message || 'Validation failed. Please verify spreadsheet structure.');
            }

            const data = await res.json();
            setPreviewData(data);
            if (data.summary.new_count > 0) setActiveTab('new');
            else if (data.summary.update_count > 0) setActiveTab('update');
            else setActiveTab('errors');
        } catch (err: any) {
            setUploadError(err.message || 'An error occurred while inspecting the spreadsheet.');
        } finally {
            setLoading(false);
        }
    };

    const handleCommit = () => {
        if (!previewData || previewData.all_valid_payload.length === 0) return;
        setCommitting(true);
        router.post(route('import.execute'), {
            records: previewData.all_valid_payload,
        }, {
            onFinish: () => setCommitting(false),
        });
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-ET', {
            style: 'currency',
            currency: 'ETB',
            maximumFractionDigits: 0,
        }).format(amount);
    };

    const previewRecords: RecordItem[] = !previewData
        ? []
        : activeTab === 'new'
            ? previewData.new_records
            : activeTab === 'update'
                ? previewData.update_records
                : previewData.error_records;

    return (
        <AuthenticatedLayout
            title="Bulk Excel Import & Reconciliation Center"
            subtitle="Ingest, validate, dry-run simulate, and synchronize staff master spreadsheets against the central database."
        >
            <Head title="Excel Ingestion & Export - Elhadar Engineering HRMS" />

            {/* Top Operational Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <BoardCard className="border-border bg-card shadow-xs">
                    <BoardCardContent className="p-4 pt-4 flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Active Database Roster</p>
                            <p className="text-2xl font-bold text-foreground mt-0.5">{stats.total_employees}</p>
                        </div>
                        <div className="w-10 h-10 rounded-xs bg-muted/40 text-primary flex items-center justify-center font-bold">
                            <RiGroupLine className="w-5 h-5" />
                        </div>
                    </BoardCardContent>
                </BoardCard>

                <BoardCard className="border-border bg-card shadow-xs">
                    <BoardCardContent className="p-4 pt-4 flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Permanent Personnel</p>
                            <p className="text-2xl font-bold text-foreground mt-0.5">{stats.permanent_count}</p>
                        </div>
                        <div className="w-10 h-10 rounded-xs bg-muted/40 text-primary flex items-center justify-center font-bold">
                            <RiShieldCheckLine className="w-5 h-5" />
                        </div>
                    </BoardCardContent>
                </BoardCard>

                <BoardCard className="border-border bg-card shadow-xs">
                    <BoardCardContent className="p-4 pt-4 flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Project Contracts</p>
                            <p className="text-2xl font-bold text-foreground mt-0.5">{stats.contract_count}</p>
                        </div>
                        <div className="w-10 h-10 rounded-xs bg-muted/40 text-primary flex items-center justify-center font-bold">
                            <RiFileExcelLine className="w-5 h-5" />
                        </div>
                    </BoardCardContent>
                </BoardCard>

                <BoardCard className="border-border bg-card shadow-xs">
                    <BoardCardContent className="p-4 pt-4 flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Under Probation</p>
                            <p className="text-2xl font-bold text-foreground mt-0.5">{stats.probation_count}</p>
                        </div>
                        <div className="w-10 h-10 rounded-xs bg-[#e8f3ff] text-foreground flex items-center justify-center font-bold">
                            <RiRefreshLine className="w-5 h-5" />
                        </div>
                    </BoardCardContent>
                </BoardCard>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                {/* Upload & Dry-Run Simulator Card */}
                <BoardCard data-tour="import-engine-card" className="lg:col-span-2 border-border bg-card shadow-xs min-w-0">
                    <BoardCardHeader className="border-b border-border/60 pb-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <BoardCardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                                    <RiUploadCloud2Line className="w-4 h-4 text-primary" />
                                    Spreadsheet Ingestion Engine
                                </BoardCardTitle>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Upload `.xlsx`, `.xls`, or `.csv` files. Runs a dry-run check before database write.
                                </p>
                            </div>
                            <ButtonLink
                                data-tour="import-template-btn"
                                href={route('import.template')}
                                download
                                variant="secondary"
                                size="small"
                                leadingIcon={RiDownloadLine}
                                className="text-xs gap-1.5 rounded-xs border-border"
                            >
                                <span>Download Template</span>
                            </ButtonLink>
                        </div>
                    </BoardCardHeader>
                    <BoardCardContent className="p-6 pt-6">
                        <div className="border-2 border-dashed border-border hover:border-[#0066cc] rounded-xs p-6 text-center transition-colors bg-muted/40">
                            <RiFileExcelLine className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                            <p className="text-sm font-semibold text-foreground mb-1">
                                {file ? file.name : 'Select or drop HR Excel Master List here'}
                            </p>
                            <p className="text-xs text-muted-foreground mb-4">
                                Supports multi-sheet Elhadar HR formats. Max file size: 10MB.
                            </p>
                            <label className="inline-block">
                                <input
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    onChange={handleFileChange}
                                    className="hidden"
                                />
                                <span className="inline-flex items-center gap-2 px-4 py-2 border border-border bg-card hover:bg-muted text-foreground text-xs font-semibold rounded-lg cursor-pointer shadow-xs transition-colors">
                                    <RiUploadCloud2Line className="w-3.5 h-3.5 text-primary" />
                                    Choose Spreadsheet File
                                </span>
                            </label>
                        </div>

                        {uploadError && (
                            <div className="mt-4 p-3 bg-[#fdf2f2] border border-[#f8b4b4] rounded-xs text-xs text-[#de2828] flex items-center gap-2">
                                <RiAlertLine className="w-4 h-4 shrink-0" />
                                <span>{uploadError}</span>
                            </div>
                        )}

                        <div className="mt-4 flex items-center justify-between pt-4 border-t border-border/60">
                            <span className="text-xs text-muted-foreground">
                                {file ? `Selected file size: ${(file.size / 1024).toFixed(1)} KB` : 'No file selected yet.'}
                            </span>
                            <Button
                                onClick={runSimulation}
                                disabled={!file || loading}
                                variant="primary"
                                size="small"
                                leadingIcon={loading ? RiRefreshLine : RiCheckboxCircleLine}
                                className="shadow-xs text-xs font-semibold rounded-xs gap-1.5"
                            >
                                <span>{loading ? 'Analyzing Rows...' : 'Run Dry-Run Simulation'}</span>
                            </Button>
                        </div>
                    </BoardCardContent>
                </BoardCard>

                {/* Instant Roster Export Center */}
                <BoardCard data-tour="import-export-center" className="border-border bg-card shadow-xs">
                    <BoardCardHeader className="border-b border-border/60 pb-4">
                        <BoardCardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                            <RiDownloadLine className="w-4 h-4 text-primary" />
                            Roster Export Center
                        </BoardCardTitle>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            Download real-time formatted Excel (.xlsx) workbooks.
                        </p>
                    </BoardCardHeader>
                    <BoardCardContent className="p-4 pt-4 space-y-3">
                        <div className="p-3 border border-border rounded-xs hover:border-[#0066cc] transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-muted/40">
                            <div>
                                <p className="text-xs font-bold text-foreground">Complete Staff Master</p>
                                <p className="text-[11px] text-muted-foreground">All {stats.total_employees} active &amp; historical staff</p>
                            </div>
                            <ButtonLink
                                href={route('export.employees')}
                                download
                                size="small"
                                variant="secondary"
                                leadingIcon={RiDownloadLine}
                                className="text-xs font-semibold gap-1 rounded-xs"
                            >
                                Export
                            </ButtonLink>
                        </div>

                        <div className="p-3 border border-border rounded-xs hover:border-[#0066cc] transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-muted/40">
                            <div>
                                <p className="text-xs font-bold text-foreground">Permanent Personnel</p>
                                <p className="text-[11px] text-muted-foreground">{stats.permanent_count} confirmed permanent profiles</p>
                            </div>
                            <ButtonLink
                                href={`${route('export.employees')}?status=Permanent`}
                                download
                                size="small"
                                variant="secondary"
                                leadingIcon={RiDownloadLine}
                                className="text-xs font-semibold gap-1 rounded-xs"
                            >
                                Export
                            </ButtonLink>
                        </div>

                        <div className="p-3 border border-border rounded-xs hover:border-[#0066cc] transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-muted/40">
                            <div>
                                <p className="text-xs font-bold text-foreground">Regional Project Sites</p>
                                <p className="text-[11px] text-muted-foreground">Site engineers, surveyors &amp; foremen</p>
                            </div>
                            <ButtonLink
                                href={`${route('export.employees')}?work_place=Project`}
                                download
                                size="small"
                                variant="secondary"
                                leadingIcon={RiDownloadLine}
                                className="text-xs font-semibold gap-1 rounded-xs"
                            >
                                Export
                            </ButtonLink>
                        </div>

                        <div className="p-3 border border-border rounded-xs hover:border-[#0066cc] transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-muted/40">
                            <div>
                                <p className="text-xs font-bold text-foreground">Addis Ababa Head Office</p>
                                <p className="text-[11px] text-muted-foreground">Corporate executive &amp; admin staff</p>
                            </div>
                            <ButtonLink
                                href={`${route('export.employees')}?work_place=Head+Office`}
                                download
                                size="small"
                                variant="secondary"
                                leadingIcon={RiDownloadLine}
                                className="text-xs font-semibold gap-1 rounded-xs"
                            >
                                Export
                            </ButtonLink>
                        </div>
                    </BoardCardContent>
                </BoardCard>
            </div>

            {/* Dry-Run Simulation Results Panel */}
            {previewData && (
                <div data-tour="import-preview-panel" className="space-y-4 mb-8">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 bg-muted/40 border border-[#0066cc]/30 rounded-xs">
                        <div>
                            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                                <RiCheckboxCircleLine className="w-5 h-5 text-primary" />
                                Simulation Analysis Completed
                            </h3>
                            <p className="text-xs text-foreground/80 mt-0.5">
                                Scanned {previewData.summary.total_scanned} candidate rows. Ready to execute database synchronization.
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            <Button
                                onClick={handleCommit}
                                disabled={committing || previewData.all_valid_payload.length === 0}
                                variant="primary"
                                size="small"
                                leadingIcon={committing ? RiRefreshLine : RiArrowRightLine}
                                className="shadow-xs font-bold text-xs gap-2 rounded-xs shadow-sm"
                            >
                                <span>
                                    {committing
                                        ? 'Writing to Database...'
                                        : `Commit Ingestion (${previewData.all_valid_payload.length} Records)`}
                                </span>
                            </Button>
                        </div>
                    </div>

                    {/* Simulation Metrics Bar */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                        <button
                            onClick={() => setActiveTab('new')}
                            className={`p-3 border rounded-lg text-left transition-colors ${
                                activeTab === 'new'
                                    ? 'border-primary bg-primary/10'
                                    : 'border-border bg-card hover:bg-muted/40'
                            }`}
                        >
                            <p className="text-[11px] font-bold uppercase tracking-wider text-primary">New Personnel (Insert)</p>
                            <p className="text-2xl font-bold text-foreground mt-0.5">{previewData.summary.new_count}</p>
                        </button>

                        <button
                            onClick={() => setActiveTab('update')}
                            className={`p-3 border rounded-lg text-left transition-colors ${
                                activeTab === 'update'
                                    ? 'border-blue-500 bg-blue-500/10'
                                    : 'border-border bg-card hover:bg-muted/40'
                            }`}
                        >
                            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Existing Profiles (Update)</p>
                            <p className="text-2xl font-bold text-foreground mt-0.5">{previewData.summary.update_count}</p>
                        </button>

                        <button
                            onClick={() => setActiveTab('errors')}
                            className={`p-3 border rounded-lg text-left transition-colors ${
                                activeTab === 'errors'
                                    ? 'border-destructive bg-destructive/10'
                                    : 'border-border bg-card hover:bg-muted/40'
                            }`}
                        >
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#de2828]">Validation Warnings</p>
                            <p className="text-2xl font-bold text-foreground mt-0.5">{previewData.summary.error_count}</p>
                        </button>
                    </div>

                    {/* Simulation Preview Table */}
                    <BoardCard className="border-border bg-card shadow-xs">
                        <BoardCardHeader className="border-b border-border/60 py-3 px-4">
                            <BoardCardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                {activeTab === 'new' && 'Preview: New Personnel Records Ready for Insertion'}
                                {activeTab === 'update' && 'Preview: Existing Profiles to be Synchronized'}
                                {activeTab === 'errors' && 'Validation Exceptions & Rejected Rows'}
                            </BoardCardTitle>
                        </BoardCardHeader>
                        <BoardCardContent className="p-0 pt-0">
                            <div className="overflow-x-auto">
                                <Table aria-label="Import preview records">
                                    <TableHeader className="bg-muted/40">
                                        <TableColumn isRowHeader className="text-xs font-bold text-foreground">Row</TableColumn>
                                        <TableColumn className="text-xs font-bold text-foreground">File no</TableColumn>
                                        <TableColumn className="text-xs font-bold text-foreground">Full name</TableColumn>
                                        <TableColumn className="text-xs font-bold text-foreground">Department</TableColumn>
                                        <TableColumn className="text-xs font-bold text-foreground">Position</TableColumn>
                                        <TableColumn className="text-xs font-bold text-foreground">Work site</TableColumn>
                                        <TableColumn className="text-xs font-bold text-foreground">Basic salary</TableColumn>
                                        <TableColumn className="text-xs font-bold text-foreground">Status / note</TableColumn>
                                    </TableHeader>
                                    <TableBody
                                        renderEmptyState={() => (
                                            <div className="py-6 text-center text-xs text-muted-foreground">
                                                No records to display.
                                            </div>
                                        )}
                                    >
                                        {previewRecords.map((r) => (
                                            <TableRow
                                                key={`${activeTab}-${r.file_no || 'row'}-${r.row}`}
                                                className={activeTab === 'errors' ? 'bg-[#fdf2f2]/30' : undefined}
                                            >
                                                <TableCell className="text-xs text-muted-foreground">#{r.row}</TableCell>
                                                <TableCell
                                                    className={
                                                        activeTab === 'errors'
                                                            ? 'text-xs font-bold text-[#de2828]'
                                                            : 'text-xs font-bold text-foreground'
                                                    }
                                                >
                                                    {activeTab === 'errors' ? (r.file_no || 'MISSING') : r.file_no}
                                                </TableCell>
                                                <TableCell
                                                    className={
                                                        activeTab === 'errors'
                                                            ? 'text-xs font-medium text-[#de2828]'
                                                            : 'text-xs font-medium text-foreground'
                                                    }
                                                >
                                                    {activeTab === 'errors' ? (r.full_name || 'MISSING') : r.full_name}
                                                </TableCell>
                                                <TableCell className="text-xs text-foreground/90">{r.department_name}</TableCell>
                                                <TableCell className="text-xs text-foreground/90">{r.position}</TableCell>
                                                <TableCell className="text-xs text-foreground/90">{r.work_place}</TableCell>
                                                <TableCell
                                                    className={
                                                        activeTab === 'errors'
                                                            ? 'text-xs text-foreground/90'
                                                            : 'text-xs font-semibold text-foreground'
                                                    }
                                                >
                                                    {formatCurrency(r.basic_salary)}
                                                </TableCell>
                                                <TableCell>
                                                    {activeTab === 'new' && (
                                                        <Chip variant="caption" color="blue" className="text-[10px]">
                                                            Ready (New)
                                                        </Chip>
                                                    )}
                                                    {activeTab === 'update' && (
                                                        <Chip variant="caption" color="blue" className="text-[10px]">
                                                            Update Match
                                                        </Chip>
                                                    )}
                                                    {activeTab === 'errors' && (
                                                        <Chip variant="caption" color="rose" className="text-[10px]">
                                                            {r.errors?.join(', ') || 'Invalid Row'}
                                                        </Chip>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </BoardCardContent>
                    </BoardCard>
                </div>
            )}

            {/* Historical Import Audit Feed */}
            {recentImports.length > 0 && (
                <BoardCard className="border-border bg-card shadow-xs">
                    <BoardCardHeader className="border-b border-border/60 pb-3">
                        <BoardCardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                            <RiHistoryLine className="w-3.5 h-3.5 text-primary" />
                            Recent Ingestion &amp; Synchronization Audits
                        </BoardCardTitle>
                    </BoardCardHeader>
                    <BoardCardContent className="p-0 pt-0">
                        <Table aria-label="Recent import audits">
                            <TableHeader className="bg-muted/40">
                                <TableColumn isRowHeader className="text-xs font-bold text-foreground">Timestamp</TableColumn>
                                <TableColumn className="text-xs font-bold text-foreground">Action</TableColumn>
                                <TableColumn className="text-xs font-bold text-foreground">Operator</TableColumn>
                                <TableColumn className="text-xs font-bold text-foreground">IP address</TableColumn>
                            </TableHeader>
                            <TableBody
                                renderEmptyState={() => (
                                    <div className="py-6 text-center text-xs text-muted-foreground">
                                        No recent imports.
                                    </div>
                                )}
                            >
                                {recentImports.map((log) => (
                                    <TableRow key={log.id}>
                                        <TableCell className="text-xs text-foreground/90">{new Date(log.created_at).toLocaleString()}</TableCell>
                                        <TableCell>
                                            <Chip variant="caption" color="blue" className="text-[10px]">
                                                {log.action}
                                            </Chip>
                                        </TableCell>
                                        <TableCell className="text-xs font-medium text-foreground">{log.user?.name || 'System Admin'}</TableCell>
                                        <TableCell className="text-xs text-muted-foreground">{log.ip_address}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </BoardCardContent>
                </BoardCard>
            )}
        </AuthenticatedLayout>
    );
}
