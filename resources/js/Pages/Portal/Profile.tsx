import { useCallback, useEffect, useRef, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InteractiveTour, { TourStep } from '@/Components/InteractiveTour';
import EmployeeAvatar from '@/Components/EmployeeAvatar';
import AssignedVehicleCard from '@/Components/AssignedVehicleCard';
import NoticeBoardWidget from '@/Components/NoticeBoardWidget';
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
import { Tabs, TabList, Tab, TabPanel } from '@/Components/boardui/components/base/tabs/tabs';
import { Input } from '@/Components/boardui/components/base/input/input';
import { Label } from '@/Components/boardui/components/base/input/label';
import { Select, SelectItem } from '@/Components/boardui/components/base/select/select';
import { DatePicker as BoardUIDatePicker } from '@/Components/boardui/components/base/date-picker/date-picker';
import { NumberField as BoardUINumberField } from '@/Components/boardui/components/base/number-field/number-field';
import { Textarea as BoardUITextarea } from '@/Components/boardui/components/base/textarea/textarea';
import { Button as BoardUIButton } from '@/Components/boardui/components/base/buttons/button';
import { IconButton as BoardUIIconButton } from '@/Components/boardui/components/base/buttons/icon-button';
import { Chip as BoardUIChip } from '@/Components/boardui/components/base/badges/chip';
import { Accordion as BoardUIAccordion, AccordionItem as BoardUIAccordionItem } from '@/Components/boardui/components/base/accordion/accordion';
import { parseDate, type CalendarDate } from '@internationalized/date';
import {
    AlertDialog,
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
import {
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
    RiCameraLine,
    RiDeleteBinLine,
    RiSendPlaneLine,
    RiShieldFlashLine,
    RiFileCopyLine,
    RiCheckLine,
    RiBriefcaseLine,
    RiGraduationCapLine,
    RiLineChartLine,
    RiReceiptLine,
    RiTimeLine,
    RiHistoryLine,
    RiCalendarLine,
    RiCalendarCheckLine,
    RiCalendar2Line,
    RiAttachment2,
    RiCloseCircleLine,
    RiCompass3Line,
} from '@remixicon/react';
import { gcToEc } from '@/lib/ethiopianDate';

interface Colleague {
    id: number;
    full_name: string;
    file_no: string;
    position: string;
}

interface LeaveRequest {
    id: number;
    employee_id: number;
    user_id: number;
    leave_type: string;
    start_date: string;
    start_date_ec: string;
    end_date: string;
    end_date_ec: string;
    requested_days: number;
    reason: string;
    handover_employee_id?: number | null;
    contact_phone?: string | null;
    attachment_path?: string | null;
    status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
    is_deducted: boolean;
    days_deducted: number;
    reviewed_by?: number | null;
    reviewed_at?: string | null;
    reviewer_notes?: string | null;
    created_at: string;
    handover_employee?: Colleague | null;
    reviewer?: { id: number; name: string } | null;
}

interface DiscrepancyReport {
    id: number;
    field_name: string;
    current_value?: string;
    proposed_value: string;
    explanation?: string;
    status: 'Pending' | 'Approved' | 'Rejected';
    reviewer_notes?: string;
    created_at: string;
}

interface Employee {
    id: number;
    file_no: string;
    employee_id_no?: string;
    full_name: string;
    profile_photo_url?: string | null;
    profile_photo_path?: string | null;
    gender: 'Male' | 'Female' | string;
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
    birth_date_ec?: string;
    birth_date?: string;
    probation_end_date?: string;
    probation_status: string;
    retirement_date?: string;
    status: string;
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
    department?: { id?: number; name: string };
    separation?: {
        id?: number;
        separation_type: string;
        effective_date: string;
        termination_date_ec?: string;
        reason?: string;
        completed_years_service?: number;
    };
    current_salary?: {
        basic_salary: number;
        responsibility_allowance?: number;
        project_allowance?: number;
        position_allowance?: number;
        daily_allowance?: number;
        desert_allowance?: number;
        hardship_allowance?: number;
        transport_allowance?: number;
        house_allowance?: number;
        food_allowance?: number;
        mobile_allowance?: number;
        fuel_allowance_litres?: number;
        fuel_allowance_amount?: number;
        perdiem?: number;
        monthly_perdiem?: number;
        other_allowance?: number;
        total_salary?: number;
        taxable_salary?: number;
        income_tax?: number;
        pension_employee?: number;
        pension_company?: number;
        total_deductions?: number;
        net_salary?: number;
    };
    leave_balances?: {
        leave_year: number;
        annual_entitlement?: number;
        remaining_days: number;
    }[];
}

interface Props {
    employee: Employee | null;
    tenure: { years: number; months: number; days: number; formatted: string };
    annualLeaveEntitlement: number;
    retirementInfo?: {
        retirement_date: string;
        days_remaining: number;
        is_near: boolean;
        is_retired?: boolean;
        status_label?: string;
    } | null;
    discrepancyReports: DiscrepancyReport[];
    leaveRequests?: LeaveRequest[];
    colleagues?: Colleague[];
}

type PortalWorkspace = 'career' | 'payroll' | 'statutory' | 'corrections';

type PortalTourStep = TourStep & { workspace?: PortalWorkspace };

const portalTourSteps: PortalTourStep[] = [
    {
        target: '[data-tour="portal-actions"]',
        title: 'Your daily self-service actions',
        content: 'Start here. Request statutory leave or raise a records correction at any time — both forms route directly to HR for review.',
        placement: 'bottom',
    },
    {
        target: '[data-tour="portal-identity"]',
        title: 'Verified personnel identity',
        content: 'Your official portrait, tripartite full name, copyable File No, employment status, department, position and workplace — the source of truth HR audits against.',
        placement: 'right',
    },
    {
        target: '[data-tour="portal-identifiers"]',
        title: 'Direct identifiers, one click away',
        content: 'Tap any field to copy your phone, CBE account, TIN or POESSA pension number without retyping it into paperwork.',
        placement: 'right',
    },
    {
        target: '[data-tour="portal-emergency"]',
        title: 'Emergency next-of-kin',
        content: 'Confirm HR holds the right contact name, relationship and phone number for you. Any correction goes through the audited discrepancy workflow.',
        placement: 'right',
    },
    {
        target: '[data-tour="portal-discrepancy-card"]',
        title: 'Spot something inaccurate?',
        content: 'Open an official correction request for any identity, education, employment or financial field. HR reviews every request and records the outcome.',
        placement: 'right',
    },
    {
        target: '[data-tour="portal-tabs"]',
        title: 'Four unified workspaces',
        content: 'Career & Assignment, Compensation & Payroll, Tenure & Leave, and Correction History. The tour walks through each workspace next.',
        placement: 'bottom',
    },
    {
        target: '[data-tour="portal-career"]',
        title: 'Career & assignment',
        content: 'Employment classification, grade and step, contract terms, workplace, assigned vehicle, education credentials, professional licensing and appraisal history.',
        placement: 'bottom',
        workspace: 'career',
    },
    {
        target: '[data-tour="portal-payroll-kpis"]',
        title: 'Take-home pay at a glance',
        content: 'Gross monthly earnings, statutory deductions — income tax plus the 7% pension contribution — and the net amount disbursed to your bank account.',
        placement: 'bottom',
        workspace: 'payroll',
    },
    {
        target: '[data-tour="portal-payroll-deductions"]',
        title: 'Every allowance and deduction itemized',
        content: 'Trace how your gross is built — basic, responsibility, project, housing, transport, hardship, food, mobile, fuel and perdiem — then review the legal tax and pension obligations in full.',
        placement: 'top',
        workspace: 'payroll',
    },
    {
        target: '[data-tour="portal-leave-entitlement"]',
        title: 'Statutory annual leave',
        content: 'Your entitlement under Ethiopian Labour Proclamation 1156/2019: 16 working days in year one, plus one day for every two additional years of verified service.',
        placement: 'bottom',
        workspace: 'statutory',
    },
    {
        target: '[data-tour="portal-leave-ledger"]',
        title: 'Leave applications & balance impact',
        content: 'Track pending, approved and historic requests, the designated handover colleague, supporting documents, and exactly how many days each approval deducts.',
        placement: 'top',
        workspace: 'statutory',
    },
    {
        target: '[data-tour="portal-retirement"]',
        title: 'Retirement forecast',
        content: 'Your date of birth in the Ethiopian calendar, calculated age, statutory retirement target and remaining years of service.',
        placement: 'top',
        workspace: 'statutory',
    },
    {
        target: '[data-tour="portal-corrections"]',
        title: 'Correction history',
        content: 'A permanent audit trail of every discrepancy you have reported, with the HR review status and reviewer notes attached to each entry.',
        placement: 'top',
        workspace: 'corrections',
    },
];

export default function Profile({
    employee,
    tenure,
    annualLeaveEntitlement,
    retirementInfo,
    discrepancyReports = [],
    leaveRequests = [],
    colleagues = [],
}: Props) {
    const [showModal, setShowModal] = useState(false);
    const [showLeaveModal, setShowLeaveModal] = useState(false);
    const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
    const [requestToCancel, setRequestToCancel] = useState<LeaveRequest | null>(null);
    const [deletePhotoOpen, setDeletePhotoOpen] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [activeWorkspace, setActiveWorkspace] = useState<PortalWorkspace>('career');
    const [isTourOpen, setIsTourOpen] = useState(false);

    useEffect(() => {
        const handleOpenTour = () => setIsTourOpen(true);
        window.addEventListener('open-portal-tour', handleOpenTour);

        let autoOpenTimer: number | undefined;
        if (typeof window !== 'undefined' && window.location.search.includes('tour=true')) {
            autoOpenTimer = window.setTimeout(() => setIsTourOpen(true), 350);
        }

        return () => {
            window.removeEventListener('open-portal-tour', handleOpenTour);
            if (autoOpenTimer) window.clearTimeout(autoOpenTimer);
        };
    }, []);

    const handleTourStepChange = useCallback((stepIndex: number) => {
        const step = portalTourSteps[stepIndex];
        if (step?.workspace) {
            setActiveWorkspace(step.workspace);
        }
    }, []);

    const { data, setData, post, processing, reset, errors } = useForm({
        field_name: 'Full Name',
        current_value: '',
        proposed_value: '',
        explanation: '',
    });

    const sanitizePhoneNumber = (raw: string): string => {
        let digits = raw.replace(/\D/g, '');

        if (digits.startsWith('251')) {
            digits = digits.slice(3);
        }

        digits = digits.replace(/^0+/, '');

        if (digits.length > 0 && !digits.startsWith('9') && !digits.startsWith('7')) {
            const validIdx = digits.search(/[97]/);
            if (validIdx !== -1) {
                digits = digits.slice(validIdx);
            } else {
                digits = '';
            }
        }

        return digits.slice(0, 9);
    };

    const initialPhoneNational = sanitizePhoneNumber(employee?.phone || '');
    const [leavePhoneNational, setLeavePhoneNational] = useState(initialPhoneNational);

    const {
        data: leaveData,
        setData: setLeaveData,
        post: postLeave,
        processing: leaveProcessing,
        reset: resetLeave,
        errors: leaveErrors,
    } = useForm<{
        leave_type: string;
        start_date: string;
        start_date_ec: string;
        end_date: string;
        end_date_ec: string;
        requested_days: string;
        reason: string;
        handover_employee_id: string;
        contact_phone: string;
        attachment: File | null;
    }>({
        leave_type: 'Annual',
        start_date: '',
        start_date_ec: '',
        end_date: '',
        end_date_ec: '',
        requested_days: '1',
        reason: '',
        handover_employee_id: '',
        contact_phone: initialPhoneNational ? `+251${initialPhoneNational}` : '',
        attachment: null,
    });

    const handleLeavePhoneChange = (val: string) => {
        const sanitized = sanitizePhoneNumber(val);
        setLeavePhoneNational(sanitized);
        setLeaveData('contact_phone', sanitized ? `+251${sanitized}` : '');
    };

    const toCalendarDate = (dateStr?: string): CalendarDate | null => {
        if (!dateStr) return null;
        try {
            return parseDate(dateStr);
        } catch {
            return null;
        }
    };

    const handleStartDateChange = (val: string) => {
        const ec = gcToEc(val);
        const ecFormatted = ec ? `${ec.split('-')[2]}/${ec.split('-')[1]}/${ec.split('-')[0]} E.C.` : '';
        setLeaveData((prev) => ({
            ...prev,
            start_date: val,
            start_date_ec: ecFormatted || prev.start_date_ec,
        }));
    };

    const handleEndDateChange = (val: string) => {
        const ec = gcToEc(val);
        const ecFormatted = ec ? `${ec.split('-')[2]}/${ec.split('-')[1]}/${ec.split('-')[0]} E.C.` : '';
        setLeaveData((prev) => ({
            ...prev,
            end_date: val,
            end_date_ec: ecFormatted || prev.end_date_ec,
        }));
    };

    const handleLeaveSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        postLeave(route('portal.leave.store'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                resetLeave();
                setLeavePhoneNational(initialPhoneNational);
                setShowLeaveModal(false);
                toast.success('Leave request submitted successfully for HR review');
            },
        });
    };

    const handleCancelLeave = () => {
        if (!requestToCancel) return;
        router.patch(route('portal.leave.cancel', requestToCancel.id), {}, {
            preserveScroll: true,
            onSuccess: () => {
                setCancelDialogOpen(false);
                setRequestToCancel(null);
                toast.success('Leave request cancelled');
            },
            onError: () => {
                toast.error('Could not cancel this leave request');
            },
        });
    };

    const copyToClipboard = (text: string, label: string) => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        setCopiedKey(label);
        toast.success(`Copied ${label} to clipboard`);
        setTimeout(() => setCopiedKey(null), 1800);
    };

    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !employee) return;
        const formData = new FormData();
        formData.append('photo', file);
        setIsUploadingPhoto(true);
        router.post(route('employees.photo.store', employee.id), formData, {
            forceFormData: true,
            preserveScroll: true,
            onFinish: () => {
                setIsUploadingPhoto(false);
                if (fileInputRef.current) fileInputRef.current.value = '';
            },
        });
    };

    const handleDeletePhoto = () => {
        if (employee) setDeletePhotoOpen(true);
    };

    const confirmDeletePhoto = () => {
        if (!employee) return;
        router.delete(route('employees.photo.destroy', employee.id), {
            preserveScroll: true,
            onFinish: () => setDeletePhotoOpen(false),
        });
    };

    const formatCurrency = (val?: number) => {
        if (!val || val <= 0) return '0.00 ETB';
        return new Intl.NumberFormat('en-ET', {
            style: 'currency',
            currency: 'ETB',
            minimumFractionDigits: 2,
        }).format(val);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('portal.discrepancy.store'), {
            onSuccess: () => {
                reset();
                setShowModal(false);
                toast.success('Discrepancy report submitted successfully to HR');
            },
        });
    };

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

    if (!employee) {
        return (
            <AuthenticatedLayout>
                <Head title="Employee Self-Service - Elhadar Engineering HRMS" />
                <div className="max-w-2xl mx-auto py-12 px-4">
                    <BoardCard className="border-border bg-card shadow-xs p-8 text-center rounded-2xl">
                        <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto mb-4 text-muted-foreground">
                            <RiErrorWarningLine className="w-7 h-7" />
                        </div>
                        <h3 className="text-xl font-bold text-foreground">No Linked Employee Record Found</h3>
                        <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
                            Your login account is not currently linked to an active employee dossier. Please contact HR Administration to connect your user account to your personnel file.
                        </p>
                    </BoardCard>
                </div>
            </AuthenticatedLayout>
        );
    }

    const salary = employee.current_salary;
    const displayCompanyExp = employee.company_experience && !employee.company_experience.startsWith('=') && !employee.company_experience.includes('DATEDIF') && !employee.company_experience.includes('Year,')
        ? employee.company_experience
        : (tenure?.formatted || '—');

    const displayTotalExp = employee.total_experience && !employee.total_experience.startsWith('=') && !employee.total_experience.includes('DATEDIF') && !employee.total_experience.includes('Year,')
        ? employee.total_experience
        : (employee.previous_experience ? `${employee.previous_experience} + ${displayCompanyExp}` : displayCompanyExp);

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
            <Head title={`Self-Service Dossier: ${employee.full_name} (${employee.file_no})`} />

            {/* Print Stylesheet */}
            <style>{`
                @media print {
                    header, nav, aside, .no-print, button { display: none !important; }
                    body { background: white !important; color: black !important; font-size: 11pt !important; }
                }
            `}</style>

            {/* Top Navigation & Action Strip */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6 no-print">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight leading-tight">
                        Employee Self-Service (ESS) Portal
                    </h1>
                </div>

                <div data-tour="portal-actions" className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto shrink-0">
                    <BoardUIButton
                        type="button"
                        variant="ghost"
                        size="small"
                        leadingIcon={RiCompass3Line}
                        onClick={() => setIsTourOpen(true)}
                        title="Start the guided self-service tour"
                        className="rounded-full text-primary"
                    >
                        Tour
                    </BoardUIButton>
                    <BoardUIButton
                        type="button"
                        variant="primary"
                        size="small"
                        leadingIcon={RiCalendarCheckLine}
                        onClick={() => router.visit(route('portal.leave.index'))}
                        className="rounded-full"
                    >
                        Request Leave
                    </BoardUIButton>
                    <BoardUIButton
                        type="button"
                        variant="secondary"
                        size="small"
                        leadingIcon={RiShieldFlashLine}
                        onClick={() => setShowModal(true)}
                        className="rounded-full"
                    >
                        Report Correction
                    </BoardUIButton>
                </div>
            </div>

            {/* Company Notice Board Widget */}
            <div className="mb-6 no-print">
                <NoticeBoardWidget />
            </div>

            {/* Master-Detail 2-Column Responsive Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* =========================================================================
                    LEFT COLUMN (lg:col-span-4): Persistent Identity & Quick Identifiers
                   ========================================================================= */}
                <div className="lg:col-span-4 space-y-5">
                    {/* Primary Identity Card */}
                    <BoardCard data-tour="portal-identity" className="border-border bg-card shadow-xs rounded-xl p-6 relative overflow-hidden">
                        <div className="flex flex-col items-center text-center">
                            {/* Avatar with Photo Upload / Delete Overlay */}
                            <div className="relative group mb-4">
                                <EmployeeAvatar
                                    name={employee.full_name}
                                    src={employee.profile_photo_url}
                                    size="2xl"
                                />
                                <BoardUIButton
                                    type="button"
                                    variant="ghost"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploadingPhoto}
                                    title="Upload portrait photo"
                                    className="absolute inset-0 h-full w-full rounded-full bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white hover:bg-black/65 no-print"
                                >
                                    <RiCameraLine className="w-5 h-5" />
                                    <span className="text-xs font-semibold mt-1">{isUploadingPhoto ? 'Uploading...' : 'Change'}</span>
                                </BoardUIButton>
                                {employee.profile_photo_url && (
                                    <BoardUIButton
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
                            <h2 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight leading-snug">
                                {employee.full_name}
                            </h2>
                            <div className="flex items-center gap-2 mt-2 mb-3.5">
                                <BoardUIButton
                                    type="button"
                                    variant="secondary"
                                    size="xs"
                                    trailingIcon={copiedKey === 'File No' ? RiCheckLine : RiFileCopyLine}
                                    onClick={() => copyToClipboard(employee.file_no, 'File No')}
                                    title="Click to copy File No"
                                    className="font-mono text-sm font-semibold text-primary bg-primary/10 border-primary/20"
                                >
                                    {employee.file_no}
                                </BoardUIButton>
                                <span className="text-sm text-muted-foreground">&bull;</span>
                                <span className="text-sm text-muted-foreground font-medium">{employee.gender}</span>
                            </div>

                            {/* Status Badge */}
                            <div className="mb-4">
                                {getStatusBadge(employee.status)}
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

                    {/* Quick-Copy Direct Identifiers Card */}
                    <BoardCard data-tour="portal-identifiers" className="border-border bg-card shadow-xs rounded-xl p-5 space-y-4 text-sm">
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
                                    <BoardUIIconButton
                                        size="small"
                                        icon={copiedKey === 'Phone' ? RiCheckLine : RiFileCopyLine}
                                        aria-label="Copy phone"
                                        onClick={() => copyToClipboard(employee.phone || '', 'Phone')}
                                        className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground"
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
                                    <BoardUIIconButton
                                        size="small"
                                        icon={copiedKey === 'Bank Account' ? RiCheckLine : RiFileCopyLine}
                                        aria-label="Copy bank account"
                                        onClick={() => copyToClipboard(employee.bank_account_no || '', 'Bank Account')}
                                        className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground"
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
                                    <BoardUIIconButton
                                        size="small"
                                        icon={copiedKey === 'TIN' ? RiCheckLine : RiFileCopyLine}
                                        aria-label="Copy TIN"
                                        onClick={() => copyToClipboard(employee.tin_no || '', 'TIN')}
                                        className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground"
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
                                    <BoardUIIconButton
                                        size="small"
                                        icon={copiedKey === 'Pension ID' ? RiCheckLine : RiFileCopyLine}
                                        aria-label="Copy Pension ID"
                                        onClick={() => copyToClipboard(employee.poessa_no || employee.psssa_no || '', 'Pension ID')}
                                        className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground"
                                    />
                                )}
                            </div>
                        </div>
                    </BoardCard>

                    {/* Emergency Next-of-Kin Contact */}
                    <BoardCard data-tour="portal-emergency" className="border-border bg-card shadow-xs rounded-xl p-5 space-y-3.5 text-sm">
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

                    {/* Discrepancy Action Card */}
                    <BoardCard data-tour="portal-discrepancy-card" className="border-primary/20 bg-primary/5 shadow-xs rounded-xl p-5 space-y-3 text-sm">
                        <div className="flex items-center gap-2.5 text-primary">
                            <RiErrorWarningLine className="w-5 h-5" />
                            <h4 className="font-bold text-sm">Notice Inaccurate Records?</h4>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            If any personal identification, academic credential, or salary allowance requires adjustment, submit an official correction request to HR.
                        </p>
                        <BoardUIButton
                            type="button"
                            onClick={() => setShowModal(true)}
                            variant="secondary"
                            size="small"
                            leadingIcon={RiSendPlaneLine}
                            className="w-full text-xs font-semibold border-primary/30 text-primary"
                        >
                            Report Data Discrepancy
                        </BoardUIButton>
                    </BoardCard>
                </div>

                {/* =========================================================================
                    RIGHT COLUMN (lg:col-span-8): Unified Workspaces & Correction History
                   ========================================================================= */}
                <div className="lg:col-span-8 space-y-6">
                    <Tabs
                        selectedKey={activeWorkspace}
                        onSelectionChange={(key) => setActiveWorkspace(key as PortalWorkspace)}
                        className="w-full"
                    >
                        <TabList data-tour="portal-tabs" aria-label="Employee self-service workspaces" className="mb-4 overflow-x-auto">
                            <Tab id="career" icon={RiBriefcaseLine}>Career &amp; Assignment</Tab>
                            <Tab id="payroll" icon={RiBankCardLine}>Compensation &amp; Payroll</Tab>
                            <Tab id="statutory" icon={RiAwardLine}>Tenure &amp; Leave</Tab>
                            <Tab
                                id="corrections"
                                icon={RiHistoryLine}
                                count={discrepancyReports.length > 0 ? discrepancyReports.length : undefined}
                            >
                                Correction History
                            </Tab>
                        </TabList>

                        {/* -------------------------------------------------------------
                            TAB 1: CAREER & ASSIGNMENT
                           ------------------------------------------------------------- */}
                        <TabPanel id="career" className="space-y-6">
                            {/* Contract & Position Specs */}
                            <BoardCard data-tour="portal-career" className="border-border bg-card shadow-xs rounded-xl overflow-hidden">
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
                            <BoardUIAccordion variant="separated" defaultExpandedKeys={employee.remarks ? ['remarks'] : []}>
                                <BoardUIAccordionItem
                                    id="remarks"
                                    title="Personnel Notes & Remarks"
                                    description="Internal HR administrative notes and contractual remarks"
                                    icon={RiFileTextLine}
                                >
                                    <div className="text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed py-1">
                                        {employee.remarks || (
                                            <span className="text-muted-foreground italic">
                                                No special personnel remarks logged for this employee record.
                                            </span>
                                        )}
                                    </div>
                                </BoardUIAccordionItem>
                            </BoardUIAccordion>
                        </TabPanel>

                        {/* -------------------------------------------------------------
                            TAB 2: COMPENSATION & PAYROLL
                           ------------------------------------------------------------- */}
                        <TabPanel id="payroll" className="space-y-6">
                            {/* Executive Wage KPI Header */}
                            <div data-tour="portal-payroll-kpis" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                            <BoardCard data-tour="portal-payroll-deductions" className="border-border bg-card shadow-xs rounded-xl overflow-hidden">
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
                            <BoardCard data-tour="portal-leave-entitlement" className="border-border bg-card shadow-xs rounded-xl overflow-hidden">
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

                            {/* Annual Leave Remaining Balance Summary Card */}
                            {employee.leave_balances && employee.leave_balances.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <BoardCard className="border-border bg-card shadow-xs rounded-xl p-4">
                                        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Leave Year</p>
                                        <p className="text-xl font-bold text-foreground mt-1">{employee.leave_balances[0].leave_year} G.C.</p>
                                        <p className="text-xs text-muted-foreground mt-0.5">Active statutory cycle</p>
                                    </BoardCard>
                                    <BoardCard className="border-border bg-card shadow-xs rounded-xl p-4">
                                        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Annual Entitlement</p>
                                        <p className="text-xl font-bold text-foreground mt-1">
                                            {employee.leave_balances[0].annual_entitlement ?? annualLeaveEntitlement} Days
                                        </p>
                                        <p className="text-xs text-muted-foreground mt-0.5">Calculated by years of service</p>
                                    </BoardCard>
                                    <BoardCard className="border-primary/20 bg-primary/5 shadow-xs rounded-xl p-4">
                                        <p className="text-[11px] font-semibold text-primary uppercase tracking-wider">Remaining Balance</p>
                                        <p className="text-xl font-extrabold text-primary mt-1">
                                            {employee.leave_balances[0].remaining_days} Working Days
                                        </p>
                                        <p className="text-xs text-muted-foreground mt-0.5">Available for rest application</p>
                                    </BoardCard>
                                </div>
                            )}

                            {/* Official Leave Applications & Ledger Card */}
                            <BoardCard data-tour="portal-leave-ledger" className="border-border bg-card shadow-xs rounded-xl overflow-hidden">
                                <BoardCardHeader className="py-4 px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0">
                                    <div>
                                        <BoardCardTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                                            <RiCalendar2Line className="w-5 h-5 text-primary" />
                                            <span>Official Leave Applications &amp; History</span>
                                        </BoardCardTitle>
                                        <BoardCardDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                                            Track pending, approved, and historic leave requests with balance impact
                                        </BoardCardDescription>
                                    </div>
                                    <BoardUIButton
                                        type="button"
                                        variant="primary"
                                        size="small"
                                        leadingIcon={RiCalendarCheckLine}
                                        onClick={() => router.visit(route('portal.leave.index'))}
                                        className="rounded-full self-start sm:self-auto"
                                    >
                                        Apply for Leave
                                    </BoardUIButton>
                                </BoardCardHeader>
                                <BoardCardContent className="p-6">
                                    {leaveRequests.length === 0 ? (
                                        <div className="py-12 flex flex-col items-center justify-center text-center">
                                            <div className="w-12 h-12 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground mb-3">
                                                <RiCalendarLine className="w-6 h-6 text-muted-foreground" />
                                            </div>
                                            <h4 className="text-sm font-semibold text-foreground">No Leave Applications on File</h4>
                                            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                                                You have not submitted any leave requests yet. Click &ldquo;Apply for Leave&rdquo; whenever you need to schedule statutory rest or excused leave.
                                            </p>
                                            <BoardUIButton
                                                type="button"
                                                variant="secondary"
                                                size="small"
                                                onClick={() => router.visit(route('portal.leave.index'))}
                                                className="mt-4"
                                            >
                                                Apply for Leave
                                            </BoardUIButton>
                                        </div>
                                    ) : (
                                        <div className="border border-border/70 rounded-xl overflow-hidden bg-card">
                                            <Table aria-label="Official leave applications and history" size="sm" selectionMode="none">
                                                <TableHeader className="bg-muted/40">
                                                    <TableColumn isRowHeader className="text-[11px] uppercase tracking-wider">Leave Type</TableColumn>
                                                    <TableColumn className="text-[11px] uppercase tracking-wider">Duration &amp; Period</TableColumn>
                                                    <TableColumn className="text-[11px] uppercase tracking-wider">Handover &amp; Contact</TableColumn>
                                                    <TableColumn className="text-[11px] uppercase tracking-wider">Balance Impact</TableColumn>
                                                    <TableColumn className="text-[11px] uppercase tracking-wider">Status</TableColumn>
                                                    <TableColumn className="text-right text-[11px] uppercase tracking-wider">Actions</TableColumn>
                                                </TableHeader>
                                                <TableBody>
                                                    {leaveRequests.map((req) => (
                                                        <TableRow key={req.id} id={String(req.id)}>
                                                            <TableCell className="font-bold text-foreground">
                                                                <div className="flex items-center gap-2">
                                                                    <span>{req.leave_type} Leave</span>
                                                                    {req.attachment_path && (
                                                                        <a
                                                                            href={`/storage/${req.attachment_path}`}
                                                                            target="_blank"
                                                                            rel="noreferrer"
                                                                            className="text-primary hover:underline"
                                                                            title="View supporting attachment"
                                                                        >
                                                                            <RiAttachment2 className="w-3.5 h-3.5" />
                                                                        </a>
                                                                    )}
                                                                </div>
                                                                <div className="text-[11px] text-muted-foreground font-normal line-clamp-1 max-w-xs mt-0.5" title={req.reason}>
                                                                    {req.reason}
                                                                </div>
                                                            </TableCell>
                                                            <TableCell>
                                                                <div className="font-semibold text-foreground">
                                                                    {req.requested_days} Working Day{req.requested_days > 1 ? 's' : ''}
                                                                </div>
                                                                <div className="text-[11px] font-mono text-muted-foreground mt-0.5">
                                                                    {req.start_date_ec} – {req.end_date_ec}
                                                                </div>
                                                                <div className="text-[10px] text-muted-foreground">
                                                                    {req.start_date} to {req.end_date} (G.C.)
                                                                </div>
                                                            </TableCell>
                                                            <TableCell>
                                                                <div className="font-medium text-foreground">
                                                                    {req.handover_employee?.full_name || 'None designated'}
                                                                </div>
                                                                <div className="text-[11px] font-mono text-muted-foreground">
                                                                    {req.contact_phone || '—'}
                                                                </div>
                                                            </TableCell>
                                                            <TableCell>
                                                                {req.status === 'Approved' ? (
                                                                    req.is_deducted ? (
                                                                        <BoardUIChip variant="caption" color="yellow">
                                                                            -{req.days_deducted} days deducted
                                                                        </BoardUIChip>
                                                                    ) : (
                                                                        <BoardUIChip variant="caption" color="lime">
                                                                            Excused (0 Deduction)
                                                                        </BoardUIChip>
                                                                    )
                                                                ) : req.status === 'Pending' ? (
                                                                    <span className="text-xs text-muted-foreground">Pending HR deduction</span>
                                                                ) : (
                                                                    <span className="text-xs text-muted-foreground">—</span>
                                                                )}
                                                            </TableCell>
                                                            <TableCell className="whitespace-nowrap">
                                                                <StatusChip status={req.status} />
                                                                {req.reviewer_notes && (
                                                                    <p className="text-[10px] text-muted-foreground mt-1 max-w-[180px] truncate" title={req.reviewer_notes}>
                                                                        Note: {req.reviewer_notes}
                                                                    </p>
                                                                )}
                                                            </TableCell>
                                                            <TableCell className="text-right whitespace-nowrap">
                                                                {req.status === 'Pending' ? (
                                                                    <BoardUIButton
                                                                        type="button"
                                                                        variant="ghost"
                                                                        size="xs"
                                                                        leadingIcon={RiCloseCircleLine}
                                                                        onClick={() => {
                                                                            setRequestToCancel(req);
                                                                            setCancelDialogOpen(true);
                                                                        }}
                                                                        className="text-destructive hover:bg-destructive/10"
                                                                    >
                                                                        Cancel
                                                                    </BoardUIButton>
                                                                ) : (
                                                                    <span className="text-xs text-muted-foreground">—</span>
                                                                )}
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    )}
                                </BoardCardContent>
                            </BoardCard>

                            {/* Statutory Retirement Status */}
                            <BoardCard data-tour="portal-retirement" className="border-border bg-card shadow-xs rounded-xl overflow-hidden">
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
                                        <div className="flex items-center justify-between">
                                            <BoardCardTitle className="text-base sm:text-lg font-bold text-destructive flex items-center gap-2">
                                                <RiErrorWarningLine className="w-5 h-5" />
                                                <span>Official Termination &amp; Separation Record</span>
                                            </BoardCardTitle>
                                            <BoardUIChip variant="bold" color="rose">Archived</BoardUIChip>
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
                                            ]}
                                        />
                                    </BoardCardContent>
                                </BoardCard>
                            )}
                        </TabPanel>

                        {/* -------------------------------------------------------------
                            TAB 4: CORRECTION REQUESTS HISTORY
                           ------------------------------------------------------------- */}
                        <TabPanel id="corrections" className="space-y-6">
                            <BoardCard data-tour="portal-corrections" className="border-border bg-card shadow-xs rounded-xl overflow-hidden">
                                <BoardCardHeader className="py-4 px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0">
                                    <div>
                                        <BoardCardTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                                            <RiHistoryLine className="w-5 h-5 text-primary" />
                                            <span>Data Correction Requests History</span>
                                        </BoardCardTitle>
                                        <BoardCardDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                                            Audit trail of submitted discrepancy requests and HR administrative review status
                                        </BoardCardDescription>
                                    </div>
                                    <BoardUIButton
                                        type="button"
                                        variant="primary"
                                        size="small"
                                        leadingIcon={RiSendPlaneLine}
                                        onClick={() => setShowModal(true)}
                                        className="rounded-full self-start sm:self-auto"
                                    >
                                        New Correction Request
                                    </BoardUIButton>
                                </BoardCardHeader>
                                <BoardCardContent className="p-6">
                                    {discrepancyReports.length === 0 ? (
                                        <div className="py-12 flex flex-col items-center justify-center text-center">
                                            <div className="w-12 h-12 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground mb-3">
                                                <RiCheckboxCircleLine className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                                            </div>
                                            <h4 className="text-sm font-semibold text-foreground">No Discrepancy Reports Submitted</h4>
                                            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                                                All your personnel records are up-to-date. If you spot any inaccuracy, click &ldquo;Report Correction&rdquo; to notify HR.
                                            </p>
                                            <BoardUIButton
                                                type="button"
                                                variant="secondary"
                                                size="small"
                                                onClick={() => setShowModal(true)}
                                                className="mt-4"
                                            >
                                                Report a Discrepancy
                                            </BoardUIButton>
                                        </div>
                                    ) : (
                                        <div className="border border-border/70 rounded-xl overflow-hidden bg-card">
                                            <Table aria-label="Data correction requests history" size="sm" selectionMode="none">
                                                <TableHeader className="bg-muted/40">
                                                    <TableColumn isRowHeader className="text-[11px] uppercase tracking-wider">Field Name</TableColumn>
                                                    <TableColumn className="text-[11px] uppercase tracking-wider">Current Record</TableColumn>
                                                    <TableColumn className="text-[11px] uppercase tracking-wider">Proposed Correction</TableColumn>
                                                    <TableColumn className="hidden sm:table-cell text-[11px] uppercase tracking-wider">Explanation</TableColumn>
                                                    <TableColumn className="text-[11px] uppercase tracking-wider">Date</TableColumn>
                                                    <TableColumn className="text-right text-[11px] uppercase tracking-wider">Status</TableColumn>
                                                </TableHeader>
                                                <TableBody>
                                                    {discrepancyReports.map((report) => (
                                                        <TableRow key={report.id} id={String(report.id)}>
                                                            <TableCell className="font-bold text-foreground">{report.field_name}</TableCell>
                                                            <TableCell className="text-muted-foreground">{report.current_value || '—'}</TableCell>
                                                            <TableCell className="font-bold text-primary">{report.proposed_value}</TableCell>
                                                            <TableCell className="text-foreground/80 max-w-xs truncate hidden sm:table-cell">
                                                                <span title={report.explanation || undefined}>
                                                                    {report.explanation || '—'}
                                                                </span>
                                                            </TableCell>
                                                            <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                                                                {report.created_at ? new Date(report.created_at).toLocaleDateString() : '—'}
                                                            </TableCell>
                                                            <TableCell className="text-right whitespace-nowrap">
                                                                <StatusChip status={report.status} />
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    )}
                                </BoardCardContent>
                            </BoardCard>
                        </TabPanel>
                    </Tabs>
                </div>
            </div>

            {/* Discrepancy Reporting Modal */}
            <Modal isOpen={showModal} onOpenChange={setShowModal} size="md" className="max-h-[90vh]">
                <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-4">
                    <ModalHeader
                        title="Report Data Discrepancy"
                        description="Submit an official correction request to HR Administration. All adjustments will be reviewed and audited."
                        icon={RiShieldFlashLine}
                    />

                    <ModalBody className="space-y-4">
                        <Select
                            label="Field with Discrepancy"
                            isRequired
                            placeholder="Select field"
                            selectedKey={data.field_name}
                            onSelectionChange={(key) => key && setData('field_name', String(key))}
                            triggerClassName="h-10 rounded-xl text-xs"
                        >
                            <SelectItem id="Full Name">Personal · Full Name</SelectItem>
                            <SelectItem id="Gender">Personal · Gender</SelectItem>
                            <SelectItem id="DOB (E.C)">Personal · Date of Birth (E.C)</SelectItem>
                            <SelectItem id="DOB (G.C)">Personal · Date of Birth (G.C)</SelectItem>
                            <SelectItem id="Marital Status">Personal · Marital Status</SelectItem>
                            <SelectItem id="Phone Number">Personal · Phone Number</SelectItem>
                            <SelectItem id="Email Address">Personal · Email Address</SelectItem>
                            <SelectItem id="Region / City">Residence · Region / City / Woreda</SelectItem>
                            <SelectItem id="Emergency Contact Name">Emergency · Contact Name</SelectItem>
                            <SelectItem id="Emergency Contact Phone">Emergency · Contact Phone</SelectItem>
                            <SelectItem id="Emergency Relationship">Emergency · Relationship</SelectItem>
                            <SelectItem id="Education Attainment">Education · Attainment</SelectItem>
                            <SelectItem id="Institution">Education · Institution</SelectItem>
                            <SelectItem id="Graduation Year">Education · Graduation Year (E.C)</SelectItem>
                            <SelectItem id="Professional License">Education · Professional License</SelectItem>
                            <SelectItem id="Department">Employment · Department</SelectItem>
                            <SelectItem id="Job Title">Employment · Job Title</SelectItem>
                            <SelectItem id="Work Place">Employment · Work Place</SelectItem>
                            <SelectItem id="Employment Date">Employment · Employment Date</SelectItem>
                            <SelectItem id="Previous Experience">Employment · Previous Experience</SelectItem>
                            <SelectItem id="TIN Number">Financial · TIN Number</SelectItem>
                            <SelectItem id="Bank Name">Financial · Bank Name</SelectItem>
                            <SelectItem id="Bank Account Number">Financial · Commercial Bank Account</SelectItem>
                            <SelectItem id="Social Security No">Financial · Social Security No</SelectItem>
                        </Select>

                        <Input
                            label="Current Value in System (Optional)"
                            value={data.current_value}
                            onChange={(val) => setData('current_value', val)}
                            placeholder="Value currently shown..."
                            fieldClassName="h-10 rounded-xl"
                        />

                        <Input
                            label="Proposed Correct Value"
                            isRequired
                            value={data.proposed_value}
                            onChange={(val) => setData('proposed_value', val)}
                            placeholder="Enter correct information..."
                            isInvalid={Boolean(errors.proposed_value)}
                            hint={errors.proposed_value}
                            fieldClassName="h-10 rounded-xl"
                        />

                        <BoardUITextarea
                            label="Explanation / Supporting Notes"
                            value={data.explanation}
                            onChange={(val) => setData('explanation', val)}
                            rows={3}
                            autoResize
                            maxRows={8}
                            placeholder="Provide supporting context or document reference for HR..."
                        />
                    </ModalBody>

                    <ModalFooter className="border-t border-border/70 pt-3">
                        <BoardUIButton
                            type="button"
                            variant="secondary"
                            size="small"
                            onClick={() => setShowModal(false)}
                        >
                            Cancel
                        </BoardUIButton>
                        <BoardUIButton
                            type="submit"
                            variant="primary"
                            size="small"
                            disabled={processing}
                        >
                            {processing ? 'Submitting...' : 'Submit Correction'}
                        </BoardUIButton>
                    </ModalFooter>
                </form>
            </Modal>

            {/* Remove Profile Photo Confirmation Dialog */}
            <AlertDialog
                isOpen={deletePhotoOpen}
                onOpenChange={setDeletePhotoOpen}
                title="Remove Profile Photo?"
                description="Are you sure you want to delete your profile photo? Your avatar will revert to your name initials."
                variant="danger"
                cancelLabel="Cancel"
                confirmLabel="Delete Photo"
                onConfirm={confirmDeletePhoto}
            />

            {/* Leave Request Application Modal */}
            <Modal isOpen={showLeaveModal} onOpenChange={setShowLeaveModal} size="lg" className="max-h-[90vh]">
                <form onSubmit={handleLeaveSubmit} className="flex min-h-0 flex-1 flex-col gap-4">
                    <ModalHeader
                        title="Submit Official Leave Request"
                        description="Formal leave request under Ethiopian Labour Proclamation 1156/2019 and company rest policy."
                        icon={RiCalendarCheckLine}
                    />

                    <ModalBody className="space-y-4">
                        {employee.leave_balances && employee.leave_balances[0] && (
                            <div className="p-3 bg-muted/40 border border-border/80 rounded-xl flex items-center justify-between text-xs">
                                <span className="text-muted-foreground font-medium">Current Annual Balance:</span>
                                <span className="font-bold text-primary font-mono text-sm">
                                    {employee.leave_balances[0].remaining_days} Working Days
                                </span>
                            </div>
                        )}

                        <div>
                            <Select
                                label="Leave Classification"
                                isRequired
                                placeholder="Select type of leave"
                                selectedKey={leaveData.leave_type}
                                onSelectionChange={(key) => key && setLeaveData('leave_type', String(key))}
                                triggerClassName="h-10 rounded-xl text-xs"
                            >
                                <SelectItem id="Annual">Annual Statutory Rest (Art. 77)</SelectItem>
                                <SelectItem id="Sick">Sick Leave (Medical Certificate Required)</SelectItem>
                                <SelectItem id="Mourning">Mourning / Bereavement (Art. 81)</SelectItem>
                                <SelectItem id="Marriage">Marriage Leave (Art. 81)</SelectItem>
                                <SelectItem id="Paternity">Paternity Leave (Art. 81)</SelectItem>
                                <SelectItem id="Maternity">Maternity Confinement (Art. 88)</SelectItem>
                                <SelectItem id="Compassionate">Compassionate / Emergency Family</SelectItem>
                                <SelectItem id="Unpaid">Authorized Unpaid Leave</SelectItem>
                            </Select>
                            {leaveErrors.leave_type && (
                                <p className="text-xs text-destructive mt-1 font-medium">{leaveErrors.leave_type}</p>
                            )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="flex flex-col gap-1">
                                <Label isRequired>Start Date (G.C.)</Label>
                                <BoardUIDatePicker
                                    value={toCalendarDate(leaveData.start_date)}
                                    onChange={(cDate) => handleStartDateChange(cDate ? cDate.toString() : '')}
                                    aria-label="Start Date (G.C.)"
                                    className="w-full"
                                />
                                {leaveErrors.start_date && (
                                    <p className="text-xs text-destructive mt-1 font-medium">{leaveErrors.start_date}</p>
                                )}
                            </div>
                            <Input
                                label="Start Date (E.C.)"
                                isRequired
                                value={leaveData.start_date_ec}
                                onChange={(val) => setLeaveData('start_date_ec', val)}
                                placeholder="e.g. 05/03/2019 E.C."
                                isInvalid={Boolean(leaveErrors.start_date_ec)}
                                hint={leaveErrors.start_date_ec}
                                inputClassName="font-mono"
                                fieldClassName="h-10 rounded-xl"
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="flex flex-col gap-1">
                                <Label isRequired>End Date (G.C.)</Label>
                                <BoardUIDatePicker
                                    value={toCalendarDate(leaveData.end_date)}
                                    onChange={(cDate) => handleEndDateChange(cDate ? cDate.toString() : '')}
                                    aria-label="End Date (G.C.)"
                                    className="w-full"
                                />
                                {leaveErrors.end_date && (
                                    <p className="text-xs text-destructive mt-1 font-medium">{leaveErrors.end_date}</p>
                                )}
                            </div>
                            <Input
                                label="End Date (E.C.)"
                                isRequired
                                value={leaveData.end_date_ec}
                                onChange={(val) => setLeaveData('end_date_ec', val)}
                                placeholder="e.g. 10/03/2019 E.C."
                                isInvalid={Boolean(leaveErrors.end_date_ec)}
                                hint={leaveErrors.end_date_ec}
                                inputClassName="font-mono"
                                fieldClassName="h-10 rounded-xl"
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <BoardUINumberField
                                    label="Requested Working Days"
                                    aria-label="Requested Working Days"
                                    value={Number(leaveData.requested_days) || 1}
                                    onChange={(val) => setLeaveData('requested_days', String(val))}
                                    minValue={0.5}
                                    maxValue={120}
                                    step={0.5}
                                    isRequired
                                    className="w-full"
                                    fieldClassName="h-10 rounded-xl font-mono"
                                />
                                {leaveErrors.requested_days && (
                                    <p className="text-xs text-destructive mt-1 font-medium">{leaveErrors.requested_days}</p>
                                )}
                            </div>
                            <div className="flex flex-col gap-1">
                                <Label>Contact Phone on Leave</Label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 z-10 -translate-y-1/2 text-muted-foreground text-xs font-mono font-semibold pointer-events-none select-none flex items-center gap-1">
                                        <RiPhoneLine className="w-3.5 h-3.5 text-muted-foreground/80" />
                                        <span>+251</span>
                                    </span>
                                    <Input
                                        aria-label="Contact Phone on Leave"
                                        type="tel"
                                        inputMode="numeric"
                                        value={leavePhoneNational}
                                        onChange={handleLeavePhoneChange}
                                        placeholder="9XXXXXXXX"
                                        autoComplete="tel-national"
                                        inputClassName="pl-[72px] font-mono tracking-wider"
                                        fieldClassName="h-10 rounded-xl"
                                    />
                                </div>
                                {leaveErrors.contact_phone && (
                                    <p className="text-xs text-destructive mt-1 font-medium">{leaveErrors.contact_phone}</p>
                                )}
                            </div>
                        </div>

                        <Select
                            label="Handover Colleague (Optional)"
                            placeholder="Designate colleague during absence..."
                            selectedKey={leaveData.handover_employee_id || 'none'}
                            onSelectionChange={(key) => {
                                const v = key == null ? 'none' : String(key);
                                setLeaveData('handover_employee_id', v === 'none' ? '' : v);
                            }}
                            triggerClassName="h-10 rounded-xl text-xs"
                        >
                            <SelectItem id="none">None / No Handover Required</SelectItem>
                            {colleagues.map((c) => (
                                <SelectItem
                                    key={c.id}
                                    id={String(c.id)}
                                    textValue={`${c.full_name} (${c.file_no}) — ${c.position}`}
                                >
                                    {c.full_name} ({c.file_no}) — {c.position}
                                </SelectItem>
                            ))}
                        </Select>

                        <div className="flex flex-col gap-1.5">
                            <Label>Supporting Document / Certificate (PDF or Image, max 5MB)</Label>
                            <input
                                type="file"
                                accept=".pdf,.png,.jpg,.jpeg,.webp"
                                onChange={(e) => {
                                    const file = e.target.files?.[0] || null;
                                    setLeaveData('attachment', file);
                                }}
                                className="block w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-primary hover:file:bg-primary/20"
                            />
                            {leaveErrors.attachment && (
                                <p className="text-xs text-destructive mt-1 font-medium">{leaveErrors.attachment}</p>
                            )}
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <Label isRequired>Reason &amp; Justification</Label>
                                <span className="text-[11px] text-muted-foreground font-normal">
                                    {leaveData.reason.length} / 1000
                                </span>
                            </div>
                            <BoardUITextarea
                                aria-label="Reason & Justification"
                                isRequired
                                rows={3}
                                autoResize
                                maxRows={8}
                                maxLength={1000}
                                value={leaveData.reason}
                                onChange={(val) => setLeaveData('reason', val)}
                                placeholder="Provide details regarding the nature of the request, travel, or medical circumstance..."
                                isInvalid={Boolean(leaveErrors.reason)}
                                hint={leaveErrors.reason}
                            />
                        </div>
                    </ModalBody>

                    <ModalFooter className="border-t border-border/70 pt-3">
                        <BoardUIButton
                            type="button"
                            variant="secondary"
                            size="small"
                            onClick={() => setShowLeaveModal(false)}
                        >
                            Cancel
                        </BoardUIButton>
                        <BoardUIButton
                            type="submit"
                            variant="primary"
                            size="small"
                            disabled={leaveProcessing}
                        >
                            {leaveProcessing ? 'Submitting...' : 'Submit Application'}
                        </BoardUIButton>
                    </ModalFooter>
                </form>
            </Modal>

            {/* Cancel Request Confirmation Dialog */}
            <AlertDialog
                isOpen={cancelDialogOpen}
                onOpenChange={setCancelDialogOpen}
                title="Cancel Leave Application?"
                description={`Are you sure you want to cancel your leave request for ${requestToCancel?.requested_days ?? 0} day(s) from ${requestToCancel?.start_date_ec ?? ''} to ${requestToCancel?.end_date_ec ?? ''}? This action cannot be undone.`}
                variant="danger"
                cancelLabel="Keep Request"
                confirmLabel="Yes, Cancel Leave"
                onConfirm={handleCancelLeave}
            />

            {/* Premium guided self-service tour */}
            <InteractiveTour
                steps={portalTourSteps}
                isOpen={isTourOpen}
                onClose={() => setIsTourOpen(false)}
                onStepChange={handleTourStepChange}
                tourTitle="Employee self-service tour"
            />
        </AuthenticatedLayout>
    );
}
