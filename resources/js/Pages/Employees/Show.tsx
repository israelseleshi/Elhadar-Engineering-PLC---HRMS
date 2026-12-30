import { useRef, useState, useEffect } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InteractiveTour, { TourStep } from '@/Components/InteractiveTour';
import EmployeeAvatar from '@/Components/EmployeeAvatar';
import ReinstateEmployeeDialog, {
    type DepartmentOption,
    type WorkplaceOption,
} from '@/Components/ReinstateEmployeeDialog';
import AssignedVehicleCard from '@/Components/AssignedVehicleCard';
import type { PageProps } from '@/types';
import { formatEthPhone } from '@/lib/utils';
import {
    BoardCard,
    BoardCardContent,
    BoardCardDescription,
    BoardCardHeader,
    BoardCardTitle,
    BoardLedgerTable,
    BoardSpecTable,
    StatusChip,
    toast,
    type BoardLedgerRow,
} from '@/Components/board';
import { Chip } from '@/Components/boardui/components/base/badges/chip';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Tabs, TabList, Tab, TabPanel } from '@/Components/boardui/components/base/tabs/tabs';
import { AlertDialog } from '@/Components/boardui/components/base/modal/modal';
import {
    RiArrowLeftLine,
    RiBankCardLine,
    RiBuilding2Line,
    RiMapPinLine,
    RiPhoneLine,
    RiShieldCheckLine,
    RiErrorWarningLine,
    RiFileTextLine,
    RiHandHeartLine,
    RiBankLine,
    RiAwardLine,
    RiCheckboxCircleLine,
    RiEditLine,
    RiCameraLine,
    RiDeleteBinLine,
    RiArrowDownSLine,
    RiArrowUpSLine,
    RiFileCopyLine,
    RiCheckLine,
    RiBriefcaseLine,
    RiGraduationCapLine,
    RiLineChartLine,
    RiReceiptLine,
    RiExternalLinkLine,
} from '@remixicon/react';

interface Employee {
    id: number;
    file_no: string;
    employee_id_no?: string;
    full_name: string;
    profile_photo_url?: string | null;
    profile_photo_path?: string | null;
    gender: 'Male' | 'Female';
    education_status?: string;
    institution?: string;
    graduation_year_ec?: string;
    professional_license?: string;
    cost_sharing_status?: string;
    position: string;
    work_place: string;
    age?: number;
    company_experience?: string;
    previous_experience?: string;
    total_experience?: string;
    performance_score_round_1?: string;
    performance_score_round_2?: string;
    disciplinary_action?: string;
    employment_type: string;
    contract_type: string;
    employment_date_ec: string;
    employment_date: string;
    rehire_date_ec?: string | null;
    rehire_date?: string | null;
    department_id?: number | null;
    birth_date_ec?: string;
    birth_date?: string;
    probation_end_date?: string;
    probation_status: string;
    retirement_date?: string;
    status: 'Permanent' | 'Contract' | 'Probation' | 'Separated';
    grade?: string;
    step?: string;
    social_security_no?: string;
    poessa_no?: string;
    psssa_no?: string;
    plate_number?: string;
    marital_status?: string;
    phone?: string;
    email?: string;
    region?: string;
    city?: string;
    sub_city?: string;
    woreda?: string;
    house_no?: string;
    emergency_contact_name?: string;
    emergency_contact_phone?: string;
    emergency_contact_relationship?: string;
    tin_no?: string;
    bank_name?: string;
    bank_account_no?: string;
    remarks?: string;
    department?: { id: number; name: string };
    separation?: {
        id?: number;
        separation_type: string;
        effective_date: string;
        termination_date_ec?: string;
        reason?: string;
        completed_years_service?: number;
        severance_amount?: number;
        leave_payout_amount?: number;
        severance_paid?: boolean;
        reinstated_at?: string | null;
        reinstatement_type?: string | null;
        reinstatement_effective_date?: string | null;
        reinstatement_effective_date_ec?: string | null;
        reinstatement_reason?: string | null;
        reinstated_by?: { id: number; name: string } | null;
    };
    current_salary?: {
        basic_salary: number;
        responsibility_allowance: number;
        project_allowance: number;
        position_allowance: number;
        daily_allowance?: number;
        desert_allowance?: number;
        hardship_allowance: number;
        transport_allowance: number;
        house_allowance: number;
        food_allowance: number;
        mobile_allowance: number;
        fuel_allowance_litres?: number;
        fuel_allowance_amount?: number;
        perdiem?: number;
        monthly_perdiem?: number;
        other_allowance: number;
        total_salary: number;
        taxable_salary: number;
        income_tax: number;
        pension_employee: number;
        pension_company: number;
        total_deductions: number;
        net_salary?: number;
    };
    leave_balances?: {
        leave_year: number;
        annual_entitlement: number;
        remaining_days: number;
    }[];
}

interface Props {
    employee: Employee;
    tenure: {
        years: number;
        months: number;
        days: number;
        formatted: string;
    };
    annualLeaveEntitlement: number;
    retirementInfo?: {
        retirement_date: string;
        days_remaining: number;
        is_near: boolean;
        is_retired?: boolean;
        status_label?: string;
    };
    departments?: DepartmentOption[];
    workplaces?: WorkplaceOption[];
}

const employeeDetailTourSteps: TourStep[] = [
    {
        target: '[data-tour="identity-card"]',
        title: 'Personnel identity',
        content: 'Profile photo, tripartite full name, copyable File No, official department, and workplace deployment.',
        placement: 'right',
    },
    {
        target: '[data-tour="quick-identifiers"]',
        title: 'Quick-copy identifiers',
        content: 'Direct 1-click clipboard copy for CBE bank account, TIN, POESSA pension number, phone, and emergency contact.',
        placement: 'right',
    },
    {
        target: '[data-tour="dossier-tabs"]',
        title: '3 unified workspaces',
        content: 'Access career progression, itemized payroll calculations & deductions, and statutory Proclamation 1156 leave and retirement records.',
        placement: 'bottom',
    },
    {
        target: '[data-tour="dossier-actions"]',
        title: 'Dossier actions',
        content: 'Generate a clean 1-page A4 executive summary slip or modify employee records.',
        placement: 'bottom',
    },
];

