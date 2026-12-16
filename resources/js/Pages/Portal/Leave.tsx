import { useState, useMemo, useRef, useEffect } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePageTour } from '@/Components/TourProvider';
import LeaveFoldEnvelopeStage, {
    type EnvelopeDispatchPhase,
    type LeaveDispatchSnapshot,
} from '@/Components/LeaveFoldEnvelopeStage';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/Components/ui/popover';
import { Badge } from '@/Components/ui/badge';
import { DatePicker as BoardUIDatePicker } from '@/Components/boardui/components/base/date-picker/date-picker';
import { NumberField as BoardUINumberField } from '@/Components/boardui/components/base/number-field/number-field';
import { Textarea as BoardUITextarea } from '@/Components/boardui/components/base/textarea/textarea';
import { parseDate, type CalendarDate } from '@internationalized/date';
import { RiPhoneLine, RiFileTextLine, RiSendPlaneFill, RiUploadCloud2Line } from '@remixicon/react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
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
import {
    CalendarCheck,
    Calendar,
    Clock,
    CheckCircle2,
    XCircle,
    Paperclip,
    Shield,
    Users,
    Search,
    ChevronDown,
    Check,
    FileCheck2,
    ArrowRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { gcToEc } from '@/lib/ethiopianDate';

interface Colleague {
    id: number;
    full_name: string;
    file_no: string;
    position: string;
}

interface LeaveRequestItem {
    id: number;
    leave_type: string;
    start_date: string;
    start_date_ec?: string;
    end_date: string;
    end_date_ec?: string;
    requested_days: number;
    reason: string;
    status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
    handover_employee?: {
        id: number;
        full_name: string;
        file_no: string;
        position: string;
    } | null;
    assigned_approver?: {
        id: number;
        name: string;
    } | null;
    reviewer?: {
        id: number;
        name: string;
    } | null;
    reviewer_notes?: string | null;
    attachment_path?: string | null;
    created_at: string;
}

interface EligibleApprover {
    id: number;
    name: string;
    position: string;
    department?: string | null;
    level?: string | null;
    scope?: string;
}

interface Props {
    employee: {
        id: number;
        full_name: string;
        file_no: string;
        position: string;
        department?: string;
        phone?: string;
    } | null;
    tenure: {
        years: number;
        months: number;
        days: number;
        formatted: string;
    };
    annualLeaveEntitlement: number;
    availableDays: number;
    approvedDaysTaken: number;
    pendingCount: number;
    leaveRequests: LeaveRequestItem[];
    colleagues: Colleague[];
    eligibleApprovers?: EligibleApprover[];
}

interface LeaveClassificationOption {
    value: string;
    title: string;
    article: string;
    note: string;
}

const LEAVE_CLASSIFICATIONS: LeaveClassificationOption[] = [
    { value: 'Annual', title: 'Annual Leave', article: 'Paid', note: 'Regular annual rest' },
    { value: 'Sick', title: 'Sick Leave', article: 'Medical', note: 'Certificate advised' },
    { value: 'Mourning', title: 'Bereavement', article: 'Family', note: 'Mourning leave' },
    { value: 'Marriage', title: 'Marriage', article: 'Event', note: 'Wedding leave' },
    { value: 'Paternity', title: 'Paternity', article: 'Family', note: 'Childbirth support' },
    { value: 'Maternity', title: 'Maternity', article: 'Medical', note: 'Prenatal & postnatal' },
    { value: 'Compassionate', title: 'Compassionate', article: 'Urgent', note: 'Emergency family need' },
    { value: 'Unpaid', title: 'Unpaid Leave', article: 'Special', note: 'Authorized unpaid' },
];

type LedgerStatusFilter = 'All' | 'Pending' | 'Approved' | 'Rejected';

export default function Leave({
    employee,
    tenure,
    annualLeaveEntitlement,
    availableDays,
    approvedDaysTaken,
    pendingCount,
    leaveRequests,
    colleagues,
    eligibleApprovers = [],
}: Props) {
    const [activeTab, setActiveTab] = useState<'new-request' | 'history'>('new-request');

    usePageTour('portal.leave', {
        onStepChange: (stepId) => {
            setActiveTab(stepId === 'leave-history' ? 'history' : 'new-request');
        },
    });

    const [ledgerFilter, setLedgerFilter] = useState<LedgerStatusFilter>('All');
    const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
    const [requestToCancel, setRequestToCancel] = useState<LeaveRequestItem | null>(null);
    const [approverOpen, setApproverOpen] = useState(false);
    const [approverSearch, setApproverSearch] = useState('');

    // Folding envelope dispatch animation state (never blocks or alters backend requests)
    const [dispatchPhase, setDispatchPhase] = useState<EnvelopeDispatchPhase>('idle');
    const [dispatchSnapshot, setDispatchSnapshot] = useState<LeaveDispatchSnapshot>({
        leaveType: 'Annual',
        days: '1',
        recipient: 'General HR & Executive Queue',
        dateRange: 'Scheduled Dates',
        employeeName: employee?.full_name,
    });
    const timersRef = useRef<number[]>([]);

    const clearScheduledTimers = () => {
        timersRef.current.forEach((id) => window.clearTimeout(id));
        timersRef.current = [];
    };

    useEffect(() => {
        return () => clearScheduledTimers();
    }, []);

    const sanitizePhoneNumber = (raw: string): string => {
        let digits = raw.replace(/\D/g, '');

        if (digits.startsWith('251')) {
            digits = digits.slice(3);
        }

        digits = digits.replace(/^0+/, '');

        // Ethiopian mobile numbers start with 9 (Ethio Telecom) or 7 (Safaricom)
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
    const [contactPhoneNational, setContactPhoneNational] = useState(initialPhoneNational);

    const {
        data: leaveData,
        setData: setLeaveData,
        post: postLeave,
        processing,
        errors: leaveErrors,
        reset: resetLeave,
    } = useForm({
        leave_type: 'Annual',
        start_date: '',
        start_date_ec: '',
        end_date: '',
        end_date_ec: '',
        requested_days: '1',
        reason: '',
        handover_employee_id: '',
        assigned_to_user_id: '',
        contact_phone: initialPhoneNational ? `+251${initialPhoneNational}` : '',
        attachment: null as File | null,
    });

    const selectedApprover = eligibleApprovers.find(
        (a) => String(a.id) === String(leaveData.assigned_to_user_id)
    );

    const filteredApprovers = useMemo(() => {
        const query = approverSearch.trim().toLowerCase();
        if (!query) return eligibleApprovers;
        return eligibleApprovers.filter(
            (a) =>
                a.name.toLowerCase().includes(query) ||
                a.position.toLowerCase().includes(query) ||
                (a.department && a.department.toLowerCase().includes(query))
        );
    }, [eligibleApprovers, approverSearch]);

    const filteredRequests = useMemo(() => {
        if (ledgerFilter === 'All') return leaveRequests;
        return leaveRequests.filter((item) => item.status === ledgerFilter);
    }, [leaveRequests, ledgerFilter]);

    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const sanitized = sanitizePhoneNumber(e.target.value);
        setContactPhoneNational(sanitized);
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
        if (dispatchPhase !== 'idle') return;

        clearScheduledTimers();
        const dateRange =
            leaveData.start_date_ec && leaveData.end_date_ec
                ? `${leaveData.start_date_ec} → ${leaveData.end_date_ec}`
                : leaveData.start_date && leaveData.end_date
                  ? `${leaveData.start_date} → ${leaveData.end_date}`
                  : 'Scheduled Absence';

        setDispatchSnapshot({
            leaveType: leaveData.leave_type,
            days: leaveData.requested_days || '1',
            recipient: selectedApprover ? selectedApprover.name : 'General HR & Executive Queue',
            dateRange,
            employeeName: employee?.full_name,
        });

        setDispatchPhase('folding');

        postLeave(route('portal.leave.store'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                // Choreograph fold -> top-flap seal -> aerodynamic flight before entering ledger
                const t1 = window.setTimeout(() => {
                    setDispatchPhase('sealing');
                }, 420);

                const t2 = window.setTimeout(() => {
                    setDispatchPhase('flying');
                }, 900);

                const t3 = window.setTimeout(() => {
                    resetLeave();
                    setContactPhoneNational(initialPhoneNational);
                    setDispatchPhase('idle');
                    setActiveTab('history');
                    setLedgerFilter('All');
                    toast.success('Leave application folded, sealed, and dispatched for HR review');
                }, 1720);

                timersRef.current.push(t1, t2, t3);
            },
            onError: () => {
                clearScheduledTimers();
                setDispatchPhase('idle');
                toast.error('Please resolve the errors highlighted below.');
            },
        });
    };

    const handleCancelLeave = () => {
        if (!requestToCancel) return;
        router.patch(
            route('portal.leave.cancel', requestToCancel.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    setCancelDialogOpen(false);
                    setRequestToCancel(null);
                    toast.success('Leave request cancelled');
                },
                onError: () => {
                    toast.error('Unable to cancel leave request.');
                },
            }
        );
    };

    const requestedNumber = parseFloat(leaveData.requested_days) || 0;
    const remainingAfterRequest =
        leaveData.leave_type === 'Annual' ? Math.max(0, availableDays - requestedNumber) : availableDays;
    const balanceRatio = annualLeaveEntitlement > 0 ? Math.min(100, (availableDays / annualLeaveEntitlement) * 100) : 0;

    return (
        <AuthenticatedLayout
            title="Leave Requests"
            subtitle="Compose formal leave applications and monitor real-time HR approval dispatches"
        >
            <Head title="Leave Requests - Employee Portal" />

            <div className="space-y-6">
                {/* Cobalt Textured Dispatch Hero Header (No 3 Stats Cards) */}
                <div
                    className="relative overflow-visible rounded-2xl px-6 py-6 sm:px-8 sm:py-7 text-white shadow-[0_18px_45px_rgba(2,10,28,0.16)] dark:shadow-[0_22px_50px_rgba(0,0,0,0.5)]"
                    style={{
                        backgroundImage:
                            'radial-gradient(110% 100% at 88% 12%, #1b7ae6 0%, #0066cc 34%, #092c63 72%, #041026 100%)',
                    }}
                >
                    {/* Textured Micro-Noise & Ambient Rim Layers */}
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
                        <div
                            className="absolute inset-0 opacity-[0.18] mix-blend-overlay"
                            style={{
                                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='leaveHeroNoise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23leaveHeroNoise)' opacity='0.75'/%3E%3C/svg%3E")`,
                            }}
                        />
                        <div className="absolute -top-10 -right-10 w-72 h-72 rounded-full bg-[#4da3ff]/35 blur-2xl" />
                        <div className="absolute inset-0 bg-gradient-to-tr from-[#030d20]/85 via-[#061c42]/30 to-transparent" />
                        <div className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/15" />
                    </div>

                    <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                        <div className="space-y-4 max-w-2xl">
                            <div>
                                <h2 className="text-2xl sm:text-[32px] font-semibold tracking-tight leading-tight text-white">
                                    {activeTab === 'new-request'
                                        ? 'Request Leave'
                                        : 'Leave History & Approval Ledger'}
                                </h2>
                                <p className="text-xs sm:text-sm text-blue-100/85 mt-1.5 leading-relaxed">
                                    {activeTab === 'new-request'
                                        ? 'Select your leave category, schedule your dates, and send your request directly for review.'
                                        : 'Track submitted requests, review manager decisions, and manage pending leave.'}
                                </p>
                            </div>

                            {/* Compact Inline Balance Telemetry Strip + Mode Switcher */}
                            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                                <div className="inline-flex items-center gap-1 rounded-full bg-[#041430]/65 border border-white/15 p-1 backdrop-blur-md">
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('new-request')}
                                        className={`relative px-4 py-1.5 rounded-full text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                                            activeTab === 'new-request'
                                                ? 'text-[#0066cc]'
                                                : 'text-blue-100/85 hover:text-white'
                                        }`}
                                    >
                                        {activeTab === 'new-request' && (
                                            <motion.span
                                                layoutId="portalLeaveHeroTab"
                                                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                                className="absolute inset-0 rounded-full bg-white shadow-xs"
                                            />
                                        )}
                                        <CalendarCheck className="relative z-10 w-3.5 h-3.5" />
                                        <span className="relative z-10">Request Leave</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('history')}
                                        className={`relative px-4 py-1.5 rounded-full text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                                            activeTab === 'history'
                                                ? 'text-[#0066cc]'
                                                : 'text-blue-100/85 hover:text-white'
                                        }`}
                                    >
                                        {activeTab === 'history' && (
                                            <motion.span
                                                layoutId="portalLeaveHeroTab"
                                                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                                className="absolute inset-0 rounded-full bg-white shadow-xs"
                                            />
                                        )}
                                        <Clock className="relative z-10 w-3.5 h-3.5" />
                                        <span className="relative z-10">Leave Ledger</span>
                                        <span
                                            className={`relative z-10 px-1.5 py-0.5 text-[10px] font-bold rounded-full ${
                                                activeTab === 'history'
                                                    ? 'bg-[#0066cc]/12 text-[#0066cc]'
                                                    : 'bg-white/15 text-white'
                                            }`}
                                        >
                                            {leaveRequests.length}
                                        </span>
                                    </button>
                                </div>

                                {/* Inline Compact Entitlement Reference */}
                                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-xs text-blue-50 backdrop-blur-sm">
                                    <span className="font-semibold text-white">{availableDays} days</span>
                                    <span className="text-blue-200/80">available of {annualLeaveEntitlement}</span>
                                    {pendingCount > 0 && (
                                        <span className="ml-1 pl-2 border-l border-white/20 text-amber-200 font-medium">
                                            {pendingCount} pending
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Pop-Out 3D Transparent Dispatch Illustration */}
                        <motion.div
                            animate={{ y: [0, -6, 0] }}
                            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                            className="hidden sm:flex items-center justify-center shrink-0 lg:-my-6 lg:-mr-2 pointer-events-none select-none"
                        >
                            <img
                                src="/images/illustrations/portal-leave-hero.png"
                                alt="Leave Application Envelope Dispatch"
                                className="w-36 h-36 lg:w-44 lg:h-44 object-contain drop-shadow-[0_22px_28px_rgba(3,17,43,0.48)]"
                            />
                        </motion.div>
                    </div>
                </div>

                {/* Main Content Area */}
                <AnimatePresence mode="wait">
                    {activeTab === 'new-request' ? (
                        <motion.div
                            key="tab-new-request"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.2 }}
                        >
                            {dispatchPhase !== 'idle' ? (
                                <LeaveFoldEnvelopeStage phase={dispatchPhase} snapshot={dispatchSnapshot} />
                            ) : (
                                <form onSubmit={handleLeaveSubmit} className="space-y-9 sm:space-y-10 pt-3">
                                    {/* SECTION 1: Leave Classification & Routing */}
                                    <div data-tour="leave-routing-section" className="group relative overflow-visible rounded-2xl border border-[#e0e0e0] dark:border-border/80 bg-white dark:bg-card p-6 sm:p-8 shadow-[0_10px_30px_rgba(2,10,28,0.04)] space-y-6">
                                        <div className="pointer-events-none absolute -top-5 -left-2 sm:-top-6 sm:-left-3 z-10">
                                            <img
                                                src="/images/illustrations/portal-leave-classification.png"
                                                alt="Leave Classification Icon"
                                                className="h-24 w-24 sm:h-28 sm:w-28 object-contain object-left-top select-none transition-transform duration-300 ease-out group-hover:scale-[1.05] drop-shadow-[0_18px_26px_rgba(2,10,28,0.34)]"
                                            />
                                        </div>
                                        <div className="pl-20 sm:pl-20 -mt-1 min-h-[3.75rem] flex flex-col justify-center">
                                            <h3 className="text-lg sm:text-xl font-bold tracking-tight text-[#1d1d1f] dark:text-foreground">
                                                Leave Classification &amp; Routing
                                            </h3>
                                            <p className="text-xs sm:text-sm text-[#7a7a7a] dark:text-muted-foreground mt-0.5">
                                                Choose your leave type and route to an approving manager or colleague.
                                            </p>
                                        </div>

                                            {/* Visual Quick-Pick Grid for Statutory Leave Types */}
                                            <div className="space-y-2">
                                                <Label
                                                    htmlFor="leave_type"
                                                    className="text-xs font-semibold text-[#1d1d1f] dark:text-foreground flex items-center gap-1"
                                                >
                                                    <span>Leave Classification</span>
                                                    <span className="text-destructive">*</span>
                                                </Label>

                                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                                    {LEAVE_CLASSIFICATIONS.map((opt) => {
                                                        const active = leaveData.leave_type === opt.value;
                                                        return (
                                                            <button
                                                                key={opt.value}
                                                                type="button"
                                                                onClick={() => setLeaveData('leave_type', opt.value)}
                                                                className={`group text-left rounded-xl p-3 border transition-all cursor-pointer ${
                                                                    active
                                                                        ? 'bg-[#0066cc]/[0.06] dark:bg-[#0066cc]/20 border-[#0066cc] ring-2 ring-[#0066cc]/15 shadow-2xs'
                                                                        : 'bg-[#fafafc] dark:bg-background/60 border-[#e0e0e0] dark:border-border/70 hover:border-[#0066cc]/45 hover:bg-white dark:hover:bg-muted/40'
                                                                }`}
                                                            >
                                                                <div className="flex items-center justify-between gap-1.5">
                                                                    <span
                                                                        className={`text-xs font-semibold truncate ${
                                                                            active
                                                                                ? 'text-[#0066cc] dark:text-sky-300'
                                                                                : 'text-[#1d1d1f] dark:text-foreground'
                                                                        }`}
                                                                    >
                                                                        {opt.title}
                                                                    </span>
                                                                    <span
                                                                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full shrink-0 ${
                                                                            active
                                                                                ? 'bg-[#0066cc] text-white font-semibold'
                                                                                : 'bg-muted text-muted-foreground'
                                                                        }`}
                                                                    >
                                                                        {opt.article}
                                                                    </span>
                                                                </div>
                                                                <p className="text-[11px] text-[#7a7a7a] dark:text-muted-foreground mt-1 truncate">
                                                                    {opt.note}
                                                                </p>
                                                            </button>
                                                        );
                                                    })}
                                                </div>

                                                {/* Screen-reader / keyboard compatible Select synced identically */}
                                                <input type="hidden" id="leave_type" value={leaveData.leave_type} />
                                                {leaveErrors.leave_type && (
                                                    <p className="text-xs text-destructive font-medium">{leaveErrors.leave_type}</p>
                                                )}
                                            </div>

                                            {/* Routing Row: Approving Person & Relief Officer */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
                                                <div className="p-4 rounded-xl border border-[#e0e0e0] dark:border-border/80 bg-[#fafafc] dark:bg-muted/20 space-y-2.5 flex flex-col justify-between">
                                                    <Label
                                                        htmlFor="assigned_to_user_id"
                                                        className="text-xs font-semibold text-[#1d1d1f] dark:text-foreground flex flex-col"
                                                    >
                                                        <span className="flex items-center gap-1.5">
                                                            <Shield className="w-3.5 h-3.5 text-[#0066cc]" />
                                                            <span>Direct Request To (Approver)</span>
                                                        </span>
                                                        <span className="text-[11px] font-normal text-[#7a7a7a] dark:text-muted-foreground mt-0.5">
                                                            Optional · routes to specific manager or general HR
                                                        </span>
                                                    </Label>

                                                    <Popover open={approverOpen} onOpenChange={setApproverOpen}>
                                                        <PopoverTrigger asChild>
                                                            <button
                                                                type="button"
                                                                id="assigned_to_user_id"
                                                                role="combobox"
                                                                aria-expanded={approverOpen}
                                                                className="w-full h-11 px-3.5 rounded-xl border border-[#e0e0e0] dark:border-border bg-white dark:bg-card text-foreground text-xs shadow-2xs hover:border-[#0066cc]/50 flex items-center justify-between text-left transition-all focus:outline-hidden focus:ring-2 focus:ring-[#0066cc]/30 cursor-pointer"
                                                            >
                                                                {selectedApprover ? (
                                                                    <div className="flex items-center gap-2 truncate">
                                                                        <span className="font-semibold text-foreground truncate">
                                                                            {selectedApprover.name}
                                                                        </span>
                                                                        <span className="text-muted-foreground text-[11px] truncate">
                                                                            — {selectedApprover.position}{' '}
                                                                            {selectedApprover.department
                                                                                ? `(${selectedApprover.department})`
                                                                                : ''}
                                                                        </span>
                                                                    </div>
                                                                ) : (
                                                                    <div className="flex items-center gap-2 truncate">
                                                                        <span className="font-semibold text-foreground">
                                                                            General HR &amp; Executive Queue
                                                                        </span>
                                                                        <span className="text-muted-foreground text-[11px]">
                                                                            (Default Broadcast)
                                                                        </span>
                                                                    </div>
                                                                )}
                                                                <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0 ml-2" />
                                                            </button>
                                                        </PopoverTrigger>

                                                        <PopoverContent
                                                            align="start"
                                                            className="w-[var(--radix-popover-trigger-width)] min-w-[320px] max-w-[520px] p-0 bg-card border border-border shadow-lg rounded-xl overflow-hidden z-50 text-foreground"
                                                        >
                                                            <div className="p-2.5 border-b border-border/80 bg-muted/30 flex items-center gap-2">
                                                                <Search className="w-4 h-4 text-muted-foreground shrink-0 ml-1" />
                                                                <input
                                                                    type="text"
                                                                    value={approverSearch}
                                                                    onChange={(e) => setApproverSearch(e.target.value)}
                                                                    placeholder="Search approver by name, position, or department..."
                                                                    className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground outline-hidden border-none p-0 focus:ring-0"
                                                                    autoFocus
                                                                />
                                                                {approverSearch && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setApproverSearch('')}
                                                                        className="text-xs text-muted-foreground hover:text-foreground px-1"
                                                                    >
                                                                        ✕
                                                                    </button>
                                                                )}
                                                            </div>

                                                            <div className="max-h-64 overflow-y-auto p-1.5 divide-y divide-border/40">
                                                                {!approverSearch && (
                                                                    <div className="pb-1">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                setLeaveData('assigned_to_user_id', '');
                                                                                setApproverOpen(false);
                                                                            }}
                                                                            className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer ${
                                                                                !leaveData.assigned_to_user_id
                                                                                    ? 'bg-[#0066cc]/10 text-[#0066cc] font-semibold'
                                                                                    : 'hover:bg-muted/60 text-foreground'
                                                                            }`}
                                                                        >
                                                                            <div>
                                                                                <div className="font-semibold">
                                                                                    General HR &amp; Executive Queue
                                                                                </div>
                                                                                <div className="text-[11px] text-muted-foreground">
                                                                                    Default broadcast to authorized reviewers
                                                                                </div>
                                                                            </div>
                                                                            {!leaveData.assigned_to_user_id && (
                                                                                <Check className="w-4 h-4 text-[#0066cc] shrink-0" />
                                                                            )}
                                                                        </button>
                                                                    </div>
                                                                )}

                                                                <div className="pt-1 space-y-0.5">
                                                                    {filteredApprovers.length === 0 ? (
                                                                        <div className="py-6 px-4 text-center text-xs text-muted-foreground">
                                                                            No leadership personnel found matching &ldquo;{approverSearch}&rdquo;
                                                                        </div>
                                                                    ) : (
                                                                        filteredApprovers.map((appr) => {
                                                                            const isSelected =
                                                                                String(appr.id) ===
                                                                                String(leaveData.assigned_to_user_id);
                                                                            return (
                                                                                <button
                                                                                    key={appr.id}
                                                                                    type="button"
                                                                                    onClick={() => {
                                                                                        setLeaveData(
                                                                                            'assigned_to_user_id',
                                                                                            String(appr.id)
                                                                                        );
                                                                                        setApproverOpen(false);
                                                                                        setApproverSearch('');
                                                                                    }}
                                                                                    className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer ${
                                                                                        isSelected
                                                                                            ? 'bg-[#0066cc]/10 text-[#0066cc] font-semibold'
                                                                                            : 'hover:bg-muted/60 text-foreground'
                                                                                    }`}
                                                                                >
                                                                                    <div className="truncate pr-2">
                                                                                        <div className="font-semibold text-foreground flex items-center gap-1.5 truncate">
                                                                                            <span>{appr.name}</span>
                                                                                            {appr.level && (
                                                                                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-mono">
                                                                                                    {appr.level}
                                                                                                </span>
                                                                                            )}
                                                                                        </div>
                                                                                        <div className="text-[11px] text-muted-foreground truncate">
                                                                                            {appr.position}{' '}
                                                                                            {appr.department
                                                                                                ? `· ${appr.department}`
                                                                                                : ''}
                                                                                        </div>
                                                                                    </div>
                                                                                    {isSelected && (
                                                                                        <Check className="w-4 h-4 text-[#0066cc] shrink-0" />
                                                                                    )}
                                                                                </button>
                                                                            );
                                                                        })
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </PopoverContent>
                                                    </Popover>

                                                    {leaveErrors.assigned_to_user_id && (
                                                        <p className="text-xs text-destructive font-medium">
                                                            {leaveErrors.assigned_to_user_id}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="p-4 rounded-xl border border-[#e0e0e0] dark:border-border/80 bg-[#fafafc] dark:bg-muted/20 space-y-2.5 flex flex-col justify-between">
                                                    <Label
                                                        htmlFor="handover_employee_id"
                                                        className="text-xs font-semibold text-[#1d1d1f] dark:text-foreground flex flex-col"
                                                    >
                                                        <span className="flex items-center gap-1.5">
                                                            <Users className="w-3.5 h-3.5 text-[#0066cc]" />
                                                            <span>Designated Relief / Handover Colleague</span>
                                                        </span>
                                                        <span className="text-[11px] font-normal text-[#7a7a7a] dark:text-muted-foreground mt-0.5">
                                                            Optional · colleague covering urgent operational duties
                                                        </span>
                                                    </Label>

                                                    <Select
                                                        value={leaveData.handover_employee_id || '__none__'}
                                                        onValueChange={(val) =>
                                                            setLeaveData(
                                                                'handover_employee_id',
                                                                val === '__none__' ? '' : val
                                                            )
                                                        }
                                                    >
                                                        <SelectTrigger
                                                            id="handover_employee_id"
                                                            className="w-full h-11 px-3.5 rounded-xl border border-[#e0e0e0] dark:border-border bg-white dark:bg-card text-foreground text-xs shadow-2xs hover:border-[#0066cc]/50"
                                                        >
                                                            <SelectValue placeholder="None / Independent Operational Role" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="__none__">
                                                                None / Independent Operational Role
                                                            </SelectItem>
                                                            {colleagues.map((c) => (
                                                                <SelectItem key={c.id} value={String(c.id)}>
                                                                    {c.full_name} ({c.file_no}) — {c.position}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>

                                                    {leaveErrors.handover_employee_id && (
                                                        <p className="text-xs text-destructive font-medium">
                                                            {leaveErrors.handover_employee_id}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                    </div>

                                    {/* SECTION 2: Dual Calendar Schedule & Duration */}
                                    <div data-tour="leave-schedule-section" className="group relative overflow-visible rounded-2xl border border-[#e0e0e0] dark:border-border/80 bg-white dark:bg-card p-6 sm:p-8 shadow-[0_10px_30px_rgba(2,10,28,0.04)] space-y-6">
                                        <div className="pointer-events-none absolute -top-5 -left-2 sm:-top-6 sm:-left-3 z-10">
                                            <img
                                                src="/images/illustrations/onboard-step-3-dates.png"
                                                alt="Schedule Calendar Icon"
                                                className="h-24 w-24 sm:h-28 sm:w-28 object-contain object-left-top select-none transition-transform duration-300 ease-out group-hover:scale-[1.05] drop-shadow-[0_18px_26px_rgba(2,10,28,0.34)]"
                                            />
                                        </div>
                                        <div className="pl-20 sm:pl-20 -mt-1 min-h-[3.75rem] flex flex-col justify-center">
                                            <h3 className="text-lg sm:text-xl font-bold tracking-tight text-[#1d1d1f] dark:text-foreground">
                                                Schedule &amp; Contact Window
                                            </h3>
                                            <p className="text-xs sm:text-sm text-[#7a7a7a] dark:text-muted-foreground mt-0.5">
                                                Gregorian dates sync automatically to Ethiopian Calendar (E.C.) equivalents.
                                            </p>
                                        </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                                {/* Commencement Date */}
                                                <div className="p-4 rounded-xl border border-[#e0e0e0] dark:border-border/80 bg-[#fafafc] dark:bg-muted/20 space-y-3">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs font-semibold text-[#1d1d1f] dark:text-foreground flex items-center gap-1.5">
                                                            <Calendar className="w-3.5 h-3.5 text-[#0066cc]" />
                                                            <span>Commencement Date</span>
                                                            <span className="text-destructive">*</span>
                                                        </span>
                                                        {leaveData.start_date_ec && (
                                                            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#0066cc] bg-[#0066cc]/10 border border-[#0066cc]/20 px-2 py-0.5 rounded-full">
                                                                🇪🇹 {leaveData.start_date_ec}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="space-y-1">
                                                        <Label
                                                            htmlFor="start_date"
                                                            className="text-[11px] font-medium text-[#7a7a7a] dark:text-muted-foreground block"
                                                        >
                                                            Gregorian Calendar (G.C.)
                                                        </Label>
                                                        <BoardUIDatePicker
                                                            value={toCalendarDate(leaveData.start_date)}
                                                            onChange={(cDate) =>
                                                                handleStartDateChange(cDate ? cDate.toString() : '')
                                                            }
                                                            aria-label="Commencement Date (G.C.)"
                                                            className="w-full h-10 px-3 rounded-lg border border-[#e0e0e0] dark:border-border bg-white dark:bg-background text-foreground text-xs shadow-2xs justify-start"
                                                        />
                                                        {leaveErrors.start_date && (
                                                            <p className="text-xs text-destructive font-medium">
                                                                {leaveErrors.start_date}
                                                            </p>
                                                        )}
                                                    </div>

                                                    <div className="space-y-1">
                                                        <Label
                                                            htmlFor="start_date_ec"
                                                            className="text-[11px] font-medium text-[#7a7a7a] dark:text-muted-foreground block"
                                                        >
                                                            Ethiopian Calendar (E.C.)
                                                        </Label>
                                                        <Input
                                                            id="start_date_ec"
                                                            required
                                                            value={leaveData.start_date_ec}
                                                            onChange={(e) => setLeaveData('start_date_ec', e.target.value)}
                                                            placeholder="DD/MM/YYYY E.C."
                                                            className="w-full h-10 px-3 rounded-lg border border-[#e0e0e0] dark:border-border bg-white dark:bg-background text-foreground text-xs font-mono shadow-2xs"
                                                        />
                                                        {leaveErrors.start_date_ec && (
                                                            <p className="text-xs text-destructive font-medium">
                                                                {leaveErrors.start_date_ec}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Conclusion Date */}
                                                <div className="p-4 rounded-xl border border-[#e0e0e0] dark:border-border/80 bg-[#fafafc] dark:bg-muted/20 space-y-3">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs font-semibold text-[#1d1d1f] dark:text-foreground flex items-center gap-1.5">
                                                            <Calendar className="w-3.5 h-3.5 text-[#0066cc]" />
                                                            <span>Conclusion Date</span>
                                                            <span className="text-destructive">*</span>
                                                        </span>
                                                        {leaveData.end_date_ec && (
                                                            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#0066cc] bg-[#0066cc]/10 border border-[#0066cc]/20 px-2 py-0.5 rounded-full">
                                                                🇪🇹 {leaveData.end_date_ec}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="space-y-1">
                                                        <Label
                                                            htmlFor="end_date"
                                                            className="text-[11px] font-medium text-[#7a7a7a] dark:text-muted-foreground block"
                                                        >
                                                            Gregorian Calendar (G.C.)
                                                        </Label>
                                                        <BoardUIDatePicker
                                                            value={toCalendarDate(leaveData.end_date)}
                                                            onChange={(cDate) =>
                                                                handleEndDateChange(cDate ? cDate.toString() : '')
                                                            }
                                                            aria-label="Conclusion Date (G.C.)"
                                                            className="w-full h-10 px-3 rounded-lg border border-[#e0e0e0] dark:border-border bg-white dark:bg-background text-foreground text-xs shadow-2xs justify-start"
                                                        />
                                                        {leaveErrors.end_date && (
                                                            <p className="text-xs text-destructive font-medium">
                                                                {leaveErrors.end_date}
                                                            </p>
                                                        )}
                                                    </div>

                                                    <div className="space-y-1">
                                                        <Label
                                                            htmlFor="end_date_ec"
                                                            className="text-[11px] font-medium text-[#7a7a7a] dark:text-muted-foreground block"
                                                        >
                                                            Ethiopian Calendar (E.C.)
                                                        </Label>
                                                        <Input
                                                            id="end_date_ec"
                                                            required
                                                            value={leaveData.end_date_ec}
                                                            onChange={(e) => setLeaveData('end_date_ec', e.target.value)}
                                                            placeholder="DD/MM/YYYY E.C."
                                                            className="w-full h-10 px-3 rounded-lg border border-[#e0e0e0] dark:border-border bg-white dark:bg-background text-foreground text-xs font-mono shadow-2xs"
                                                        />
                                                        {leaveErrors.end_date_ec && (
                                                            <p className="text-xs text-destructive font-medium">
                                                                {leaveErrors.end_date_ec}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Working Days & Emergency Contact */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                                <div className="space-y-2">
                                                    <Label
                                                        htmlFor="requested_days"
                                                        className="text-xs font-semibold text-[#1d1d1f] dark:text-foreground flex items-center justify-between"
                                                    >
                                                        <span className="flex items-center gap-1">
                                                            <span>Working Days Requested</span>
                                                            <span className="text-destructive">*</span>
                                                        </span>
                                                        {leaveData.leave_type === 'Annual' && (
                                                            <span className="text-[11px] font-medium text-[#7a7a7a] dark:text-muted-foreground">
                                                                Balance after:{' '}
                                                                <strong
                                                                    className={
                                                                        remainingAfterRequest > 0
                                                                            ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                                                            : 'text-amber-600 font-semibold'
                                                                    }
                                                                >
                                                                    {remainingAfterRequest} days
                                                                </strong>
                                                            </span>
                                                        )}
                                                    </Label>
                                                    <BoardUINumberField
                                                        id="requested_days"
                                                        aria-label="Working Days Requested"
                                                        value={Number(leaveData.requested_days) || 1}
                                                        onChange={(val) => setLeaveData('requested_days', String(val))}
                                                        minValue={0.5}
                                                        maxValue={120}
                                                        step={0.5}
                                                        isRequired
                                                        className="w-full"
                                                        fieldClassName="h-11 rounded-xl border border-[#e0e0e0] dark:border-border bg-white dark:bg-card text-foreground text-xs font-mono shadow-2xs hover:border-[#0066cc]/50"
                                                    />
                                                    <div className="h-1.5 w-full rounded-full bg-muted/70 overflow-hidden">
                                                        <div
                                                            className="h-full rounded-full bg-gradient-to-r from-[#38bdf8] to-[#0066cc] transition-all duration-300"
                                                            style={{ width: `${balanceRatio}%` }}
                                                        />
                                                    </div>
                                                    {leaveErrors.requested_days && (
                                                        <p className="text-xs text-destructive font-medium">
                                                            {leaveErrors.requested_days}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="space-y-2">
                                                    <Label
                                                        htmlFor="contact_phone"
                                                        className="text-xs font-semibold text-[#1d1d1f] dark:text-foreground flex items-center gap-1"
                                                    >
                                                        <span>Contact Phone During Absence</span>
                                                        <span className="text-[#7a7a7a] dark:text-muted-foreground font-normal text-[11px]">
                                                            (Emergency)
                                                        </span>
                                                    </Label>
                                                    <div className="relative group">
                                                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-mono font-semibold pointer-events-none select-none flex items-center gap-1">
                                                            <RiPhoneLine className="w-3.5 h-3.5 text-[#0066cc]" />
                                                            <span>+251</span>
                                                        </span>
                                                        <Input
                                                            id="contact_phone"
                                                            type="tel"
                                                            inputMode="numeric"
                                                            value={contactPhoneNational}
                                                            onChange={handlePhoneChange}
                                                            placeholder="9XXXXXXXX"
                                                            autoComplete="tel-national"
                                                            className="w-full h-11 pl-[76px] pr-3.5 rounded-xl border border-[#e0e0e0] dark:border-border bg-white dark:bg-card text-foreground text-xs font-mono tracking-wider shadow-2xs hover:border-[#0066cc]/50 focus-visible:ring-[#0066cc]"
                                                        />
                                                    </div>
                                                    {leaveErrors.contact_phone && (
                                                        <p className="text-xs text-destructive font-medium">
                                                            {leaveErrors.contact_phone}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                    </div>

                                    {/* SECTION 3: Handover Brief & Supporting Documentation */}
                                    <div className="group relative overflow-visible rounded-2xl border border-[#e0e0e0] dark:border-border/80 bg-white dark:bg-card shadow-[0_10px_30px_rgba(2,10,28,0.04)]">
                                        <div className="pointer-events-none absolute -top-5 -left-2 sm:-top-6 sm:-left-3 z-10">
                                            <img
                                                src="/images/illustrations/portal-leave-attachment.png"
                                                alt="Supporting Document Icon"
                                                className="h-24 w-24 sm:h-28 sm:w-28 object-contain object-left-top select-none transition-transform duration-300 ease-out group-hover:scale-[1.05] drop-shadow-[0_18px_26px_rgba(2,10,28,0.34)]"
                                            />
                                        </div>
                                        <div className="p-6 sm:p-8 space-y-6">
                                            <div className="pl-20 sm:pl-20 -mt-1 min-h-[3.75rem] flex flex-col justify-center">
                                                <h3 className="text-lg sm:text-xl font-bold tracking-tight text-[#1d1d1f] dark:text-foreground">
                                                    Handover Brief &amp; Documentation
                                                </h3>
                                                <p className="text-xs sm:text-sm text-[#7a7a7a] dark:text-muted-foreground mt-0.5">
                                                    Share operational continuity notes and enclose any supporting files.
                                                </p>
                                            </div>

                                            <div className="space-y-1.5">
                                                <Label
                                                    htmlFor="reason"
                                                    className="text-xs font-semibold text-[#1d1d1f] dark:text-foreground flex items-center justify-between"
                                                >
                                                    <span className="flex items-center gap-1">
                                                        <span>Reason &amp; Handover Notes</span>
                                                        <span className="text-destructive">*</span>
                                                    </span>
                                                    <span className="text-[11px] text-[#7a7a7a] dark:text-muted-foreground font-normal font-mono">
                                                        {leaveData.reason.length} / 1000
                                                    </span>
                                                </Label>
                                                <BoardUITextarea
                                                    id="reason"
                                                    aria-label="Reason & Handover Notes"
                                                    isRequired
                                                    rows={3}
                                                    autoResize
                                                    maxRows={8}
                                                    maxLength={1000}
                                                    value={leaveData.reason}
                                                    onChange={(val) => setLeaveData('reason', val)}
                                                    placeholder="State the operational reason for leave, emergency reachability, and clear handover notes for your relief colleague..."
                                                    fieldClassName="p-3.5 rounded-xl border border-[#e0e0e0] dark:border-border bg-white dark:bg-card text-foreground shadow-2xs hover:border-[#0066cc]/50"
                                                    className="text-xs leading-relaxed"
                                                />
                                                {leaveErrors.reason && (
                                                    <p className="text-xs text-destructive font-medium">{leaveErrors.reason}</p>
                                                )}
                                            </div>

                                            {/* Attachment Dropzone */}
                                            <div className="space-y-2">
                                                <div className="flex items-center justify-between">
                                                    <Label className="text-xs font-semibold text-[#1d1d1f] dark:text-foreground flex items-center gap-1.5">
                                                        <RiFileTextLine className="w-3.5 h-3.5 text-[#0066cc]" />
                                                        <span>Supporting Document / Medical Note</span>
                                                        <span className="text-[11px] font-normal text-muted-foreground">
                                                            (Optional)
                                                        </span>
                                                    </Label>
                                                    <span className="text-[11px] text-muted-foreground">
                                                        PDF, PNG, JPG, WEBP (Max 5MB)
                                                    </span>
                                                </div>

                                                {!leaveData.attachment ? (
                                                    <label
                                                        htmlFor="leave-attachment-input"
                                                        className="group relative flex flex-col sm:flex-row items-center justify-between gap-4 py-5 px-5 rounded-xl border border-dashed border-[#d0d5dd] dark:border-border hover:border-[#0066cc] bg-[#fafafc] dark:bg-muted/20 hover:bg-[#0066cc]/[0.03] transition-all cursor-pointer"
                                                    >
                                                        <Input
                                                            id="leave-attachment-input"
                                                            type="file"
                                                            accept=".pdf,.png,.jpg,.jpeg,.webp"
                                                            className="sr-only"
                                                            onChange={(e) => {
                                                                const file = e.target.files?.[0] || null;
                                                                if (file) setLeaveData('attachment', file);
                                                            }}
                                                        />
                                                        <div className="flex items-center gap-3.5 text-left">
                                                            <div className="w-11 h-11 rounded-xl bg-white dark:bg-card border border-[#e0e0e0] dark:border-border flex items-center justify-center text-[#0066cc] group-hover:scale-105 transition-transform shadow-2xs shrink-0">
                                                                <RiUploadCloud2Line className="w-5 h-5" />
                                                            </div>
                                                            <div>
                                                                <p className="text-xs font-semibold text-[#1d1d1f] dark:text-foreground">
                                                                    <span className="text-[#0066cc] underline underline-offset-2">
                                                                        Choose file to enclose
                                                                    </span>{' '}
                                                                    or drop document here
                                                                </p>
                                                                <p className="text-[11px] text-[#7a7a7a] dark:text-muted-foreground mt-0.5">
                                                                    Medical release certificate, marriage notice, or statutory authorization
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <span className="text-[11px] font-semibold text-[#0066cc] px-3 py-1.5 rounded-full bg-[#0066cc]/10 shrink-0">
                                                            Browse
                                                        </span>
                                                    </label>
                                                ) : (
                                                    <div className="flex items-center justify-between p-3.5 rounded-xl border border-[#0066cc]/30 bg-[#0066cc]/[0.04] dark:bg-[#0066cc]/10">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-10 h-10 rounded-lg bg-[#0066cc] text-white flex items-center justify-center shrink-0 shadow-xs">
                                                                <FileCheck2 className="w-5 h-5" />
                                                            </div>
                                                            <div>
                                                                <p className="text-xs font-semibold text-foreground tracking-tight">
                                                                    {leaveData.attachment.name}
                                                                </p>
                                                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                                                    {(leaveData.attachment.size / (1024 * 1024)).toFixed(2)} MB ·
                                                                    Enclosed with dispatch packet
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => setLeaveData('attachment', null)}
                                                            className="px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 rounded-lg transition-colors cursor-pointer"
                                                        >
                                                            Remove
                                                        </button>
                                                    </div>
                                                )}
                                                {leaveErrors.attachment && (
                                                    <p className="text-xs text-destructive font-medium">
                                                        {leaveErrors.attachment}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Action Submit Bar */}
                                        <div data-tour="leave-submit-bar" className="px-6 py-5 sm:px-8 border-t border-[#f0f0f0] dark:border-border/70 rounded-b-2xl bg-[#fafafc] dark:bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-4">
                                            <div className="flex items-center gap-2.5 text-xs text-[#7a7a7a] dark:text-muted-foreground">
                                                <CheckCircle2 className="w-4 h-4 text-[#0066cc] shrink-0" />
                                                <span>
                                                    Routing{' '}
                                                    <strong className="font-semibold text-[#1d1d1f] dark:text-foreground">
                                                        {requestedNumber} {requestedNumber === 1 ? 'day' : 'days'}
                                                    </strong>{' '}
                                                    ({leaveData.leave_type}) to{' '}
                                                    <strong className="font-semibold text-[#1d1d1f] dark:text-foreground">
                                                        {selectedApprover ? selectedApprover.name : 'General HR Queue'}
                                                    </strong>
                                                </span>
                                            </div>
                                            <button
                                                type="submit"
                                                disabled={processing}
                                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#0066cc] hover:bg-[#0071e3] text-white px-7 py-2.5 text-xs font-semibold shadow-[0_8px_20px_rgba(0,102,204,0.28)] transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                                            >
                                                <RiSendPlaneFill className="w-3.5 h-3.5" />
                                                <span>
                                                    {processing
                                                        ? 'Preparing Envelope...'
                                                        : 'Submit Formal Leave Application'}
                                                </span>
                                            </button>
                                        </div>
                                    </div>
                                </form>
                            )}
                        </motion.div>
                    ) : (
                        <motion.div
                            key="tab-history"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.2 }}
                            className="rounded-2xl border border-[#e0e0e0] dark:border-border/80 bg-white dark:bg-card shadow-[0_10px_30px_rgba(2,10,28,0.04)] overflow-hidden"
                        >
                            {/* Ledger Toolbar & Filter Pills */}
                            <div className="px-6 py-4 border-b border-[#f0f0f0] dark:border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <img
                                        src="/images/illustrations/empty-leave.png"
                                        alt="Leave Ledger"
                                        className="w-9 h-9 object-contain shrink-0"
                                    />
                                    <div>
                                        <h3 className="text-sm sm:text-base font-semibold text-[#1d1d1f] dark:text-foreground">
                                            Official Approval Ledger
                                        </h3>
                                        <p className="text-xs text-[#7a7a7a] dark:text-muted-foreground">
                                            {approvedDaysTaken} approved days logged · {leaveRequests.length} total dispatches
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                    {(['All', 'Pending', 'Approved', 'Rejected'] as LedgerStatusFilter[]).map((status) => {
                                        const count =
                                            status === 'All'
                                                ? leaveRequests.length
                                                : leaveRequests.filter((r) => r.status === status).length;
                                        const active = ledgerFilter === status;
                                        return (
                                            <button
                                                key={status}
                                                type="button"
                                                onClick={() => setLedgerFilter(status)}
                                                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                                                    active
                                                        ? 'bg-[#0066cc] text-white shadow-2xs'
                                                        : 'bg-[#fafafc] dark:bg-muted/50 text-[#333333] dark:text-muted-foreground border border-[#e0e0e0] dark:border-border hover:border-[#0066cc]/40'
                                                }`}
                                            >
                                                <span>{status}</span>
                                                <span
                                                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                                                        active ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'
                                                    }`}
                                                >
                                                    {count}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {filteredRequests.length === 0 ? (
                                <div className="py-14 px-6 text-center">
                                    <img
                                        src="/images/illustrations/empty-leave.png"
                                        alt="No Leave Requests"
                                        className="w-24 h-24 mx-auto object-contain mb-4 opacity-90"
                                    />
                                    <p className="text-sm font-semibold text-[#1d1d1f] dark:text-foreground">
                                        {ledgerFilter === 'All'
                                            ? 'No Leave Dispatches Yet'
                                            : `No ${ledgerFilter} Leave Requests`}
                                    </p>
                                    <p className="text-xs text-[#7a7a7a] dark:text-muted-foreground mt-1 max-w-sm mx-auto">
                                        {ledgerFilter === 'All'
                                            ? 'Submit your first leave application to watch it fold, seal, and enter your ledger.'
                                            : 'Switch status filter or compose a new leave request.'}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('new-request')}
                                        className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#0066cc] hover:bg-[#0071e3] text-white px-5 py-2 text-xs font-semibold transition-all cursor-pointer"
                                    >
                                        <span>Compose Request</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader className="bg-[#fafafc] dark:bg-muted/40">
                                            <TableRow className="border-border/60">
                                                <TableHead className="text-xs font-semibold py-3 px-4">Leave Type</TableHead>
                                                <TableHead className="text-xs font-semibold py-3 px-4">
                                                    Duration &amp; Schedule
                                                </TableHead>
                                                <TableHead className="text-xs font-semibold py-3 px-4">Directed To</TableHead>
                                                <TableHead className="text-xs font-semibold py-3 px-4">
                                                    Relief Officer
                                                </TableHead>
                                                <TableHead className="text-xs font-semibold py-3 px-4">Reason</TableHead>
                                                <TableHead className="text-xs font-semibold py-3 px-4">Status</TableHead>
                                                <TableHead className="text-xs font-semibold py-3 px-4 text-right">
                                                    Action
                                                </TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody className="divide-y divide-[#f0f0f0] dark:divide-border/60">
                                            {filteredRequests.map((req) => {
                                                const isPending = req.status === 'Pending';
                                                const isApproved = req.status === 'Approved';
                                                const isRejected = req.status === 'Rejected';

                                                return (
                                                    <TableRow key={req.id} className="hover:bg-muted/20 transition-colors">
                                                        <TableCell className="py-3.5 px-4">
                                                            <span className="font-semibold text-xs text-foreground block">
                                                                {req.leave_type} Leave
                                                            </span>
                                                            <span className="text-[11px] text-muted-foreground">
                                                                Sent {new Date(req.created_at).toLocaleDateString()}
                                                            </span>
                                                        </TableCell>

                                                        <TableCell className="py-3.5 px-4">
                                                            <span className="font-mono font-bold text-xs text-[#0066cc] dark:text-sky-400 block">
                                                                {req.requested_days}{' '}
                                                                {req.requested_days === 1 ? 'Day' : 'Days'}
                                                            </span>
                                                            <span className="text-[11px] text-muted-foreground font-mono">
                                                                {req.start_date_ec || req.start_date} &rarr;{' '}
                                                                {req.end_date_ec || req.end_date}
                                                            </span>
                                                        </TableCell>

                                                        <TableCell className="py-3.5 px-4 text-xs text-muted-foreground">
                                                            {req.assigned_approver ? (
                                                                <div>
                                                                    <span className="font-semibold text-foreground block">
                                                                        {req.assigned_approver.name}
                                                                    </span>
                                                                    <span className="text-[11px] text-muted-foreground">
                                                                        Assigned Reviewer
                                                                    </span>
                                                                </div>
                                                            ) : (
                                                                <span className="text-muted-foreground/80 italic text-[11px]">
                                                                    General Queue
                                                                </span>
                                                            )}
                                                        </TableCell>

                                                        <TableCell className="py-3.5 px-4 text-xs text-muted-foreground">
                                                            {req.handover_employee ? (
                                                                <div>
                                                                    <span className="font-medium text-foreground block">
                                                                        {req.handover_employee.full_name}
                                                                    </span>
                                                                    <span className="text-[11px] text-muted-foreground">
                                                                        {req.handover_employee.position}
                                                                    </span>
                                                                </div>
                                                            ) : (
                                                                <span className="text-muted-foreground/60 italic">None</span>
                                                            )}
                                                        </TableCell>

                                                        <TableCell className="py-3.5 px-4 text-xs text-muted-foreground max-w-[230px]">
                                                            <p className="line-clamp-2" title={req.reason}>
                                                                {req.reason}
                                                            </p>
                                                            {req.attachment_path && (
                                                                <a
                                                                    href={`/storage/${req.attachment_path}`}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-flex items-center gap-1 text-[11px] text-[#0066cc] hover:underline mt-1"
                                                                >
                                                                    <Paperclip className="w-3 h-3" />
                                                                    <span>Document Attached</span>
                                                                </a>
                                                            )}
                                                        </TableCell>

                                                        <TableCell className="py-3.5 px-4">
                                                            {isApproved && (
                                                                <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white text-[11px] font-semibold gap-1">
                                                                    <CheckCircle2 className="w-3 h-3" /> Approved
                                                                </Badge>
                                                            )}
                                                            {isPending && (
                                                                <Badge className="bg-amber-600 hover:bg-amber-600 text-white text-[11px] font-semibold gap-1">
                                                                    <Clock className="w-3 h-3" /> Under Review
                                                                </Badge>
                                                            )}
                                                            {isRejected && (
                                                                <Badge variant="destructive" className="text-[11px] font-semibold gap-1">
                                                                    <XCircle className="w-3 h-3" /> Rejected
                                                                </Badge>
                                                            )}
                                                            {!isApproved && !isPending && !isRejected && (
                                                                <Badge variant="outline" className="text-[11px] font-semibold">
                                                                    {req.status}
                                                                </Badge>
                                                            )}
                                                            {req.reviewer_notes && (
                                                                <span
                                                                    className="text-[10px] text-muted-foreground block mt-1 line-clamp-1"
                                                                    title={req.reviewer_notes}
                                                                >
                                                                    HR: {req.reviewer_notes}
                                                                </span>
                                                            )}
                                                        </TableCell>

                                                        <TableCell className="py-3.5 px-4 text-right">
                                                            {isPending && (
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() => {
                                                                        setRequestToCancel(req);
                                                                        setCancelDialogOpen(true);
                                                                    }}
                                                                    className="h-8 px-3 text-xs rounded-full border-border text-destructive hover:bg-destructive/10 cursor-pointer"
                                                                >
                                                                    Cancel
                                                                </Button>
                                                            )}
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Cancel Request Confirmation Dialog */}
            <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
                <AlertDialogContent className="border-border bg-card shadow-xs rounded-xl">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-base font-bold text-foreground">
                            Cancel Leave Request?
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-xs sm:text-sm text-muted-foreground">
                            Are you sure you want to withdraw this pending leave request for{' '}
                            {requestToCancel?.requested_days} days? This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="gap-2 sm:gap-2">
                        <AlertDialogCancel className="text-xs h-9 px-4 border-border rounded-xl">
                            Keep Request
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleCancelLeave}
                            className="text-xs h-9 px-4 bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold rounded-xl"
                        >
                            Confirm Cancel
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AuthenticatedLayout>
    );
}
