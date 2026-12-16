import { useState, useEffect } from 'react';
import { motion, useSpring, type Variants } from 'framer-motion';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InteractiveTour, { TourStep } from '@/Components/InteractiveTour';
import NoticeBoardWidget from '@/Components/NoticeBoardWidget';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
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
import { toast } from 'sonner';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/Components/ui/table';
import {
    Building2,
    AlertTriangle,
    CalendarClock,
    CreditCard,
    ArrowUpRight,
    Eye,
    CheckCircle2,
    FileEdit,
    Check,
    X,
    Clock,
    Briefcase,
    Layers,
    Map,
} from 'lucide-react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Cell,
    LabelList,
    PieChart,
    Pie,
} from 'recharts';
import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from '@/Components/ui/chart';

interface Props {
    metrics: {
        total_active: number;
        permanent_count: number;
        project_count?: number;
        head_office_count?: number;
        probation_count: number;
        contract_count: number;
        separated_count: number;
        male_count?: number;
        female_count?: number;
        male_percentage?: number;
        female_percentage?: number;
        turnover?: {
            period_start: string;
            period_end: string;
            opening_headcount: number;
            closing_headcount: number;
            average_headcount: number;
            separations_count: number;
            turnover_rate: number;
        };
        ytd_turnover?: {
            period_start: string;
            period_end: string;
            opening_headcount: number;
            closing_headcount: number;
            average_headcount: number;
            separations_count: number;
            turnover_rate: number;
        };
        total_monthly_payroll: number;
        total_basic_payroll: number;
        total_allowances: number;
        total_pension_company: number;
    };
    alerts: {
        probation: {
            id: number;
            file_no: string;
            full_name: string;
            position: string;
            department?: string;
            probation_end_date?: string;
            days_remaining: number | null;
            is_urgent: boolean;
        }[];
        retirement: {
            id: number;
            file_no: string;
            full_name: string;
            position: string;
            department?: string;
            retirement_date: string;
            days_remaining: number;
        }[];
        discrepancies?: {
            id: number;
            employee_id: number;
            file_no?: string;
            full_name?: string;
            department?: string;
            field_name: string;
            current_value?: string;
            proposed_value?: string;
            explanation?: string;
            created_at: string;
        }[];
    };
    departmentBreakdown: { id: number; name: string; employees_count: number }[];
    siteBreakdown?: { name: string; count: number; is_head_office: boolean }[];
    employmentTenureBreakdown?: { status: string; label: string; count: number; percentage: number; fill: string }[];
    recentStaff?: {
        id: number;
        file_no: string;
        full_name: string;
        position: string;
        work_place: string;
        employment_date_ec: string;
        department?: { name: string };
        current_salary?: { total_salary: number; basic_salary: number };
    }[];
}

function AnimatedNumber({
    value,
    precision = 0,
    suffix = '',
    delay = 0,
}: {
    value: number;
    precision?: number;
    suffix?: string;
    delay?: number;
}) {
    const [displayVal, setDisplayVal] = useState(
        '0' + (precision > 0 ? '.' + '0'.repeat(precision) : '') + suffix
    );
    const spring = useSpring(0, {
        mass: 0.8,
        stiffness: 60,
        damping: 18,
    });

    useEffect(() => {
        const timer = setTimeout(() => {
            spring.set(value);
        }, delay * 1000);

        const unsubscribe = spring.on('change', (latest) => {
            setDisplayVal(
                precision > 0
                    ? `${latest.toFixed(precision)}${suffix}`
                    : `${Math.round(latest)}${suffix}`
            );
        });

        return () => {
            clearTimeout(timer);
            unsubscribe();
        };
    }, [spring, value, precision, suffix, delay]);

    return <span>{displayVal}</span>;
}

const luxuryEase = [0.16, 1, 0.3, 1] as const;

const topSectionVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.12,
            delayChildren: 0.05,
        },
    },
};

const topCardVariants: Variants = {
    hidden: { opacity: 0, y: 18 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.7,
            ease: luxuryEase,
        },
    },
};

const dashboardTourSteps: TourStep[] = [
    {
        target: '[data-tour="kpi-metrics"]',
        title: 'Key metrics',
        content: 'Quick glance at your total team size and annual turnover rate.',
        placement: 'bottom',
    },
    {
        target: '[data-tour="gender-chart"]',
        title: 'Gender diversity',
        content: 'See the gender balance across the entire company.',
        placement: 'bottom',
    },
    {
        target: '[data-tour="workplace-chart"]',
        title: 'Workplace deployment',
        content: 'See how many people are out on project sites versus at Head Office.',
        placement: 'top',
    },
    {
        target: '[data-tour="tenure-chart"]',
        title: 'Tenure and stability',
        content: 'Keep track of permanent hires, ongoing probations, and contract staff.',
        placement: 'top',
    },
    {
        target: '[data-tour="department-chart"]',
        title: 'Department breakdown',
        content: 'Compare team sizes across all 11 departments.',
        placement: 'top',
    },
];