export default function Show({
    employee,
    tenure,
    annualLeaveEntitlement,
    retirementInfo,
    departments = [],
    workplaces = [],
}: Props) {
    const { auth } = usePage<PageProps>().props;
    const canReinstate =
        employee.status === 'Separated' &&
        ['HRAdmin', 'SysAdmin'].includes(auth?.user?.role || '');
    const [reinstateOpen, setReinstateOpen] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [deletePhotoOpen, setDeletePhotoOpen] = useState(false);
    const [remarksExpanded, setRemarksExpanded] = useState(Boolean(employee.remarks));
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [isTourOpen, setIsTourOpen] = useState(false);

    useEffect(() => {
        const handleOpenTour = () => setIsTourOpen(true);
        window.addEventListener('open-employee-detail-tour', handleOpenTour);

        if (typeof window !== 'undefined' && window.location.search.includes('tour=true')) {
            setIsTourOpen(true);
        }

        return () => {
            window.removeEventListener('open-employee-detail-tour', handleOpenTour);
        };
    }, []);

    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('photo', file);

        setIsUploading(true);
        router.post(route('employees.photo.store', employee.id), formData, {
            forceFormData: true,
            preserveScroll: true,
            onFinish: () => {
                setIsUploading(false);
                if (fileInputRef.current) fileInputRef.current.value = '';
            },
        });
    };

    const handleDeletePhoto = () => {
        setDeletePhotoOpen(true);
    };

    const confirmDeletePhoto = () => {
        router.delete(route('employees.photo.destroy', employee.id), {
            preserveScroll: true,
            onFinish: () => setDeletePhotoOpen(false),
        });
    };

    const copyToClipboard = (text: string, label: string) => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        setCopiedKey(label);
        toast.success(`Copied ${label} to clipboard`);
        setTimeout(() => setCopiedKey(null), 1800);
    };

    const formatCurrency = (val?: number) => {
        if (!val || val <= 0) return '0.00 ETB';
        return new Intl.NumberFormat('en-ET', {
            style: 'currency',
            currency: 'ETB',
            minimumFractionDigits: 2,
        }).format(val);
    };

    const salary = employee.current_salary;

    const displayCompanyExp = employee.company_experience && !employee.company_experience.startsWith('=') && !employee.company_experience.includes('DATEDIF') && !employee.company_experience.includes('Year,')
        ? employee.company_experience
        : (tenure?.formatted || '—');

    const displayTotalExp = employee.total_experience && !employee.total_experience.startsWith('=') && !employee.total_experience.includes('DATEDIF') && !employee.total_experience.includes('Year,')
        ? employee.total_experience
        : (employee.previous_experience ? `${employee.previous_experience} + ${displayCompanyExp}` : displayCompanyExp);

    const getStatusBadge = (empStatus: string) => {
        switch (empStatus) {
            case 'Permanent':
                return <StatusChip status="Permanent" label="Permanent Staff" />;
            case 'Contract':
                return <StatusChip status="Contract" label="Fixed-Term Contract" />;
            case 'Probation':
                return <StatusChip status="Probation" label="Under Probation" />;
            case 'Separated':
                return <StatusChip status="Separated" label="Separated / Archived" />;
            default:
                return <StatusChip status={empStatus} />;
        }
    };

    const earningRows: BoardLedgerRow[] = [
        {
            id: 'basic',
            label: 'Contractual Basic Salary',
            meta: 'Standard Contract Baseline',
            amount: formatCurrency(salary?.basic_salary),
            emphasize: true,
            tone: 'primary',
        },
        ...(Number(salary?.responsibility_allowance) > 0
            ? [{ id: 'resp', label: 'Responsibility Allowance', meta: 'Executive / Duty Allowance', amount: formatCurrency(salary?.responsibility_allowance) }]
            : []),
        ...(Number(salary?.project_allowance) > 0
            ? [{ id: 'proj', label: 'Project Site Allowance', meta: 'Field Project Deployment', amount: formatCurrency(salary?.project_allowance) }]
            : []),
        ...(Number(salary?.position_allowance) > 0
            ? [{ id: 'pos', label: 'Position / Title Allowance', meta: 'Specialized Position Scope', amount: formatCurrency(salary?.position_allowance) }]
            : []),
        ...(Number(salary?.house_allowance) > 0
            ? [{ id: 'house', label: 'Housing Allowance', meta: 'Residential Facility Subsidy', amount: formatCurrency(salary?.house_allowance) }]
            : []),
        ...(Number(salary?.transport_allowance) > 0
            ? [{ id: 'trans', label: 'Transport Allowance', meta: 'Commute & Travel Subsidy', amount: formatCurrency(salary?.transport_allowance) }]
            : []),
        ...(Number(salary?.hardship_allowance) > 0
            ? [{ id: 'hard', label: 'Hardship Allowance', meta: 'Regional Hardship Factor', amount: formatCurrency(salary?.hardship_allowance) }]
            : []),
        ...(Number(salary?.food_allowance) > 0
            ? [{ id: 'food', label: 'Food Allowance', meta: 'Meal & Subsistence Stipend', amount: formatCurrency(salary?.food_allowance) }]
            : []),
        ...(Number(salary?.mobile_allowance) > 0
            ? [{ id: 'mobile', label: 'Mobile Allowance', meta: 'Airtime & Telecommunication', amount: formatCurrency(salary?.mobile_allowance) }]
            : []),
        ...(Number(salary?.fuel_allowance_amount) > 0
            ? [{
                id: 'fuel',
                label: 'Fuel Allowance',
                meta: `Fuel Consumption ${salary?.fuel_allowance_litres ? `(${salary.fuel_allowance_litres} Litres)` : ''}`,
                amount: formatCurrency(salary?.fuel_allowance_amount),
            }]
            : []),
        ...(Number(salary?.perdiem) > 0
            ? [{ id: 'perdiem', label: 'Field Perdiem', meta: 'Project Site Field Duty', amount: formatCurrency(salary?.perdiem) }]
            : []),
        ...(Number(salary?.other_allowance) > 0
            ? [{ id: 'other', label: 'Other Allowance', meta: 'Miscellaneous Policy', amount: formatCurrency(salary?.other_allowance) }]
            : []),
    ];

    return (
        <AuthenticatedLayout>
            <Head title={`${employee.full_name} (${employee.file_no}) - Personnel Dossier`} />

            {/* Print Stylesheet */}
            <style>{`
                @media print {
                    header, nav, aside, .no-print, button { display: none !important; }
                    body { background: white !important; color: black !important; font-size: 11pt !important; }
                    .print-full { width: 100% !important; max-width: 100% !important; margin: 0 !important; padding: 0 !important; }
                }
            `}</style>

            {/* Top Navigation & Action Strip */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6 no-print">
                <div className="flex items-center gap-3">
                    <Button
                        type="button"
                        variant="secondary"
                        size="small"
                        leadingIcon={RiArrowLeftLine}
                        onClick={() => router.visit(route('employees.index'))}
                    >
                        Back to Directory
                    </Button>
                    <span className="text-sm text-muted-foreground hidden sm:inline">/</span>
                    <span className="text-sm font-medium text-foreground truncate max-w-[240px] hidden sm:inline">
                        {employee.full_name}
                    </span>
                </div>

                <div data-tour="dossier-actions" className="flex items-center gap-2.5 self-end sm:self-auto">
                    {canReinstate && (
                        <Button
                            type="button"
                            size="small"
                            variant="secondary"
                            leadingIcon={RiCheckboxCircleLine}
                            onClick={() => setReinstateOpen(true)}
                            className="border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                        >
                            Reinstate / Rehire
                        </Button>
                    )}
                    <Button
                        type="button"
                        size="small"
                        leadingIcon={RiEditLine}
                        onClick={() => router.visit(route('employees.edit', employee.id))}
                    >
                        Edit Profile
                    </Button>
                </div>
            </div>

            {/* Master-Detail 2-Column Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* =========================================================================
                    LEFT COLUMN (lg:col-span-4): Persistent Identity & Quick-Access Anchor
                   ========================================================================= */}
                <div className="lg:col-span-4 space-y-5">
                    {/* Primary Identity Card */}
                    <BoardCard data-tour="identity-card" className="border-border bg-card shadow-xs rounded-xl p-6 relative overflow-hidden">
                        <div className="flex flex-col items-center text-center">
                            {/* Avatar with Photo Upload / Delete Overlay */}
                            <div className="relative group mb-4">
                                <EmployeeAvatar
                                    name={employee.full_name}
                                    src={employee.profile_photo_url}
                                    size="2xl"
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploading}
                                    title="Upload new portrait photo"
                                    className="absolute inset-0 h-full w-full rounded-full bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white hover:bg-black/65 no-print"
                                >
                                    <RiCameraLine className="w-5 h-5" />
                                    <span className="text-xs font-semibold mt-1">{isUploading ? 'Uploading...' : 'Change'}</span>
                                </Button>
                                {employee.profile_photo_url && (
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="xs"
                                        iconOnly
                                        leadingIcon={RiDeleteBinLine}
                                        onClick={handleDeletePhoto}
                                        aria-label="Remove portrait photo"
                                        title="Remove portrait photo"
                                        className="absolute -bottom-1 -right-1 rounded-full text-destructive no-print"
                                    />
                                )}
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    accept="image/png,image/jpeg,image/webp,image/jpg"
                                    onChange={handlePhotoChange}
                                />
                            </div>

                            {/* Full Name & File No Badge */}
                            <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight leading-snug">
                                {employee.full_name}
                            </h1>
                            <div className="flex items-center gap-2 mt-2 mb-3.5">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="xs"
                                    trailingIcon={copiedKey === 'File No' ? RiCheckLine : RiFileCopyLine}
                                    onClick={() => copyToClipboard(employee.file_no, 'File No')}
                                    title="Click to copy File No"
                                    className="font-mono text-sm font-semibold text-primary bg-primary/10 border-primary/20"
                                >
                                    {employee.file_no}
                                </Button>
                                <span className="text-sm text-muted-foreground">&bull;</span>
                                <span className="text-sm text-muted-foreground font-medium">{employee.gender}</span>
                            </div>

                            {/* Status Badge */}
                            <div className="mb-4 flex flex-wrap items-center justify-center gap-1.5">
                                {getStatusBadge(employee.status)}
                                {employee.rehire_date && employee.status !== 'Separated' && (
                                    <Chip variant="caption" color="blue">
                                        Rehired · {employee.rehire_date}
                                    </Chip>
                                )}
                            </div>

                            {/* Department & Workplace Anchor */}
                            <div className="w-full pt-4 border-t border-border/70 space-y-3 text-sm text-left">
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground flex items-center gap-2">
                                        <RiBuilding2Line className="w-4 h-4 text-muted-foreground shrink-0" /> Department
                                    </span>
                                    <span className="font-semibold text-foreground truncate max-w-[190px] text-right">
                                        {employee.department?.name || 'General Operations'}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground flex items-center gap-2">
                                        <RiBriefcaseLine className="w-4 h-4 text-muted-foreground shrink-0" /> Position
                                    </span>
                                    <span className="font-semibold text-foreground truncate max-w-[190px] text-right">
                                        {employee.position}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground flex items-center gap-2">
                                        <RiMapPinLine className="w-4 h-4 text-muted-foreground shrink-0" /> Workplace
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                                        <span className={`w-2 h-2 rounded-full ${
                                            employee.work_place.toLowerCase().includes('head') || employee.work_place.includes('H.O') 
                                                ? 'bg-purple-600 dark:bg-purple-400' 
                                                : 'bg-sky-600 dark:bg-sky-400'
                                        }`} />
                                        {employee.work_place}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </BoardCard>

                    {/* Quick-Copy Legal, Financial & Contact IDs Card */}
                    <BoardCard data-tour="quick-identifiers" className="border-border bg-card shadow-xs rounded-xl p-5 space-y-4 text-sm">
                        <div className="flex items-center justify-between pb-2.5 border-b border-border/70">
                            <span className="text-xs sm:text-sm font-bold text-foreground uppercase tracking-wider">
                                Direct Identifiers
                            </span>
                            <span className="text-xs text-muted-foreground">Click to copy</span>
                        </div>

                        {/* Telephone */}
                        {employee.phone ? (
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground flex items-center gap-2 text-sm">
                                    <RiPhoneLine className="w-4 h-4 text-muted-foreground" /> Phone
                                </span>
                                <div className="flex items-center gap-2">
                                    <a href={`tel:${employee.phone}`} className="font-mono text-primary font-semibold hover:underline text-sm">
                                        {formatEthPhone(employee.phone)}
                                    </a>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="xs"
                                        iconOnly
                                        leadingIcon={copiedKey === 'Phone' ? RiCheckLine : RiFileCopyLine}
                                        onClick={() => copyToClipboard(employee.phone || '', 'Phone')}
                                        aria-label="Copy phone"
                                        title="Copy phone"
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center justify-between text-muted-foreground text-sm">
                                <span className="flex items-center gap-2"><RiPhoneLine className="w-4 h-4" /> Phone</span>
                                <span>No phone on file</span>
                            </div>
                        )}

                        {/* Bank Account */}
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground flex items-center gap-2 text-sm">
                                <RiBankLine className="w-4 h-4 text-muted-foreground" /> Bank (CBE)
                            </span>
                            <div className="flex items-center gap-2">
                                <span className="font-mono font-semibold text-foreground text-sm">
                                    {employee.bank_account_no || '—'}
                                </span>
                                {employee.bank_account_no && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="xs"
                                        iconOnly
                                        leadingIcon={copiedKey === 'Bank Account' ? RiCheckLine : RiFileCopyLine}
                                        onClick={() => copyToClipboard(employee.bank_account_no || '', 'Bank Account')}
                                        aria-label="Copy bank account"
                                        title="Copy bank account"
                                    />
                                )}
                            </div>
                        </div>

                        {/* Tax Identification (TIN) */}
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground flex items-center gap-2 text-sm">
                                <RiReceiptLine className="w-4 h-4 text-muted-foreground" /> TIN Number
                            </span>
                            <div className="flex items-center gap-2">
                                <span className="font-mono font-semibold text-foreground text-sm">
                                    {employee.tin_no || '—'}
                                </span>
                                {employee.tin_no && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="xs"
                                        iconOnly
                                        leadingIcon={copiedKey === 'TIN' ? RiCheckLine : RiFileCopyLine}
                                        onClick={() => copyToClipboard(employee.tin_no || '', 'TIN')}
                                        aria-label="Copy TIN"
                                        title="Copy TIN"
                                    />
                                )}
                            </div>
                        </div>

                        {/* POESSA Pension No */}
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground flex items-center gap-2 text-sm">
                                <RiShieldCheckLine className="w-4 h-4 text-muted-foreground" /> POESSA ID
                            </span>
                            <div className="flex items-center gap-2">
                                <span className="font-mono font-semibold text-foreground text-sm">
                                    {employee.poessa_no || employee.psssa_no || '—'}
                                </span>
                                {(employee.poessa_no || employee.psssa_no) && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="xs"
                                        iconOnly
                                        leadingIcon={copiedKey === 'Pension ID' ? RiCheckLine : RiFileCopyLine}
                                        onClick={() => copyToClipboard(employee.poessa_no || employee.psssa_no || '', 'Pension ID')}
                                        aria-label="Copy Pension ID"
                                        title="Copy Pension ID"
                                    />
                                )}
                            </div>
                        </div>
                    </BoardCard>

                    {/* Emergency Next-of-Kin Contact */}
                    <BoardCard className="border-border bg-card shadow-xs rounded-xl p-5 space-y-3.5 text-sm">
                        <div className="flex items-center gap-2 pb-2.5 border-b border-border/70">
                            <RiHandHeartLine className="w-4.5 h-4.5 text-primary" />
                            <span className="text-xs sm:text-sm font-bold text-foreground uppercase tracking-wider">
                                Emergency Contact
                            </span>
                        </div>

                        <div className="space-y-2.5">
                            <div className="flex justify-between items-center">
                                <span className="text-muted-foreground text-sm">Full Name:</span>
                                <span className="font-semibold text-foreground text-sm">{employee.emergency_contact_name || '—'}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-muted-foreground text-sm">Relationship:</span>
                                <span className="font-medium text-foreground text-sm">{employee.emergency_contact_relationship || '—'}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-muted-foreground text-sm">Emergency Phone:</span>
                                <span className="font-mono font-semibold text-primary text-sm">{employee.emergency_contact_phone || '—'}</span>
                            </div>
                        </div>
                    </BoardCard>
                </div>

                {/* =========================================================================
                    RIGHT COLUMN (lg:col-span-8): 3 Rich Workspaces
                   ========================================================================= */}
                <div className="lg:col-span-8 space-y-6">
                    <Tabs defaultSelectedKey="career" className="w-full">
                        <TabList data-tour="dossier-tabs" aria-label="Employee dossier sections" className="mb-4">
                            <Tab id="career" icon={RiBriefcaseLine}>Career &amp; Assignment</Tab>
                            <Tab id="payroll" icon={RiBankCardLine}>Compensation &amp; Payroll</Tab>
                            <Tab id="statutory" icon={RiAwardLine}>Tenure, Leave &amp; Statutory</Tab>
                        </TabList>

                        {/* -------------------------------------------------------------
                            TAB 1: CAREER & ASSIGNMENT
                           ------------------------------------------------------------- */}
                        <TabPanel id="career" className="space-y-6">
                            {/* Contract & Position Specs */}
                            <BoardCard className="border-border bg-card shadow-xs rounded-xl overflow-hidden">
                                <BoardCardHeader className="py-4 px-6">
                                    <BoardCardTitle className="text-base sm:text-lg font-bold text-foreground">
                                        Contractual Assignment &amp; Hierarchy
                                    </BoardCardTitle>
                                    <BoardCardDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                                        Employment classification, grade, start dates, and vehicle mobilization
                                    </BoardCardDescription>
                                </BoardCardHeader>
                                <BoardCardContent className="p-6 space-y-5">
                                    {/* Dual-Calendar Dates Banner */}
                                    <div className="p-4 rounded-xl bg-muted/30 border border-border/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                        <div>
                                            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
                                                Date of Employment
                                            </span>
                                            <div className="flex items-center gap-3 mt-1.5">
                                                <span className="font-mono font-bold text-primary text-base sm:text-lg">
                                                    {employee.employment_date_ec} E.C.
                                                </span>
                                                <span className="text-muted-foreground">&bull;</span>
                                                <span className="font-mono text-muted-foreground text-sm font-medium">
                                                    {employee.employment_date} G.C.
                                                </span>
                                            </div>
                                        </div>
                                        <div className="sm:text-right">
                                            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
                                                Continuous Tenure
                                            </span>
                                            <span className="font-bold text-foreground text-base sm:text-lg mt-1.5 block">
                                                {tenure.formatted}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Itemized Career Specification Table */}
                                    <BoardSpecTable
                                        ariaLabel="Career specification"
                                        rows={[
                                            {
                                                id: 'grade-step',
                                                label: 'Job Grade',
                                                value: employee.grade ? `Grade ${employee.grade}` : '—',
                                                secondaryLabel: 'Step Progression',
                                                secondaryValue: employee.step ? `Step ${employee.step}` : '—',
                                            },
                                            {
                                                id: 'contract-terms',
                                                label: 'Contract Type',
                                                value: employee.contract_type,
                                                secondaryLabel: 'Employment Terms',
                                                secondaryValue: employee.employment_type,
                                            },
                                            {
                                                id: 'workplace',
                                                label: 'Official Workplace',
                                                value: employee.work_place,
                                            },
                                        ]}
                                    />

                                    <AssignedVehicleCard
                                        plateNumber={employee.plate_number}
                                        position={employee.position}
                                        departmentName={employee.department?.name}
                                        workPlace={employee.work_place}
                                        contractType={employee.contract_type}
                                    />
                                </BoardCardContent>
                            </BoardCard>

                            {/* Academic & Professional Licensing */}
                            <BoardCard className="border-border bg-card shadow-xs rounded-xl overflow-hidden">
                                <BoardCardHeader className="py-4 px-6">
                                    <BoardCardTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2.5">
                                        <RiGraduationCapLine className="w-5 h-5 text-primary" />
                                        <span>Education, Certification &amp; Licensing</span>
                                    </BoardCardTitle>
                                </BoardCardHeader>
                                <BoardCardContent className="p-6">
                                    <BoardSpecTable
                                        ariaLabel="Education, certification and licensing"
                                        rows={[
                                            {
                                                id: 'qualification',
                                                label: 'Highest Qualification',
                                                value: employee.education_status || '—',
                                                secondaryLabel: 'Graduating Institution',
                                                secondaryValue: employee.institution || '—',
                                            },
                                            {
                                                id: 'graduation',
                                                label: 'Graduation Year',
                                                value: (
                                                    <span className="font-mono">
                                                        {employee.graduation_year_ec ? `${employee.graduation_year_ec} E.C.` : '—'}
                                                    </span>
                                                ),
                                                secondaryLabel: 'Cost Sharing Status',
                                                secondaryValue: employee.cost_sharing_status || '—',
                                            },
                                            {
                                                id: 'license',
                                                label: 'Professional License',
                                                value: (
                                                    <span className="font-bold text-primary">
                                                        {employee.professional_license || 'None on file'}
                                                    </span>
                                                ),
                                            },
                                        ]}
                                    />
                                </BoardCardContent>
                            </BoardCard>

                            {/* Experience & Appraisal Scores */}
                            <BoardCard className="border-border bg-card shadow-xs rounded-xl overflow-hidden">
                                <BoardCardHeader className="py-4 px-6">
                                    <BoardCardTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2.5">
                                        <RiLineChartLine className="w-5 h-5 text-primary" />
                                        <span>Work Experience &amp; Performance Record</span>
                                    </BoardCardTitle>
                                </BoardCardHeader>
                                <BoardCardContent className="p-6 space-y-5">
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                                        <div className="p-4 rounded-xl bg-muted/30 border border-border/70">
                                            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">Company Tenure</span>
                                            <span className="font-bold text-foreground text-base sm:text-lg mt-1 block">{displayCompanyExp}</span>
                                        </div>
                                        <div className="p-4 rounded-xl bg-muted/30 border border-border/70">
                                            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">Previous Outside Exp</span>
                                            <span className="font-bold text-foreground text-base sm:text-lg mt-1 block">{employee.previous_experience || '—'}</span>
                                        </div>
                                        <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
                                            <span className="text-xs font-semibold uppercase tracking-wider text-primary block">Total Career Experience</span>
                                            <span className="font-extrabold text-primary text-base sm:text-lg mt-1 block">{displayTotalExp}</span>
                                        </div>
                                    </div>

                                    {/* Performance Appraisal & Standing Table */}
                                    <BoardSpecTable
                                        ariaLabel="Appraisal and disciplinary standing"
                                        rows={[
                                            {
                                                id: 'appraisal',
                                                label: 'Appraisal Score (Round 1)',
                                                value: <span className="font-mono">{employee.performance_score_round_1 || '—'}</span>,
                                                secondaryLabel: 'Appraisal Score (Round 2)',
                                                secondaryValue: <span className="font-mono">{employee.performance_score_round_2 || '—'}</span>,
                                            },
                                            {
                                                id: 'disciplinary',
                                                label: 'Disciplinary Standing',
                                                value: (
                                                    <span className={employee.disciplinary_action ? 'font-bold text-destructive' : 'font-bold text-emerald-600 dark:text-emerald-400'}>
                                                        {employee.disciplinary_action || 'Clean Standing (No disciplinary actions)'}
                                                    </span>
                                                ),
                                            },
                                        ]}
                                    />
                                </BoardCardContent>
                            </BoardCard>

                            {/* Remarks / Personnel Notes */}
                            <BoardCard className="border-border bg-card shadow-xs rounded-xl overflow-hidden">
                                <BoardCardHeader
                                    className="py-4 px-6 flex flex-row items-center justify-between space-y-0 cursor-pointer hover:bg-muted/20"
                                    onClick={() => setRemarksExpanded(!remarksExpanded)}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <RiFileTextLine className="w-4 h-4 text-muted-foreground" />
                                        <span className="text-sm font-bold text-foreground">Personnel Notes &amp; Remarks</span>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="xs"
                                        iconOnly
                                        leadingIcon={remarksExpanded ? RiArrowUpSLine : RiArrowDownSLine}
                                        aria-label="Toggle personnel remarks"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setRemarksExpanded(!remarksExpanded);
                                        }}
                                    />
                                </BoardCardHeader>
                                {remarksExpanded && (
                                    <BoardCardContent className="p-6 text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">
                                        {employee.remarks || (
                                            <span className="text-muted-foreground italic">
                                                No special personnel remarks logged for this employee record.
                                            </span>
                                        )}
                                    </BoardCardContent>
                                )}
                            </BoardCard>
                        </TabPanel>

                        {/* -------------------------------------------------------------
                            TAB 2: COMPENSATION & PAYROLL
                           ------------------------------------------------------------- */}
                        <TabPanel id="payroll" className="space-y-6">
                            {/* Executive Wage KPI Header */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="p-5 rounded-xl bg-card border border-border shadow-xs">
                                    <span className="text-xs sm:text-sm font-semibold text-muted-foreground block">
                                        Total Monthly Gross
                                    </span>
                                    <span className="text-2xl sm:text-3xl font-mono font-bold text-foreground mt-1.5 block tabular-nums">
                                        {formatCurrency(salary?.total_salary || salary?.basic_salary)}
                                    </span>
                                    <span className="text-xs sm:text-sm text-muted-foreground mt-1 block">
                                        Basic: {formatCurrency(salary?.basic_salary)}
                                    </span>
                                </div>

                                <div className="p-5 rounded-xl bg-card border border-border shadow-xs">
                                    <span className="text-xs sm:text-sm font-semibold text-muted-foreground block">
                                        Total Deductions
                                    </span>
                                    <span className="text-2xl sm:text-3xl font-mono font-bold text-destructive mt-1.5 block tabular-nums">
                                        {formatCurrency(salary?.total_deductions || 0)}
                                    </span>
                                    <span className="text-xs sm:text-sm text-muted-foreground mt-1 block">
                                        Tax + 7% Pension
                                    </span>
                                </div>

                                <div className="p-5 rounded-xl bg-primary/5 border border-primary/20 shadow-xs">
                                    <span className="text-xs sm:text-sm font-semibold text-primary block">
                                        Net Pay
                                    </span>
                                    <span className="text-2xl sm:text-3xl font-mono font-bold text-primary mt-1.5 block tabular-nums">
                                        {formatCurrency(salary?.net_salary ?? ((salary?.total_salary || 0) - (salary?.total_deductions || 0)))}
                                    </span>
                                    <span className="text-xs sm:text-sm text-primary/80 mt-1 block">
                                        Direct bank disbursement
                                    </span>
                                </div>
                            </div>

                            {/* Itemized Allowances Breakdown Card */}
                            <BoardCard className="border-border bg-card shadow-xs rounded-xl overflow-hidden">
                                <BoardCardHeader className="py-4 px-6">
                                    <BoardCardTitle className="text-base sm:text-lg font-bold text-foreground">
                                        Earnings &amp; Contractual Allowances
                                    </BoardCardTitle>
                                    <BoardCardDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                                        Itemized monthly compensation breakdown based on role and site policies
                                    </BoardCardDescription>
                                </BoardCardHeader>
                                <BoardCardContent className="p-6">
                                    <BoardLedgerTable
                                        ariaLabel="Earnings and contractual allowances"
                                        headers={['Earnings Component', 'Classification / Policy', 'Monthly Amount']}
                                        rows={earningRows}
                                        footer={{
                                            label: 'Total Monthly Gross Earnings',
                                            amount: formatCurrency(salary?.total_salary || salary?.basic_salary),
                                        }}
                                    />
                                </BoardCardContent>
                            </BoardCard>

                            {/* Statutory Deductions & Employer Contributions Card */}
                            <BoardCard className="border-border bg-card shadow-xs rounded-xl overflow-hidden">
                                <BoardCardHeader className="py-4 px-6">
                                    <BoardCardTitle className="text-base sm:text-lg font-bold text-foreground">
                                        Statutory Tax &amp; Pension Obligations
                                    </BoardCardTitle>
                                    <BoardCardDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                                        Ethiopian progressive income tax bands and statutory pension schemes
                                    </BoardCardDescription>
                                </BoardCardHeader>
                                <BoardCardContent className="p-6">
                                    <BoardLedgerTable
                                        ariaLabel="Statutory tax and pension obligations"
                                        headers={['Statutory Obligation', 'Legal Mandate', 'Amount (ETB)']}
                                        rows={[
                                            {
                                                id: 'taxable-base',
                                                label: 'Taxable Salary Base',
                                                meta: 'Proclamation 979/2016 Tax Base',
                                                amount: formatCurrency(salary?.taxable_salary),
                                            },
                                            {
                                                id: 'income-tax',
                                                label: 'Employment Income Tax',
                                                meta: 'Progressive Statutory Withholding',
                                                amount: formatCurrency(salary?.income_tax),
                                                emphasize: true,
                                                tone: 'danger',
                                            },
                                            {
                                                id: 'pension-emp',
                                                label: 'Pension Contribution - Employee (7%)',
                                                meta: 'POESSA / PSSSA Mandatory Deduction',
                                                amount: formatCurrency(salary?.pension_employee),
                                                emphasize: true,
                                                tone: 'danger',
                                            },
                                            {
                                                id: 'pension-comp',
                                                label: 'Pension Contribution - Company (11%)',
                                                meta: 'Employer Statutory Contribution',
                                                amount: formatCurrency(salary?.pension_company),
                                                emphasize: true,
                                                tone: 'primary',
                                            },
                                        ]}
                                        footer={{
                                            label: 'Total Statutory Burden (Employee + Company)',
                                            amount: formatCurrency((salary?.pension_employee || 0) + (salary?.pension_company || 0) + (salary?.income_tax || 0)),
                                        }}
                                    />
                                </BoardCardContent>
                            </BoardCard>
                        </TabPanel>

                        {/* -------------------------------------------------------------
                            TAB 3: TENURE, LEAVE & STATUTORY REST
                           ------------------------------------------------------------- */}
                        <TabPanel id="statutory" className="space-y-6">
                            {/* Annual Leave Statutory Card */}
                            <BoardCard className="border-border bg-card shadow-xs rounded-xl overflow-hidden">
                                <BoardCardHeader className="py-4 px-6 flex flex-row items-center justify-between space-y-0">
                                    <div>
                                        <BoardCardTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2.5">
                                            <RiAwardLine className="w-5 h-5 text-primary" />
                                            <span>Annual Leave Entitlement (Labour Proc. 1156/2019)</span>
                                        </BoardCardTitle>
                                        <BoardCardDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                                            Statutory formula: 16 working days for year 1 + 1 day per 2 additional years
                                        </BoardCardDescription>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="small"
                                        trailingIcon={RiExternalLinkLine}
                                        onClick={() => router.visit(route('leave.index'))}
                                        className="text-primary"
                                    >
                                        Leave Ledger
                                    </Button>
                                </BoardCardHeader>
                                <BoardCardContent className="p-6">
                                    <BoardSpecTable
                                        ariaLabel="Annual leave entitlement"
                                        rows={[
                                            {
                                                id: 'baseline-bonus',
                                                label: 'Baseline Entitlement',
                                                value: <span className="font-mono">16.0 Working Days (Year 1)</span>,
                                                secondaryLabel: 'Tenure Bonus Days',
                                                secondaryValue: (
                                                    <span className="font-mono text-emerald-600 dark:text-emerald-400">
                                                        +{Math.max(0, annualLeaveEntitlement - 16)} Days (1 day / 2 yrs)
                                                    </span>
                                                ),
                                            },
                                            {
                                                id: 'service-law',
                                                label: 'Verified Service Years',
                                                value: `${tenure.years} full years completed`,
                                                secondaryLabel: 'Statutory Governing Law',
                                                secondaryValue: (
                                                    <span className="text-xs text-muted-foreground font-normal">
                                                        Ethiopian Labour Proc. 1156/2019 (Arts. 77–78)
                                                    </span>
                                                ),
                                            },
                                            {
                                                id: 'total-leave',
                                                label: 'Total Active Annual Leave',
                                                value: (
                                                    <span className="font-mono font-extrabold text-primary text-base sm:text-lg">
                                                        {annualLeaveEntitlement} Working Days
                                                    </span>
                                                ),
                                                highlight: true,
                                            },
                                        ]}
                                    />
                                </BoardCardContent>
                            </BoardCard>

                            {/* Statutory Retirement Status */}
                            <BoardCard className="border-border bg-card shadow-xs rounded-xl overflow-hidden">
                                <BoardCardHeader className="py-4 px-6">
                                    <BoardCardTitle className="text-base sm:text-lg font-bold text-foreground">
                                        Statutory Retirement Forecast
                                    </BoardCardTitle>
                                    <BoardCardDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                                        Based on 60 years statutory retirement milestone under Ethiopian public/private pensions
                                    </BoardCardDescription>
                                </BoardCardHeader>
                                <BoardCardContent className="p-6">
                                    <BoardSpecTable
                                        ariaLabel="Statutory retirement forecast"
                                        rows={[
                                            {
                                                id: 'dob-age',
                                                label: 'Date of Birth (E.C.)',
                                                value: <span className="font-mono">{employee.birth_date_ec ? `${employee.birth_date_ec} E.C.` : 'Not on file'}</span>,
                                                secondaryLabel: 'Calculated Age',
                                                secondaryValue: <span className="font-extrabold text-primary">{employee.age ? `${employee.age} Years Old` : '—'}</span>,
                                            },
                                            {
                                                id: 'target-remaining',
                                                label: 'Retirement Target Date',
                                                value: <span className="font-mono">{retirementInfo?.retirement_date || 'Calculated on DOB'}</span>,
                                                secondaryLabel: 'Remaining Service Time',
                                                secondaryValue: retirementInfo
                                                    ? retirementInfo.is_retired
                                                        ? 'Statutory age reached (60 yrs)'
                                                        : `${Math.round(retirementInfo.days_remaining / 365)} years (${retirementInfo.days_remaining} days)`
                                                    : '—',
                                            },
                                            {
                                                id: 'standing',
                                                label: 'Current Standing',
                                                value: (
                                                    <StatusChip
                                                        status={
                                                            retirementInfo?.is_retired
                                                                ? 'Retired'
                                                                : retirementInfo?.is_near
                                                                ? 'Upcoming'
                                                                : 'Active'
                                                        }
                                                        label={
                                                            retirementInfo?.status_label ||
                                                            (retirementInfo?.is_retired ? 'Retired' : 'Active (Not Retired)')
                                                        }
                                                    />
                                                ),
                                            },
                                        ]}
                                    />
                                </BoardCardContent>
                            </BoardCard>

                            {/* Termination / Separation Record (If Separated) */}
                            {(employee.status === 'Separated' || employee.separation) && (
                                <BoardCard className="border-destructive/30 bg-destructive/5 shadow-xs rounded-xl overflow-hidden">
                                    <BoardCardHeader className="py-4 px-6 border-b border-destructive/20">
                                        <div className="flex items-center justify-between gap-2">
                                            <BoardCardTitle className="text-base sm:text-lg font-bold text-destructive flex items-center gap-2">
                                                <RiErrorWarningLine className="w-5 h-5" />
                                                <span>Official Termination &amp; Separation Record</span>
                                            </BoardCardTitle>
                                            <div className="flex items-center gap-2">
                                                {canReinstate && (
                                                    <Button
                                                        type="button"
                                                        size="xs"
                                                        variant="secondary"
                                                        onClick={() => setReinstateOpen(true)}
                                                    >
                                                        Reinstate / Rehire
                                                    </Button>
                                                )}
                                                <Chip variant="bold" color="rose">
                                                    {employee.separation?.reinstated_at
                                                        ? employee.separation.reinstatement_type === 'Rescinded'
                                                            ? 'Rescinded'
                                                            : 'Rehired Later'
                                                        : 'Archived'}
                                                </Chip>
                                            </div>
                                        </div>
                                    </BoardCardHeader>
                                    <BoardCardContent className="p-6">
                                        <BoardSpecTable
                                            ariaLabel="Official termination and separation record"
                                            tone="danger"
                                            rows={[
                                                {
                                                    id: 'term-date',
                                                    label: 'Termination Date (E.C.)',
                                                    value: <span className="font-mono font-bold text-destructive">{employee.separation?.termination_date_ec || '—'} E.C.</span>,
                                                    secondaryLabel: 'Gregorian Equivalent',
                                                    secondaryValue: <span className="font-mono">{employee.separation?.effective_date || '—'}</span>,
                                                },
                                                {
                                                    id: 'sep-type',
                                                    label: 'Separation Classification',
                                                    value: employee.separation?.separation_type?.replace(/_/g, ' ') || 'Resigned',
                                                    secondaryLabel: 'Completed Service',
                                                    secondaryValue: employee.separation?.completed_years_service
                                                        ? `${employee.separation.completed_years_service} Years`
                                                        : '—',
                                                },
                                                ...(employee.separation?.reason
                                                    ? [{ id: 'sep-reason', label: 'Official Reason', value: employee.separation.reason }]
                                                    : []),
                                                ...(employee.separation?.reinstated_at
                                                    ? [{
                                                        id: 'sep-reinstated',
                                                        label: 'Reinstatement Outcome',
                                                        value: `${employee.separation.reinstatement_type} on ${employee.separation.reinstatement_effective_date}${
                                                            employee.separation.reinstatement_reason ? ` — ${employee.separation.reinstatement_reason}` : ''
                                                        }`,
                                                    }]
                                                    : []),
                                            ]}
                                        />
                                    </BoardCardContent>
                                </BoardCard>
                            )}
                        </TabPanel>
                    </Tabs>
                </div>
            </div>

            {/* Delete Profile Portrait Confirmation Dialog */}
            <AlertDialog
                isOpen={deletePhotoOpen}
                onOpenChange={setDeletePhotoOpen}
                title="Remove Profile Photo?"
                description={
                    <span>
                        Are you sure you want to remove the profile photo for{' '}
                        <strong className="text-foreground">{employee.full_name}</strong>? This will revert the dossier avatar to default initials.
                    </span>
                }
                variant="danger"
                cancelLabel="Cancel"
                confirmLabel="Delete Photo"
                onConfirm={confirmDeletePhoto}
            />

            {/* Interactive Element-Spotlight Joyride Tour */}
            <InteractiveTour
                steps={employeeDetailTourSteps}
                isOpen={isTourOpen}
                onClose={() => setIsTourOpen(false)}
                tourTitle="Employee dossier tour"
            />

            <ReinstateEmployeeDialog
                open={reinstateOpen}
                onOpenChange={setReinstateOpen}
                employee={{
                    id: employee.id,
                    file_no: employee.file_no,
                    full_name: employee.full_name,
                    status: employee.status,
                    department_id: employee.department_id ?? employee.department?.id,
                    department_name: employee.department?.name,
                    position: employee.position,
                    work_place: employee.work_place,
                    employment_type: employee.employment_type,
                    contract_type: employee.contract_type,
                    current_basic_salary: employee.current_salary?.basic_salary ?? null,
                }}
                separation={employee.separation ?? null}
                departments={departments}
                workplaces={workplaces}
            />
        </AuthenticatedLayout>
    );
}