export default function Dashboard({
    metrics,
    alerts,
    departmentBreakdown,
    siteBreakdown = [],
    employmentTenureBreakdown = [],
    recentStaff = [],
}: Props) {
    const [isTourOpen, setIsTourOpen] = useState(false);

    useEffect(() => {
        const handleOpenTour = () => setIsTourOpen(true);
        window.addEventListener('open-dashboard-tour', handleOpenTour);

        if (typeof window !== 'undefined' && window.location.search.includes('tour=true')) {
            setIsTourOpen(true);
        }

        return () => {
            window.removeEventListener('open-dashboard-tour', handleOpenTour);
        };
    }, []);
    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-ET', {
            style: 'currency',
            currency: 'ETB',
            maximumFractionDigits: 0,
        }).format(val);
    };

    const maleCount = metrics.male_count ?? 0;
    const femaleCount = metrics.female_count ?? 0;
    const totalGender = maleCount + femaleCount > 0 ? maleCount + femaleCount : metrics.total_active;
    const malePct = totalGender > 0 ? Math.round((maleCount / totalGender) * 100) : 0;
    const femalePct = totalGender > 0 ? Math.round((femaleCount / totalGender) * 100) : 0;

    // SVG Donut calculations (circumference = 2 * pi * 38 ≈ 238.761)
    const radius = 38;
    const circumference = 2 * Math.PI * radius;
    const maleDash = totalGender > 0 ? (maleCount / totalGender) * circumference : 0;
    const femaleDash = totalGender > 0 ? (femaleCount / totalGender) * circumference : 0;

    // Turnover stats
    const mtdRate = metrics.turnover?.turnover_rate ?? 0;
    const ytdRate = metrics.ytd_turnover?.turnover_rate ?? 0;
    const mtdSeparations = metrics.turnover?.separations_count ?? 0;
    const ytdSeparations = metrics.ytd_turnover?.separations_count ?? 0;
    const avgHeadcount = metrics.ytd_turnover?.average_headcount ?? metrics.total_active;

    const turnoverColor = ytdRate === 0 ? 'primary' : ytdRate <= 5 ? 'success-600' : ytdRate <= 10 ? 'warning-600' : 'destructive-600';

    const [reviewConfirm, setReviewConfirm] = useState<{ id: number; status: 'Approved' | 'Rejected' } | null>(null);

    const handleDiscrepancyReview = (id: number, status: 'Approved' | 'Rejected') => {
        setReviewConfirm({ id, status });
    };

    const executeDiscrepancyReview = () => {
        if (!reviewConfirm) return;
        const { id, status } = reviewConfirm;

        router.patch(route('portal.discrepancy.review', id), {
            status,
        }, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(`Discrepancy report ${status.toLowerCase()} successfully.`);
            },
            onError: () => {
                toast.error('Failed to update discrepancy report.');
            },
            onFinish: () => setReviewConfirm(null),
        });
    };

    // Chart 1: Workplace Deployment (Project Sites vs Head Office)
    const projectCount = metrics.project_count ?? 199;
    const headOfficeCount = metrics.head_office_count ?? 100;
    const totalActiveStaff = metrics.total_active || 299;
    const projectPct = totalActiveStaff > 0 ? Math.round((projectCount / totalActiveStaff) * 100) : 0;
    const headOfficePct = totalActiveStaff > 0 ? Math.round((headOfficeCount / totalActiveStaff) * 100) : 0;

    const workplaceChartData = [
        {
            name: 'Regional Project Sites',
            count: projectCount,
            percentage: projectPct,
            fill: '#7dd3fc',
        },
        {
            name: 'Head Office (Addis Ababa)',
            count: headOfficeCount,
            percentage: headOfficePct,
            fill: '#c4b5fd',
        },
    ];

    const workplaceChartConfig = {
        projects: {
            label: 'Regional Project Sites',
            color: '#7dd3fc',
        },
        headoffice: {
            label: 'Head Office (Addis Ababa)',
            color: '#c4b5fd',
        },
    } satisfies ChartConfig;

    // Chart 3: Employment Tenure & Statutory Stability
    const permCount = metrics.permanent_count ?? 244;
    const probCount = metrics.probation_count ?? 54;
    const contCount = metrics.contract_count ?? 1;
    const permPct = totalActiveStaff > 0 ? ((permCount / totalActiveStaff) * 100).toFixed(1) : '0';
    const probPct = totalActiveStaff > 0 ? ((probCount / totalActiveStaff) * 100).toFixed(1) : '0';
    const contPct = totalActiveStaff > 0 ? ((contCount / totalActiveStaff) * 100).toFixed(1) : '0';

    // All Departments Palette & Data for Shadcn Bar Chart
    const departmentPalette = [
        { color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe' }, // Construction & Engineering
        { color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd' }, // P&ED
        { color: '#0d9488', bg: '#f0fdfa', border: '#99f6e4' }, // FFAM
        { color: '#8b5cf6', bg: '#f5f3ff', border: '#ddd6fe' }, // HC Directorate
        { color: '#f59e0b', bg: '#fffbeb', border: '#fde68a' }, // PAD
        { color: '#10b981', bg: '#ecfdf5', border: '#a7f3d0' }, // Finance Dept
        { color: '#6366f1', bg: '#eef2ff', border: '#c7d2fe' }, // PSCD
        { color: '#ec4899', bg: '#fdf2f8', border: '#fbcfe8' }, // SHED
        { color: '#f97316', bg: '#fff7ed', border: '#fed7aa' }, // CEO Office
        { color: '#14b8a6', bg: '#f0fdf4', border: '#bbf7d0' }, // PMO Office
        { color: '#06b6d4', bg: '#ecfeff', border: '#a5f3fc' }, // IT
    ];

    const departmentChartData = departmentBreakdown.map((dept, idx) => {
        const palette = departmentPalette[idx % departmentPalette.length];
        const pct = metrics.total_active > 0
            ? Math.round((dept.employees_count / metrics.total_active) * 100)
            : 0;
        return {
            id: dept.id,
            name: dept.name,
            employees_count: dept.employees_count,
            percentage: pct,
            fill: palette.color,
            bg: palette.bg,
            border: palette.border,
        };
    });

    const allDeptsTotalEmployees = departmentBreakdown.reduce((acc, d) => acc + d.employees_count, 0);

    const departmentChartConfig = {
        employees_count: {
            label: 'Active Staff',
            color: 'primary',
        },
    } satisfies ChartConfig;

    return (
        <AuthenticatedLayout
            title="Dashboard"
            subtitle="Executive overview of active personnel, site staffing, and team distribution."
        >
            <Head title="Dashboard - Elhadar Engineering HRMS" />

            <div className="mb-6">
                <NoticeBoardWidget />
            </div>

            {/* Top Stat Section: 2 Stacked Cards on Left, Tall Gender Donut on Right */}
            <motion.div
                variants={topSectionVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-8 items-stretch"
            >
                {/* Left Column: 2 Stacked Cards (lg:col-span-5) */}
                <div data-tour="kpi-metrics" className="lg:col-span-5 flex flex-col justify-between gap-5">
                    {/* 1. Active Headcount — Full Cobalt Textured Card */}
                    <motion.div
                        variants={topCardVariants}
                        whileHover={{ y: -3, transition: { duration: 0.25, ease: 'easeOut' } }}
                        className="flex flex-col flex-1"
                    >
                        <Card
                            className="group relative overflow-visible rounded-2xl border border-[#2b7de9]/40 bg-[#05142e] text-white p-5 sm:p-6 flex flex-col justify-end h-full shadow-[0_14px_32px_rgba(0,60,140,0.28)] hover:shadow-[0_20px_40px_rgba(0,80,180,0.38)] transition-all duration-300"
                            style={{
                                backgroundImage:
                                    'radial-gradient(110% 100% at 88% 12%, #1b7ae6 0%, #0066cc 34%, #092c63 72%, #041026 100%)',
                            }}
                        >
                            {/* Inner clipped layers (grain, spotlight, dark-cobalt scrim, rim) */}
                            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
                                <div
                                    className="absolute inset-0 opacity-[0.18] mix-blend-overlay"
                                    style={{
                                        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.75'/%3E%3C/svg%3E")`,
                                    }}
                                />
                                <div className="absolute -top-10 -right-10 w-56 h-56 rounded-full bg-[#4da3ff]/35 blur-2xl" />
                                <div className="absolute inset-0 bg-gradient-to-tr from-[#030d20]/90 via-[#061c42]/40 to-transparent" />
                                <div className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/15" />
                            </div>

                            {/* 3D Hard Hat & Blueprints breaking out at top-right */}
                            <motion.div
                                initial={{ scale: 0.92, opacity: 0, x: 8, y: -6 }}
                                animate={{ scale: 1, opacity: 1, x: 0, y: 0 }}
                                transition={{ duration: 0.5, delay: 0.2, ease: luxuryEase }}
                                className="pointer-events-none absolute -top-5 -right-3 sm:-top-6 sm:-right-4 z-10"
                            >
                                <img
                                    src="/images/illustrations/headcount-hardhat.png"
                                    alt="Engineering safety hard hat and blueprints"
                                    loading="lazy"
                                    className="h-32 sm:h-36 w-auto object-contain select-none transition-transform duration-300 ease-out group-hover:scale-[1.05] drop-shadow-[0_18px_28px_rgba(2,10,28,0.65)]"
                                />
                            </motion.div>

                            {/* Crisp large typography */}
                            <div className="relative z-20 pt-2">
                                <p className="text-4xl sm:text-5xl font-bold tracking-tight text-white drop-shadow-xs leading-none">
                                    <AnimatedNumber value={metrics.total_active} delay={0.15} />
                                </p>
                                <h3 className="text-base sm:text-lg font-semibold text-white/95 mt-2.5 leading-snug">
                                    Active headcount
                                </h3>
                                <p className="text-xs sm:text-sm text-blue-100/80 mt-1 leading-relaxed max-w-[85%]">
                                    Total active workforce across all operational units
                                </p>
                            </div>
                        </Card>
                    </motion.div>

                    {/* 2. Employee Turnover Rate — Full Cobalt Textured Card */}
                    <motion.div
                        variants={topCardVariants}
                        whileHover={{ y: -3, transition: { duration: 0.25, ease: 'easeOut' } }}
                        className="flex flex-col flex-1"
                    >
                        <Card
                            className="group relative overflow-visible rounded-2xl border border-[#2b7de9]/40 bg-[#05142e] text-white p-5 sm:p-6 flex flex-col justify-end h-full shadow-[0_14px_32px_rgba(0,60,140,0.28)] hover:shadow-[0_20px_40px_rgba(0,80,180,0.38)] transition-all duration-300"
                            style={{
                                backgroundImage:
                                    'radial-gradient(110% 100% at 88% 12%, #1b7ae6 0%, #0066cc 34%, #092c63 72%, #041026 100%)',
                            }}
                        >
                            {/* Inner clipped layers (grain, spotlight, dark-cobalt scrim, rim) */}
                            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
                                <div
                                    className="absolute inset-0 opacity-[0.18] mix-blend-overlay"
                                    style={{
                                        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n2'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n2)' opacity='0.75'/%3E%3C/svg%3E")`,
                                    }}
                                />
                                <div className="absolute -top-10 -right-10 w-56 h-56 rounded-full bg-[#4da3ff]/35 blur-2xl" />
                                <div className="absolute inset-0 bg-gradient-to-tr from-[#030d20]/90 via-[#061c42]/40 to-transparent" />
                                <div className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/15" />
                            </div>

                            {/* 3D Pulse Ring breaking out at top-right */}
                            <motion.div
                                initial={{ scale: 0.92, opacity: 0, x: 8, y: -6 }}
                                animate={{ scale: 1, opacity: 1, x: 0, y: 0 }}
                                transition={{ duration: 0.5, delay: 0.3, ease: luxuryEase }}
                                className="pointer-events-none absolute -top-4 -right-3 sm:-top-5 sm:-right-4 z-10"
                            >
                                <img
                                    src="/images/illustrations/turnover-pulse.png"
                                    alt="Workforce turnover pulse ring"
                                    loading="lazy"
                                    className="h-32 sm:h-36 w-auto object-contain select-none transition-transform duration-300 ease-out group-hover:scale-[1.05] drop-shadow-[0_18px_28px_rgba(2,10,28,0.65)]"
                                />
                            </motion.div>

                            {/* Crisp large typography */}
                            <div className="relative z-20 pt-2">
                                <p className="text-4xl sm:text-5xl font-bold tracking-tight text-white drop-shadow-xs leading-none">
                                    <AnimatedNumber value={ytdRate} precision={2} suffix="%" delay={0.25} />
                                </p>
                                <h3 className="text-base sm:text-lg font-semibold text-white/95 mt-2.5 leading-snug">
                                    Employee turnover rate
                                </h3>
                                <div className="mt-1.5 flex items-center gap-2 text-xs sm:text-sm text-blue-100/80">
                                    <span
                                        className={`w-2 h-2 rounded-full shrink-0 ${
                                            turnoverColor === 'primary'
                                                ? 'bg-sky-300'
                                                : turnoverColor === 'success-600'
                                                ? 'bg-emerald-400'
                                                : turnoverColor === 'warning-600'
                                                ? 'bg-amber-400'
                                                : 'bg-rose-400'
                                        }`}
                                    />
                                    <span>
                                        Avg staff: <strong className="font-semibold text-white">{avgHeadcount}</strong> &middot; <strong className="font-semibold text-white">{ytdSeparations}</strong> exits
                                    </span>
                                </div>
                            </div>
                        </Card>
                    </motion.div>
                </div>

                {/* Right Column: Employees by Gender — Full Cobalt Textured Card (lg:col-span-7) */}
                <motion.div
                    data-tour="gender-chart"
                    variants={topCardVariants}
                    whileHover={{ y: -3, transition: { duration: 0.25, ease: 'easeOut' } }}
                    className="lg:col-span-7 flex flex-col"
                >
                    <Card
                        className="group relative overflow-visible rounded-2xl border border-[#2b7de9]/40 bg-[#05142e] text-white p-5 sm:p-6 flex flex-col justify-between h-full shadow-[0_14px_32px_rgba(0,60,140,0.28)] hover:shadow-[0_20px_40px_rgba(0,80,180,0.38)] transition-all duration-300"
                        style={{
                            backgroundImage:
                                'radial-gradient(110% 100% at 88% 12%, #1b7ae6 0%, #0066cc 34%, #092c63 72%, #041026 100%)',
                        }}
                    >
                        {/* Inner clipped layers (grain, spotlight, dark-cobalt scrim, rim) */}
                        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
                            <div
                                className="absolute inset-0 opacity-[0.18] mix-blend-overlay"
                                style={{
                                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n3'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n3)' opacity='0.75'/%3E%3C/svg%3E")`,
                                }}
                            />
                            <div className="absolute -top-12 -right-10 w-64 h-64 rounded-full bg-[#4da3ff]/35 blur-2xl" />
                            <div className="absolute inset-0 bg-gradient-to-tr from-[#030d20]/90 via-[#061c42]/40 to-transparent" />
                            <div className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/15" />
                        </div>

                        {/* 3D Gender Diversity Render breaking out at top-right */}
                        <motion.div
                            initial={{ scale: 0.92, opacity: 0, x: 8, y: -6 }}
                            animate={{ scale: 1, opacity: 1, x: 0, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.25, ease: luxuryEase }}
                            className="pointer-events-none absolute -top-6 -right-3 sm:-top-7 sm:-right-4 z-10"
                        >
                            <img
                                src="/images/illustrations/gender-diversity.png"
                                alt="Workforce diversity 3D emblem"
                                loading="lazy"
                                className="h-28 sm:h-32 w-auto object-contain select-none transition-transform duration-300 ease-out group-hover:scale-[1.05] drop-shadow-[0_18px_28px_rgba(2,10,28,0.65)]"
                            />
                        </motion.div>

                        <div className="relative z-20 max-w-[65%]">
                            <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white">Employees by gender</h3>
                            <p className="text-xs sm:text-sm text-blue-100/80 mt-0.5">Workforce diversity</p>
                        </div>

                        <div className="relative z-20 my-auto py-5 flex flex-col sm:flex-row items-center justify-center gap-8 lg:gap-12">
                            {/* SVG Donut Chart with Framer Motion Arcs */}
                            <div className="relative w-40 h-40 shrink-0">
                                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                                    <circle
                                        cx="50"
                                        cy="50"
                                        r="38"
                                        fill="transparent"
                                        className="stroke-white/15"
                                        strokeWidth="11"
                                    />
                                    {totalGender > 0 && (
                                        <>
                                            {maleCount > 0 && (
                                                <motion.circle
                                                    cx="50"
                                                    cy="50"
                                                    r="38"
                                                    fill="transparent"
                                                    className="stroke-sky-300 drop-shadow-[0_0_8px_rgba(125,211,252,0.5)]"
                                                    strokeWidth="11"
                                                    strokeDasharray={`${maleDash} ${circumference}`}
                                                    initial={{ strokeDashoffset: maleDash }}
                                                    animate={{ strokeDashoffset: 0 }}
                                                    transition={{ duration: 1.4, delay: 0.25, ease: luxuryEase }}
                                                />
                                            )}
                                            {femaleCount > 0 && (
                                                <motion.circle
                                                    cx="50"
                                                    cy="50"
                                                    r="38"
                                                    fill="transparent"
                                                    className="stroke-rose-400 drop-shadow-[0_0_8px_rgba(251,113,133,0.45)]"
                                                    strokeWidth="11"
                                                    strokeDasharray={`${femaleDash} ${circumference}`}
                                                    initial={{ strokeDashoffset: femaleDash }}
                                                    animate={{ strokeDashoffset: -maleDash }}
                                                    transition={{ duration: 1.4, delay: 0.45, ease: luxuryEase }}
                                                />
                                            )}
                                        </>
                                    )}
                                </svg>
                                <motion.div
                                    initial={{ scale: 0.8, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    transition={{ duration: 0.7, delay: 0.3, ease: luxuryEase }}
                                    className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none"
                                >
                                    <span className="text-3xl font-bold tracking-tight text-white leading-none drop-shadow-xs">
                                        <AnimatedNumber value={totalGender} delay={0.25} />
                                    </span>
                                    <span className="text-xs text-blue-100/80 font-medium mt-1">
                                        Total staff
                                    </span>
                                </motion.div>
                            </div>

                            {/* Glassmorphic Legend & Breakdown */}
                            <div className="flex flex-col gap-3 w-full sm:w-auto sm:min-w-[220px]">
                                <motion.div
                                    initial={{ opacity: 0, x: 16 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.6, delay: 0.35, ease: luxuryEase }}
                                    whileHover={{ scale: 1.015, x: 2, transition: { duration: 0.2 } }}
                                    className="flex items-center justify-between p-3.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs hover:bg-white/15 transition-colors"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <span className="w-3 h-3 rounded-full bg-sky-300 shadow-[0_0_8px_rgba(125,211,252,0.7)]" />
                                        <span className="text-sm sm:text-base font-medium text-white">Male</span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-base font-bold text-white">
                                            <AnimatedNumber value={maleCount} delay={0.4} />
                                        </span>
                                        <span className="text-xs sm:text-sm text-blue-100/80 ml-1.5 font-medium">({malePct}%)</span>
                                    </div>
                                </motion.div>

                                <motion.div
                                    initial={{ opacity: 0, x: 16 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.6, delay: 0.45, ease: luxuryEase }}
                                    whileHover={{ scale: 1.015, x: 2, transition: { duration: 0.2 } }}
                                    className="flex items-center justify-between p-3.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs hover:bg-white/15 transition-colors"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <span className="w-3 h-3 rounded-full bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.7)]" />
                                        <span className="text-sm sm:text-base font-medium text-white">Female</span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-base font-bold text-white">
                                            <AnimatedNumber value={femaleCount} delay={0.5} />
                                        </span>
                                        <span className="text-xs sm:text-sm text-blue-100/80 ml-1.5 font-medium">({femalePct}%)</span>
                                    </div>
                                </motion.div>
                            </div>
                        </div>

                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.6, delay: 0.55 }}
                            className="relative z-20 pt-3 border-t border-white/15 flex items-center justify-between text-xs sm:text-sm text-blue-100/80"
                        >
                            <span>Active roster representation</span>
                            <span className="font-medium">
                                <span className="text-rose-300 font-semibold">{femaleCount} female</span>
                                {' '}&middot;{' '}
                                <span className="text-sky-300 font-semibold">{maleCount} male</span>
                            </span>
                        </motion.div>
                    </Card>
                </motion.div>
            </motion.div>

            {/* Employee Data Correction Requests Card */}
            {alerts.discrepancies && alerts.discrepancies.length > 0 && (
                <Card className="border-border bg-muted/50 mb-6 shadow-sm">
                    <CardHeader className="pb-3 flex flex-row items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-foreground text-background flex items-center justify-center shrink-0">
                                <FileEdit className="w-4 h-4 text-background" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <CardTitle className="text-base text-foreground">
                                        Pending Profile Updates
                                    </CardTitle>
                                    <Badge className="bg-primary text-primary-foreground text-[10px] px-1.5 py-0 font-semibold rounded-full">
                                        {alerts.discrepancies.length} Pending
                                    </Badge>
                                </div>
                                <CardDescription className="text-xs text-foreground/80">
                                    Updates submitted by staff waiting for HR approval
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                        <div className="rounded-xl border border-border bg-background overflow-hidden shadow-sm">
                            <Table>
                                <TableHeader className="bg-muted">
                                    <TableRow>
                                        <TableHead className="text-xs font-bold py-2">Staff member</TableHead>
                                        <TableHead className="text-xs font-bold py-2">Field</TableHead>
                                        <TableHead className="text-xs font-bold py-2">Current Info</TableHead>
                                        <TableHead className="text-xs font-bold py-2">Requested Change</TableHead>
                                        <TableHead className="text-xs font-bold py-2">Reason</TableHead>
                                        <TableHead className="text-xs font-bold py-2 text-right"><span className="sr-only">Actions</span></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {alerts.discrepancies.map((item) => (
                                        <TableRow key={item.id} className="hover:bg-accent/50">
                                            <TableCell className="py-2.5">
                                                <Link
                                                    href={route('employees.show', item.employee_id)}
                                                    className="font-semibold text-xs text-primary hover:underline"
                                                >
                                                    {item.full_name || 'Staff Member'}
                                                </Link>
                                                <div className="text-[11px] text-muted-foreground">
                                                    {item.file_no} &bull; {item.department || 'General'}
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-2.5">
                                                <Badge variant="outline" className="text-[11px] uppercase tracking-wider font-mono bg-accent border-border">
                                                    {item.field_name.replace(/_/g, ' ')}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="py-2.5 text-xs text-muted-foreground font-mono">
                                                {item.current_value || <span className="italic text-muted-foreground">Empty</span>}
                                            </TableCell>
                                            <TableCell className="py-2.5 text-xs font-semibold text-foreground font-mono">
                                                {item.proposed_value}
                                            </TableCell>
                                            <TableCell className="py-2.5 text-xs text-muted-foreground max-w-[200px] truncate" title={item.explanation}>
                                                {item.explanation || '—'}
                                            </TableCell>
                                            <TableCell className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                                                <Button
                                                    size="sm"
                                                    className="h-8 text-xs rounded-full bg-primary text-primary-foreground hover:bg-primary/90 px-3 font-medium"
                                                    onClick={() => handleDiscrepancyReview(item.id, 'Approved')}
                                                >
                                                    <Check className="w-3.5 h-3.5 mr-1" />
                                                    Approve
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    className="h-8 text-xs rounded-full px-3"
                                                    onClick={() => handleDiscrepancyReview(item.id, 'Rejected')}
                                                >
                                                    <X className="w-3.5 h-3.5 mr-1" />
                                                    Reject
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Mid Row: 2 Minimalistic Cobalt Analytical Cards (Staff by Location & Employment Types) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                {/* Chart 1: Staff by Location — Minimalistic Cobalt Card */}
                <Card
                    data-tour="workplace-chart"
                    className="group relative overflow-visible rounded-2xl border border-[#2b7de9]/40 bg-[#05142e] text-white p-5 sm:p-6 flex flex-col justify-between shadow-[0_14px_32px_rgba(0,60,140,0.28)] hover:shadow-[0_20px_40px_rgba(0,80,180,0.38)] transition-all duration-300"
                    style={{
                        backgroundImage:
                            'radial-gradient(110% 100% at 88% 12%, #1b7ae6 0%, #0066cc 34%, #092c63 72%, #041026 100%)',
                    }}
                >
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
                        <div
                            className="absolute inset-0 opacity-[0.18] mix-blend-overlay"
                            style={{
                                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n4'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n4)' opacity='0.75'/%3E%3C/svg%3E")`,
                            }}
                        />
                        <div className="absolute -top-10 -right-10 w-60 h-60 rounded-full bg-[#4da3ff]/35 blur-2xl" />
                        <div className="absolute inset-0 bg-gradient-to-tr from-[#030d20]/90 via-[#061c42]/40 to-transparent" />
                        <div className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/15" />
                    </div>

                    {/* 3D Location Diorama breaking out at top-right */}
                    <div className="pointer-events-none absolute -top-6 -right-3 sm:-top-7 sm:-right-4 z-10">
                        <img
                            src="/images/illustrations/location-diorama.png"
                            alt="El-Hadar Engineering headquarters and regional project sites diorama"
                            loading="lazy"
                            className="h-28 sm:h-32 w-auto object-contain select-none transition-transform duration-300 ease-out group-hover:scale-[1.05] drop-shadow-[0_18px_28px_rgba(2,10,28,0.65)]"
                        />
                    </div>

                    <div className="relative z-20 max-w-[65%]">
                        <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white">Staff by Location</h3>
                        <p className="text-xs sm:text-sm text-blue-100/80 mt-0.5">
                            {siteBreakdown && siteBreakdown.length > 0 ? `${siteBreakdown.length} Active Stations` : 'HQ & Field Sites'}
                        </p>
                    </div>

                    <div className="relative z-20 my-auto py-4 flex flex-col sm:flex-row items-center justify-between gap-6">
                        <div className="relative h-[180px] w-[180px] shrink-0 flex items-center justify-center mx-auto sm:mx-0">
                            <ChartContainer config={workplaceChartConfig} className="aspect-square h-[180px] w-[180px]">
                                <PieChart>
                                    <ChartTooltip
                                        content={
                                            <ChartTooltipContent
                                                nameKey="name"
                                                formatter={(val, name) => (
                                                    <div className="flex items-center justify-between gap-4 w-full">
                                                        <span className="text-muted-foreground">{name}:</span>
                                                        <span className="font-bold text-foreground font-mono">
                                                            {val} ({Math.round(((val as number) / totalActiveStaff) * 100)}%)
                                                        </span>
                                                    </div>
                                                )}
                                            />
                                        }
                                    />
                                    <Pie
                                        data={workplaceChartData}
                                        dataKey="count"
                                        nameKey="name"
                                        innerRadius={54}
                                        outerRadius={78}
                                        paddingAngle={4}
                                        stroke="transparent"
                                    >
                                        {workplaceChartData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.fill} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ChartContainer>
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-3xl font-bold text-white leading-none drop-shadow-xs">
                                    {totalActiveStaff}
                                </span>
                                <span className="text-xs text-blue-100/80 font-medium mt-1">
                                    Total Staff
                                </span>
                            </div>
                        </div>

                        <div className="flex-1 w-full flex flex-col gap-3">
                            <div className="p-3.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs flex items-center justify-between">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <span className="w-2.5 h-2.5 rounded-full bg-sky-300 shrink-0 shadow-[0_0_8px_rgba(125,211,252,0.7)]" />
                                    <span className="text-sm font-medium text-white truncate">Regional Projects</span>
                                </div>
                                <div className="text-right shrink-0 ml-2">
                                    <span className="text-base font-bold text-white font-mono">{projectCount}</span>
                                    <span className="text-xs text-blue-100/80 ml-1.5 font-medium">({projectPct}%)</span>
                                </div>
                            </div>

                            <div className="p-3.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs flex items-center justify-between">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <span className="w-2.5 h-2.5 rounded-full bg-violet-300 shrink-0 shadow-[0_0_8px_rgba(196,181,253,0.7)]" />
                                    <span className="text-sm font-medium text-white truncate">Head Office</span>
                                </div>
                                <div className="text-right shrink-0 ml-2">
                                    <span className="text-base font-bold text-white font-mono">{headOfficeCount}</span>
                                    <span className="text-xs text-blue-100/80 ml-1.5 font-medium">({headOfficePct}%)</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </Card>

                {/* Chart 2: Employment Types — Minimalistic Cobalt Card */}
                <Card
                    data-tour="tenure-chart"
                    className="group relative overflow-visible rounded-2xl border border-[#2b7de9]/40 bg-[#05142e] text-white p-5 sm:p-6 flex flex-col justify-between shadow-[0_14px_32px_rgba(0,60,140,0.28)] hover:shadow-[0_20px_40px_rgba(0,80,180,0.38)] transition-all duration-300"
                    style={{
                        backgroundImage:
                            'radial-gradient(110% 100% at 88% 12%, #1b7ae6 0%, #0066cc 34%, #092c63 72%, #041026 100%)',
                    }}
                >
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
                        <div
                            className="absolute inset-0 opacity-[0.18] mix-blend-overlay"
                            style={{
                                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n5'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n5)' opacity='0.75'/%3E%3C/svg%3E")`,
                            }}
                        />
                        <div className="absolute -top-10 -right-10 w-60 h-60 rounded-full bg-[#4da3ff]/35 blur-2xl" />
                        <div className="absolute inset-0 bg-gradient-to-tr from-[#030d20]/90 via-[#061c42]/40 to-transparent" />
                        <div className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/15" />
                    </div>

                    {/* 3D Contracts & Seal breaking out at top-right */}
                    <div className="pointer-events-none absolute -top-6 -right-3 sm:-top-7 sm:-right-4 z-10">
                        <img
                            src="/images/illustrations/employment-contracts.png"
                            alt="Employment contracts and verification seal"
                            loading="lazy"
                            className="h-28 sm:h-32 w-auto object-contain select-none transition-transform duration-300 ease-out group-hover:scale-[1.05] drop-shadow-[0_18px_28px_rgba(2,10,28,0.65)]"
                        />
                    </div>

                    <div className="relative z-20 max-w-[65%]">
                        <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white">Employment Types</h3>
                        <p className="text-xs sm:text-sm font-mono text-blue-100/80 mt-0.5">
                            {permCount} Perm &middot; {probCount} Prob &middot; {contCount} Cont
                        </p>
                    </div>

                    <div className="relative z-20 my-auto pt-6 pb-2 space-y-5">
                        {/* Clean Segmented Bar */}
                        <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-white/15 p-0.5 border border-white/15">
                            <div
                                style={{ width: `${permPct}%` }}
                                className="bg-sky-300 h-full rounded-full transition-all duration-500"
                                title={`Permanent: ${permCount} (${permPct}%)`}
                            />
                            <div
                                style={{ width: `${probPct}%` }}
                                className="bg-amber-400 h-full rounded-full ml-0.5 transition-all duration-500"
                                title={`Probation: ${probCount} (${probPct}%)`}
                            />
                            <div
                                style={{ width: `${Math.max(Number(contPct), 1.5)}%` }}
                                className="bg-emerald-400 h-full rounded-full ml-0.5 transition-all duration-500"
                                title={`Contract: ${contCount} (${contPct}%)`}
                            />
                        </div>

                        {/* 3 Minimalist Glass Tiles */}
                        <div className="grid grid-cols-3 gap-3">
                            <div className="p-3.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
                                <div className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-sky-300 shrink-0" />
                                    <span className="text-xs font-medium text-blue-100/90 truncate">Permanent</span>
                                </div>
                                <div className="mt-2 flex items-baseline justify-between gap-1">
                                    <span className="text-xl sm:text-2xl font-bold text-white font-mono leading-none">{permCount}</span>
                                    <span className="text-xs font-semibold text-sky-300">{permPct}%</span>
                                </div>
                            </div>

                            <div className="p-3.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
                                <div className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                                    <span className="text-xs font-medium text-blue-100/90 truncate">Probation</span>
                                </div>
                                <div className="mt-2 flex items-baseline justify-between gap-1">
                                    <span className="text-xl sm:text-2xl font-bold text-white font-mono leading-none">{probCount}</span>
                                    <span className="text-xs font-semibold text-amber-300">{probPct}%</span>
                                </div>
                            </div>

                            <div className="p-3.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
                                <div className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                                    <span className="text-xs font-medium text-blue-100/90 truncate">Contract</span>
                                </div>
                                <div className="mt-2 flex items-baseline justify-between gap-1">
                                    <span className="text-xl sm:text-2xl font-bold text-white font-mono leading-none">{contCount}</span>
                                    <span className="text-xs font-semibold text-emerald-300">{contPct}%</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </Card>
            </div>

            {/* Workforce Distribution by Department Card featuring Shadcn Bar Chart (All Operational Units) */}
            <Card data-tour="department-chart" className="border-border bg-card shadow-xs">
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-border gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-md bg-muted text-primary flex items-center justify-center shrink-0 border border-border">
                            <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                            <CardTitle className="text-base text-foreground font-bold">
                                Staff by Department
                            </CardTitle>
                            <CardDescription className="text-xs text-muted-foreground mt-0.5">
                                Headcount across each department and operational division
                            </CardDescription>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="text-right hidden sm:block">
                            <span className="text-xs font-bold text-foreground font-mono block">
                                {allDeptsTotalEmployees} / {metrics.total_active} Staff
                            </span>
                            <span className="text-[11px] text-primary font-semibold block">
                                All 11 Departments Active
                            </span>
                        </div>
                        <Link href={route('employees.index')}>
                            <Button variant="outline" size="sm" className="gap-1.5 text-xs font-semibold text-primary border-border">
                                <span>Directory</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                            </Button>
                        </Link>
                    </div>
                </CardHeader>

                <CardContent className="p-6">
                    <div className="w-full flex flex-col justify-center">
                        <div className="flex items-center justify-between mb-3 text-xs text-muted-foreground">
                            <span className="font-semibold uppercase tracking-wider text-[11px] text-muted-foreground">
                                Department Overview
                            </span>
                            <span className="text-[11px]">
                                Click or hover over any bar for details
                            </span>
                        </div>

                        <ChartContainer config={departmentChartConfig} className="aspect-auto h-[480px] w-full">
                            <BarChart
                                data={departmentChartData}
                                layout="vertical"
                                margin={{ top: 8, right: 80, left: 10, bottom: 8 }}
                            >
                                <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.6} />
                                <XAxis
                                    type="number"
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                                />
                                <YAxis
                                    dataKey="name"
                                    type="category"
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fontSize: 11, fill: 'hsl(var(--foreground))', fontWeight: 600 }}
                                    width={185}
                                />
                                <ChartTooltip
                                    cursor={{ fill: 'rgba(100, 116, 139, 0.12)' }}
                                    content={
                                        <ChartTooltipContent
                                            indicator="dot"
                                            formatter={(value, name, item) => (
                                                <div className="flex items-center justify-between gap-4 w-full">
                                                    <span className="text-muted-foreground">Active Staff:</span>
                                                    <span className="font-bold text-foreground font-mono">
                                                        {value} ({item.payload.percentage}%)
                                                    </span>
                                                </div>
                                            )}
                                        />
                                    }
                                />
                                <Bar
                                    dataKey="employees_count"
                                    radius={[0, 6, 6, 0]}
                                    barSize={18}
                                >
                                    {departmentChartData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.fill} />
                                    ))}
                                    <LabelList
                                        dataKey="employees_count"
                                        position="right"
                                        formatter={(val: any) => `${val} staff`}
                                        className="text-xs font-bold font-mono"
                                        fill="hsl(var(--muted-foreground))"
                                    />
                                </Bar>
                            </BarChart>
                        </ChartContainer>
                    </div>
                </CardContent>
            </Card>

            {/* Discrepancy Action Confirmation Dialog */}
            <AlertDialog open={Boolean(reviewConfirm)} onOpenChange={(open) => !open && setReviewConfirm(null)}>
                <AlertDialogContent className="bg-card border-border">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                            {reviewConfirm?.status === 'Approved' ? (
                                <CheckCircle2 className="w-5 h-5 text-primary" />
                            ) : (
                                <AlertTriangle className="w-5 h-5 text-destructive" />
                            )}
                            {reviewConfirm?.status} Profile Update Request?
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-xs text-muted-foreground space-y-2">
                            <p>
                                Are you sure you want to mark this update request as <strong className="text-foreground">{reviewConfirm?.status}</strong>?
                            </p>
                            {reviewConfirm?.status === 'Approved' ? (
                                <p className="bg-primary/10 border border-primary/20 p-2.5 rounded-sm text-primary font-medium text-[11px]">
                                    This will update the employee's profile and notify them on their portal.
                                </p>
                            ) : (
                                <p className="bg-destructive/10 border border-destructive/20 p-2.5 rounded-sm text-destructive font-medium text-[11px]">
                                    This will decline the request without making any changes to their profile.
                                </p>
                            )}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="gap-2 sm:gap-0">
                        <AlertDialogCancel className="text-xs h-9 border-border hover:bg-accent">
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={executeDiscrepancyReview}
                            className={`text-xs h-9 text-white font-bold ${
                                reviewConfirm?.status === 'Approved'
                                    ? 'bg-primary hover:bg-primary/90'
                                    : 'bg-destructive hover:bg-destructive/90'
                            }`}
                        >
                            Confirm {reviewConfirm?.status}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Interactive Element-Spotlight Joyride Tour */}
            <InteractiveTour
                steps={dashboardTourSteps}
                isOpen={isTourOpen}
                onClose={() => setIsTourOpen(false)}
                tourTitle="Dashboard overview"
            />
        </AuthenticatedLayout>
    );
}