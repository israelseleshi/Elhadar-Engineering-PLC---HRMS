import { useState, useEffect, useMemo } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { AnimatePresence, motion } from 'motion/react';
import { parseDate } from '@internationalized/date';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePageTour } from '@/Components/TourProvider';
import { BoardCard } from '@/Components/board/BoardCard';
import { Chip } from '@/Components/boardui/components/base/badges/chip';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Textarea } from '@/Components/boardui/components/base/textarea/textarea';
import { Input } from '@/Components/boardui/components/base/input/input';
import { Label } from '@/Components/boardui/components/base/input/label';
import { NumberField } from '@/Components/boardui/components/base/number-field/number-field';
import { Divider } from '@/Components/boardui/components/base/divider/divider';
import { Select, SelectItem } from '@/Components/boardui/components/base/select/select';
import {
    RiArrowLeftLine,
    RiArrowRightLine,
    RiUserLine,
    RiBriefcaseLine,
    RiCalendarLine,
    RiBankCardLine,
    RiCheckboxCircleLine,
    RiBuilding2Line,
    RiShieldCheckLine,
    RiFileCheckLine,
    RiErrorWarningLine,
    RiBankLine,
    RiMapPinLine,
    RiPhoneLine,
    RiMailLine,
    RiReceiptLine,
    RiTimeLine,
    RiSparkling2Line,
    RiCheckLine,
    RiEdit2Line,
} from '@remixicon/react';
import { gcToEc, ecToGc, formatEthiopianDisplay } from '@/lib/ethiopianDate';
import { 
    ETHIOPIAN_REGIONS, 
    ETHIOPIAN_SUB_CITIES_OR_ZONES, 
    WORKPLACE_OPTIONS, 
    ETHIOPIAN_BANKS 
} from '@/lib/ethiopianLocations';
import { DatePicker } from '@/Components/boardui/components/base/date-picker/date-picker';

const safeParseDate = (val?: string | null) => {
    if (!val) return null;
    try {
        return parseDate(val.slice(0, 10));
    } catch {
        return null;
    }
};

interface Department {
    id: number;
    name: string;
}

interface WorkplaceOption {
    id: number | null;
    name: string;
    type: string;
    code?: string | null;
}

interface Props {
    departments: Department[];
    workplaces?: WorkplaceOption[];
}

export default function Create({ departments, workplaces = [] }: Props) {
    const workplaceOptions = workplaces.length > 0
        ? workplaces.map((wp) => ({
              value: wp.name,
              label: wp.code && wp.code !== wp.name ? `${wp.name} (${wp.code})` : wp.name,
              type: wp.type,
          }))
        : WORKPLACE_OPTIONS.map((wp) => ({
              value: wp.value,
              label: wp.label,
              type: wp.value === 'H.O' ? 'Head Office' : 'Project',
          }));

    const defaultWorkplace =
        workplaceOptions.find((wp) => wp.type === 'Head Office')?.value ??
        workplaceOptions[0]?.value ??
        'H.O';
    const [step, setStep] = useState(1);
    const [stepAttempted, setStepAttempted] = useState(false);

    usePageTour('employees.create', {
        onStepChange: (stepId) => {
            if (stepId === 'create-stepper') setStep(1);
            else if (stepId === 'create-dates') setStep(3);
            else if (stepId === 'create-salary') setStep(4);
            else if (stepId === 'create-review') setStep(5);
        },
        onTourClose: () => setStep(1),
    });

    // Initial default Ethiopian date calculated from today
    const todayGc = useMemo(() => new Date().toISOString().split('T')[0], []);
    const initialEcDate = useMemo(() => {
        const ec = gcToEc(todayGc);
        if (ec) {
            const [y, m, d] = ec.split('-');
            return `${d}/${m}/${y}`;
        }
        return '';
    }, [todayGc]);

    const { data, setData, post, processing, errors } = useForm({
        // Step 1: Personal Profile & Demographics
        full_name: '',
        gender: 'Male' as 'Male' | 'Female',
        marital_status: 'Single',
        education_status: '',
        phone: '',
        email: '',
        region: 'Addis Ababa',
        city: 'Addis Ababa',
        sub_city: 'Bole',
        woreda: '',
        house_no: '',
        emergency_contact_name: '',
        emergency_contact_relationship: '',
        emergency_contact_phone: '',

        // Step 2: Role & Organizational Assignment
        file_no: '',
        department_id: departments.length > 0 ? String(departments[0].id) : '',
        position: '',
        work_place: defaultWorkplace,
        employment_type: 'Non-Managerial' as 'Non-Managerial' | 'Managerial',
        contract_type: 'Permanent' as 'Permanent' | 'Contract' | 'Daily',
        status: 'Probation' as 'Probation' | 'Permanent' | 'Contract',
        grade: '',
        step: '',

        // Step 3: Dual Calendar Dates & Milestones
        employment_date: todayGc,
        employment_date_ec: initialEcDate,
        birth_date: '',
        birth_date_ec: '',
        contract_end_date: '',

        // Step 4: Compensation & Statutory Banking
        basic_salary: '',
        responsibility_allowance: '0',
        project_allowance: '0',
        position_allowance: '0',
        hardship_allowance: '0',
        transport_allowance: '0',
        house_allowance: '0',
        mobile_allowance: '0',
        food_allowance: '0',
        perdiem: '0',
        monthly_perdiem: '0',
        bank_name: 'Commercial Bank of Ethiopia (CBE)',
        bank_account_no: '',
        tin_no: '',
        social_security_no: '',
        poessa_no: '',
        psssa_no: '',
        plate_number: '',
        remarks: '',
    });

    // Sub-city / zone options derived from selected region
    const availableSubCities = useMemo(() => {
        return ETHIOPIAN_SUB_CITIES_OR_ZONES[data.region] || [];
    }, [data.region]);

    // Update sub_city when region changes if current value is invalid
    const handleRegionChange = (newRegion: string) => {
        setData('region', newRegion);
        setData('city', newRegion);
        const nextSubCities = ETHIOPIAN_SUB_CITIES_OR_ZONES[newRegion] || [];
        setData('sub_city', nextSubCities[0] || '');
    };

    // Date synchronization helpers
    const handleGcEmploymentDateChange = (gcVal: string) => {
        setData('employment_date', gcVal);
        if (gcVal) {
            const ec = gcToEc(gcVal);
            if (ec) {
                const [y, m, d] = ec.split('-');
                setData('employment_date_ec', `${d}/${m}/${y}`);
            }
        }
    };

    const handleEcEmploymentDateChange = (ecVal: string) => {
        setData('employment_date_ec', ecVal);
        const parts = ecVal.trim().split(/[-/]/);
        if (parts.length === 3) {
            let [d, m, y] = parts;
            if (d.length === 4 && y.length <= 2) {
                // If entered YYYY-MM-DD
                const temp = d;
                d = y;
                y = temp;
            }
            if (y && m && d) {
                const ecFormatted = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
                const gc = ecToGc(ecFormatted);
                if (gc) {
                    setData('employment_date', gc);
                }
            }
        }
    };

    const handleGcBirthDateChange = (gcVal: string) => {
        setData('birth_date', gcVal);
        if (gcVal) {
            const ec = gcToEc(gcVal);
            if (ec) {
                const [y, m, d] = ec.split('-');
                setData('birth_date_ec', `${d}/${m}/${y}`);
            }
        } else {
            setData('birth_date_ec', '');
        }
    };

    const handleEcBirthDateChange = (ecVal: string) => {
        setData('birth_date_ec', ecVal);
        const parts = ecVal.trim().split(/[-/]/);
        if (parts.length === 3) {
            let [d, m, y] = parts;
            if (d.length === 4 && y.length <= 2) {
                const temp = d;
                d = y;
                y = temp;
            }
            if (y && m && d) {
                const ecFormatted = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
                const gc = ecToGc(ecFormatted);
                if (gc) {
                    setData('birth_date', gc);
                }
            }
        }
    };

    // Computed retirement target (60 years per Ethiopian Labour statutory framework)
    const computedRetirement = useMemo(() => {
        if (!data.birth_date || !data.birth_date.includes('-')) return null;
        const [y, m, d] = data.birth_date.split('-');
        const birthYear = parseInt(y, 10);
        if (isNaN(birthYear)) return null;
        const retYearGc = birthYear + 60;
        const retDateGc = `${retYearGc}-${m}-${d}`;
        const retEc = gcToEc(retDateGc);
        let retEcDisplay = '';
        if (retEc) {
            const [ey, em, ed] = retEc.split('-');
            retEcDisplay = `${ed}/${em}/${ey} E.C.`;
        }
        return {
            gc: retDateGc,
            ec: retEcDisplay,
            yearGc: retYearGc,
        };
    }, [data.birth_date]);

    // Live Statutory Payroll Calculations
    const payrollMetrics = useMemo(() => {
        const basic = parseFloat(data.basic_salary) || 0;
        const hardship = parseFloat(data.hardship_allowance) || 0;
        const project = parseFloat(data.project_allowance) || 0;
        const responsibility = parseFloat(data.responsibility_allowance) || 0;
        const position = parseFloat(data.position_allowance) || 0;
        const transport = parseFloat(data.transport_allowance) || 0;
        const house = parseFloat(data.house_allowance) || 0;
        const food = parseFloat(data.food_allowance) || 0;
        const mobile = parseFloat(data.mobile_allowance) || 0;
        const perdiem = parseFloat(data.perdiem) || 0;
        const monthlyPerdiem = parseFloat(data.monthly_perdiem) || 0;

        const totalAllowances = hardship + project + responsibility + position + transport + house + food + mobile + perdiem + monthlyPerdiem;
        const grossSalary = basic + totalAllowances;
        const employeePension = Math.round(basic * 0.07 * 100) / 100;
        const companyPension = Math.round(basic * 0.11 * 100) / 100;
        const totalPension = Math.round((employeePension + companyPension) * 100) / 100;
        const netBase = Math.max(0, grossSalary - employeePension);

        return {
            basic,
            totalAllowances,
            grossSalary,
            employeePension,
            companyPension,
            totalPension,
            netBase,
        };
    }, [data]);

    // Error grouping per step for stepper indicators
    const stepErrors = useMemo(() => {
        const s1Keys = ['full_name', 'gender', 'marital_status', 'education_status', 'phone', 'email', 'region', 'city', 'sub_city', 'woreda', 'house_no', 'emergency_contact_name', 'emergency_contact_relationship', 'emergency_contact_phone'];
        const s2Keys = ['file_no', 'department_id', 'position', 'work_place', 'employment_type', 'contract_type', 'status', 'grade', 'step'];
        const s3Keys = ['employment_date', 'employment_date_ec', 'birth_date', 'birth_date_ec', 'contract_end_date'];
        const s4Keys = ['basic_salary', 'responsibility_allowance', 'project_allowance', 'position_allowance', 'hardship_allowance', 'transport_allowance', 'house_allowance', 'mobile_allowance', 'food_allowance', 'perdiem', 'monthly_perdiem', 'bank_name', 'bank_account_no', 'tin_no', 'social_security_no', 'poessa_no', 'psssa_no', 'plate_number', 'remarks'];

        const hasErr = (keys: string[]) => keys.some((k) => !!errors[k as keyof typeof errors]);
        return {
            1: hasErr(s1Keys),
            2: hasErr(s2Keys),
            3: hasErr(s3Keys),
            4: hasErr(s4Keys),
            5: false,
        };
    }, [errors]);

    // Client-side step validation
    const validateStep = (currentStep: number): boolean => {
        if (currentStep === 1) {
            return Boolean(data.full_name.trim() && data.gender);
        }
        if (currentStep === 2) {
            return Boolean(data.file_no.trim() && data.department_id && data.position.trim() && data.work_place);
        }
        if (currentStep === 3) {
            return Boolean(data.employment_date && data.employment_date_ec);
        }
        if (currentStep === 4) {
            return Boolean(data.basic_salary !== '' && !isNaN(Number(data.basic_salary)) && Number(data.basic_salary) >= 0);
        }
        return true;
    };

    const nextStep = () => {
        setStepAttempted(true);
        if (validateStep(step)) {
            setStepAttempted(false);
            setStep((s) => Math.min(5, s + 1));
        }
    };

    const prevStep = () => {
        setStepAttempted(false);
        setStep((s) => Math.max(1, s - 1));
    };

    const handleStepJump = (target: number) => {
        if (target < step) {
            setStep(target);
            return;
        }
        // If jumping forward, ensure current step is valid
        if (validateStep(step)) {
            setStep(target);
        } else {
            setStepAttempted(true);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('employees.store'), {
            onError: (errs) => {
                // Auto-route to the first step containing errors
                if (stepErrors[1]) setStep(1);
                else if (stepErrors[2]) setStep(2);
                else if (stepErrors[3]) setStep(3);
                else if (stepErrors[4]) setStep(4);
            },
        });
    };

    const steps = [
        {
            num: 1,
            title: 'Personal & Contacts',
            subtitle: 'Identity & Address',
            icon: RiUserLine,
            heroTitle: 'Personal Profile & Residential Demographics',
            heroDescription: 'Official identification credentials, national citizenship hierarchy, and emergency contacts.',
            imageSrc: '/images/illustrations/onboard-step-1-identity.png',
            imageAlt: 'Employee smart ID card and location pin',
        },
        {
            num: 2,
            title: 'Role & Assignment',
            subtitle: 'Unit, File & Workplace',
            icon: RiBriefcaseLine,
            heroTitle: 'Department, Position & Workplace Assignment',
            heroDescription: 'Physical filing code index, organizational hierarchy, and statutory probation classification.',
            imageSrc: '/images/illustrations/onboard-step-2-assignment.png',
            imageAlt: 'Engineering briefcase and organizational hierarchy badge',
        },
        {
            num: 3,
            title: 'Dates & Milestones',
            subtitle: 'Dual E.C. / G.C. Sync',
            icon: RiCalendarLine,
            heroTitle: 'Dual Calendar Dates & Milestone Engine',
            heroDescription: 'Synchronized Ethiopian Calendar (E.C.) and Gregorian (G.C.) dates with retirement projection.',
            imageSrc: '/images/illustrations/onboard-step-3-dates.png',
            imageAlt: 'Dual Ethiopian and Gregorian calendar with chronometer dial',
        },
        {
            num: 4,
            title: 'Compensation & Bank',
            subtitle: 'Wage, Allowances & Pension',
            icon: RiBankCardLine,
            heroTitle: 'Statutory Wage, Itemized Allowances & Banking',
            heroDescription: 'Base monthly salary, field & fringe allowances, and CBE payroll disbursement details.',
            imageSrc: '/images/illustrations/onboard-step-4-compensation.png',
            imageAlt: 'Payroll bank card and POESSA verification shield',
        },
        {
            num: 5,
            title: 'Review Dossier',
            subtitle: 'Pre-Flight Verification',
            icon: RiFileCheckLine,
            heroTitle: 'Pre-Flight Personnel Dossier Verification',
            heroDescription: 'Review all personnel parameters before finalizing registration into Elhadar HRMS records.',
            imageSrc: '/images/illustrations/onboard-step-5-review.png',
            imageAlt: 'Verified personnel dossier folder and emerald check seal',
        },
    ];

    const activeStep = steps[step - 1] ?? steps[0];

    const onboardingBackdrop = (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
            <div
                className="absolute inset-0 opacity-100"
                style={{
                    backgroundImage:
                        'radial-gradient(85% 55% at 85% 6%, rgba(0, 102, 204, 0.10) 0%, rgba(27, 122, 230, 0.04) 42%, transparent 78%)',
                }}
            />
        </div>
    );

    const selectedDepartment = useMemo(() => {
        return departments.find((d) => String(d.id) === String(data.department_id));
    }, [departments, data.department_id]);

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'ETB',
            minimumFractionDigits: 2,
        }).format(val).replace('ETB', 'ETB ');
    };

    return (
        <AuthenticatedLayout
            title="Onboard Personnel"
            subtitle="Register new personnel compliant with Ethiopian Labour Proclamation 1156/2019 and POESSA pension framework."
            backdrop={onboardingBackdrop}
        >
            <Head title="Onboard Personnel - Elhadar Engineering HRMS" />

            {/* Back Navigation Bar */}
            <div className="mb-5 flex items-center justify-between">
                <Button
                    type="button"
                    variant="ghost"
                    size="small"
                    leadingIcon={RiArrowLeftLine}
                    onClick={() => router.visit(route('employees.index'))}
                    className="text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                    Back to Staff Directory
                </Button>
                <div className="flex items-center gap-2.5">
                    <span className="text-sm text-muted-foreground">
                        Step <span className="font-bold text-foreground">{step}</span> of 5
                    </span>
                    <Chip variant="caption" color="neutral" className="text-xs font-medium px-3 py-1">
                        {step === 5 ? 'Pre-Flight Verification' : 'Data Entry In Progress'}
                    </Chip>
                </div>
            </div>

            {/* Apple Connected Pill Stepper Track */}
            <div data-tour="create-stepper" className="mb-7 relative overflow-hidden bg-card/90 backdrop-blur-md border border-border/80 rounded-2xl p-3.5 shadow-xs">
                <nav aria-label="Onboarding Progress" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {steps.map((st) => {
                        const isActive = step === st.num;
                        const isDone = step > st.num;
                        const hasError = stepErrors[st.num as keyof typeof stepErrors];

                        return (
                            <Button
                                key={st.num}
                                type="button"
                                variant="ghost"
                                onClick={() => handleStepJump(st.num)}
                                className={`group h-auto justify-start flex items-center gap-3.5 p-3.5 rounded-xl text-left transition-all border ${
                                    isActive
                                        ? 'bg-gradient-to-br from-[#1b7ae6] via-[#0066cc] to-[#092c63] border-[#2b7de9]/60 shadow-[0_8px_20px_rgba(0,102,204,0.28)] text-white hover:text-white'
                                        : isDone
                                        ? 'bg-emerald-500/5 dark:bg-emerald-500/10 border-emerald-500/35 hover:bg-emerald-500/10'
                                        : 'bg-card border-border/70 hover:bg-muted/40'
                                }`}
                            >
                                <div className={`relative w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full flex items-center justify-center text-sm sm:text-base font-bold transition-all shadow-xs ${
                                    hasError
                                        ? 'bg-destructive text-destructive-foreground'
                                        : isActive
                                        ? 'bg-white/20 text-white ring-2 ring-white/40 backdrop-blur-xs'
                                        : isDone
                                        ? 'bg-[#34c759] text-white dark:bg-[#30d158]'
                                        : 'bg-muted text-muted-foreground border border-border/60'
                                }`}>
                                    {isDone && !hasError ? (
                                        <RiCheckLine className="w-5 h-5 stroke-[2.8]" />
                                    ) : hasError ? (
                                        <RiErrorWarningLine className="w-5 h-5" />
                                    ) : (
                                        st.num
                                    )}
                                </div>
                                <div className="min-w-0 flex-1 text-left">
                                    <div className="flex items-center gap-1.5">
                                        <p className={`text-sm sm:text-[15px] font-bold truncate leading-tight ${
                                            isActive
                                                ? 'text-white'
                                                : isDone
                                                ? 'text-foreground'
                                                : 'text-foreground/90'
                                        }`}>
                                            {st.title}
                                        </p>
                                        {hasError && (
                                            <span className="w-2 h-2 rounded-full bg-destructive shrink-0" />
                                        )}
                                    </div>
                                    <p className={`text-xs sm:text-[13px] truncate leading-tight mt-1 block font-normal ${
                                        isActive ? 'text-blue-100/85' : 'text-muted-foreground'
                                    }`}>
                                        {st.subtitle}
                                    </p>
                                </div>
                            </Button>
                        );
                    })}
                </nav>
                <div className="mt-3 h-1 w-full rounded-full bg-muted/60 overflow-hidden">
                    <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-[#38bdf8] via-[#0066cc] to-[#1d4ed8]"
                        initial={false}
                        animate={{ width: `${(step / steps.length) * 100}%` }}
                        transition={{ duration: 0.35, ease: 'easeOut' }}
                    />
                </div>
            </div>

            {/* Multi-Step Form Container */}
            <BoardCard className="relative overflow-visible rounded-2xl border border-border/80 bg-card shadow-[0_18px_45px_rgba(2,10,28,0.08)] dark:shadow-[0_22px_50px_rgba(0,0,0,0.45)]">
                <form onSubmit={handleSubmit}>
                    {/* Cobalt Textured Step Hero Banner with Pop-Out 3D Illustration */}
                    <div
                        className="relative overflow-visible rounded-t-2xl px-6 py-6 sm:px-8 sm:py-7 text-white"
                        style={{
                            backgroundImage:
                                'radial-gradient(110% 100% at 88% 12%, #1b7ae6 0%, #0066cc 34%, #092c63 72%, #041026 100%)',
                        }}
                    >
                        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-t-2xl">
                            <div
                                className="absolute inset-0 opacity-[0.18] mix-blend-overlay"
                                style={{
                                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='obNoise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23obNoise)' opacity='0.75'/%3E%3C/svg%3E")`,
                                }}
                            />
                            <div className="absolute -top-10 -right-10 w-64 h-64 rounded-full bg-[#4da3ff]/35 blur-2xl" />
                            <div className="absolute inset-0 bg-gradient-to-tr from-[#030d20]/85 via-[#061c42]/35 to-transparent" />
                            <div className="absolute inset-0 rounded-t-2xl ring-1 ring-inset ring-white/15" />
                        </div>

                        {/* Top-Right Pop-Out 3D Step Illustration */}
                        <div className="pointer-events-none absolute -top-6 -right-3 sm:-top-8 sm:-right-4 z-10">
                            <AnimatePresence mode="wait">
                                <motion.img
                                    key={activeStep.num}
                                    src={activeStep.imageSrc}
                                    alt={activeStep.imageAlt}
                                    initial={{ opacity: 0, scale: 0.9, y: 8 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.92, y: -6 }}
                                    transition={{ duration: 0.28, ease: 'easeOut' }}
                                    className="h-28 sm:h-36 w-auto object-contain select-none drop-shadow-[0_18px_28px_rgba(2,10,28,0.65)]"
                                />
                            </AnimatePresence>
                        </div>

                        <div className="relative z-20 max-w-[70%] sm:max-w-[68%]">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-sky-200/90">
                                Step {activeStep.num} of {steps.length} &middot; {activeStep.title}
                            </span>
                            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1.5 leading-snug">
                                {activeStep.heroTitle}
                            </h2>
                            <p className="text-xs sm:text-sm text-blue-100/85 mt-1 max-w-xl leading-relaxed">
                                {activeStep.heroDescription}
                            </p>
                        </div>
                    </div>

                    {/* Smooth Vertical Transition Gradient Into Form Body */}
                    <div className="bg-gradient-to-b from-[#0066cc]/[0.05] via-transparent to-transparent dark:from-[#2997ff]/[0.08]">
                    {/* ========================================================================= */}
                    {/* Step 1: Personal & Demographics */}
                    {/* ========================================================================= */}
                    {step === 1 && (
                        <div className="p-6 md:p-8 space-y-6">

                            {/* Tripartite Full Name, Gender, Marital Status */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Label isRequired className="text-sm font-semibold text-foreground">
                                            Full Legal Name (Tripartite)
                                        </Label>
                                        <span className="text-xs font-normal text-muted-foreground">First Father Grandfather</span>
                                    </div>
                                    <Input
                                        isRequired
                                        value={data.full_name}
                                        onChange={(val) => setData('full_name', val)}
                                        placeholder="e.g. Alazar Bekele Tadesse"
                                        isInvalid={Boolean(errors.full_name || (stepAttempted && !data.full_name.trim()))}
                                        hint={errors.full_name || (stepAttempted && !data.full_name.trim() ? 'Full legal name is required.' : undefined)}
                                        fieldClassName="h-11"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Select
                                        label="Gender"
                                        isRequired
                                        placeholder="Select gender"
                                        selectedKey={data.gender}
                                        onSelectionChange={(v) => v && setData('gender', String(v) as 'Male' | 'Female')}
                                        triggerClassName="h-11"
                                    >
                                        <SelectItem id="Male" textValue="Male">Male</SelectItem>
                                        <SelectItem id="Female" textValue="Female">Female</SelectItem>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Select
                                        label="Marital Status"
                                        placeholder="Select marital status"
                                        selectedKey={data.marital_status}
                                        onSelectionChange={(v) => v && setData('marital_status', String(v))}
                                        triggerClassName="h-11"
                                    >
                                        <SelectItem id="Single" textValue="Single">Single</SelectItem>
                                        <SelectItem id="Married" textValue="Married">Married</SelectItem>
                                        <SelectItem id="Divorced" textValue="Divorced">Divorced</SelectItem>
                                        <SelectItem id="Widowed" textValue="Widowed">Widowed</SelectItem>
                                    </Select>
                                </div>
                            </div>

                            {/* Educational Attainment, Phone, Email */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-1">
                                <div className="space-y-2">
                                    <Input
                                        label="Educational Attainment"
                                        value={data.education_status}
                                        onChange={(val) => setData('education_status', val)}
                                        placeholder="e.g. BSc in Civil Engineering"
                                        fieldClassName="h-11"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Label className="text-sm font-semibold text-foreground">Mobile Phone</Label>
                                        <span className="text-xs font-normal text-muted-foreground">ET (+251)</span>
                                    </div>
                                    <Input
                                        leadingIcon={RiPhoneLine}
                                        value={data.phone}
                                        onChange={(val) => setData('phone', val)}
                                        placeholder="0911 234 567"
                                        isInvalid={Boolean(errors.phone)}
                                        hint={errors.phone}
                                        fieldClassName="h-11"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Input
                                        label="Official Email Address"
                                        type="email"
                                        leadingIcon={RiMailLine}
                                        value={data.email}
                                        onChange={(val) => setData('email', val)}
                                        placeholder="name@elhadar.com"
                                        isInvalid={Boolean(errors.email)}
                                        hint={errors.email}
                                        fieldClassName="h-11"
                                    />
                                </div>
                            </div>

                            <Divider className="my-2" />

                            {/* Ethiopian Administrative Residence (Offline Resilient) */}
                            <div className="space-y-4">
                                <div>
                                    <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                                        Residential Address Hierarchy
                                    </h3>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        Regional state, municipal sub-city/zone, woreda, and residential identifier.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                                    <div className="space-y-2">
                                        <Select
                                            label="Region / State"
                                            placeholder="Select region"
                                            selectedKey={data.region || null}
                                            onSelectionChange={(val) => val && handleRegionChange(String(val))}
                                            triggerClassName="h-11"
                                        >
                                            {ETHIOPIAN_REGIONS.map((r) => (
                                                <SelectItem key={r} id={r} textValue={r}>{r}</SelectItem>
                                            ))}
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <Select
                                            label={data.region === 'Addis Ababa' ? 'Sub-City (K/Ketema)' : 'Zone / City'}
                                            placeholder="Select zone/sub-city"
                                            selectedKey={data.sub_city || null}
                                            onSelectionChange={(val) => {
                                                if (!val) return;
                                                const v = String(val);
                                                setData('sub_city', v);
                                                setData('city', v);
                                            }}
                                            triggerClassName="h-11"
                                        >
                                            {availableSubCities.map((sc) => (
                                                <SelectItem key={sc} id={sc} textValue={sc}>{sc}</SelectItem>
                                            ))}
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <Input
                                            label="Woreda / Kebele"
                                            value={data.woreda}
                                            onChange={(val) => setData('woreda', val)}
                                            placeholder="e.g. Woreda 03"
                                            fieldClassName="h-11"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Input
                                            label="House / Flat Number"
                                            value={data.house_no}
                                            onChange={(val) => setData('house_no', val)}
                                            placeholder="e.g. H-401 / New"
                                            fieldClassName="h-11"
                                        />
                                    </div>
                                </div>
                            </div>

                            <Divider className="my-2" />

                            {/* Emergency Contact Dossier */}
                            <div className="space-y-4">
                                <div>
                                    <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                                        Emergency Contact Details
                                    </h3>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        Primary next-of-kin contact for field mobilization and safety communications.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <div className="space-y-2">
                                        <Input
                                            label="Contact Full Name"
                                            value={data.emergency_contact_name}
                                            onChange={(val) => setData('emergency_contact_name', val)}
                                            placeholder="e.g. Almaz Bekele"
                                            fieldClassName="h-11"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Input
                                            label="Relationship"
                                            value={data.emergency_contact_relationship}
                                            onChange={(val) => setData('emergency_contact_relationship', val)}
                                            placeholder="e.g. Spouse, Brother, Father"
                                            fieldClassName="h-11"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Input
                                            label="Telephone Number"
                                            value={data.emergency_contact_phone}
                                            onChange={(val) => setData('emergency_contact_phone', val)}
                                            placeholder="0911 998 877"
                                            fieldClassName="h-11"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ========================================================================= */}
                    {/* Step 2: Role & Organizational Assignment */}
                    {/* ========================================================================= */}
                    {step === 2 && (
                        <div className="p-6 md:p-8 space-y-6">

                            {/* Filing Index, Department, Position */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Label isRequired className="text-sm font-semibold text-foreground">
                                            File Number (Filing Index)
                                        </Label>
                                        <span className="text-xs font-normal text-muted-foreground">Unique Index</span>
                                    </div>
                                    <Input
                                        isRequired
                                        value={data.file_no}
                                        onChange={(val) => setData('file_no', val)}
                                        placeholder="e.g. EH-ENG-042"
                                        isInvalid={Boolean(errors.file_no || (stepAttempted && !data.file_no.trim()))}
                                        hint={errors.file_no || (stepAttempted && !data.file_no.trim() ? 'File number index is required.' : undefined)}
                                        fieldClassName="h-11"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Select
                                        label="Department"
                                        isRequired
                                        placeholder="Select department"
                                        selectedKey={String(data.department_id) || null}
                                        onSelectionChange={(v) => v && setData('department_id', String(v))}
                                        triggerClassName="h-11"
                                    >
                                        {departments.map((dept) => (
                                            <SelectItem key={dept.id} id={String(dept.id)} textValue={dept.name}>
                                                {dept.name}
                                            </SelectItem>
                                        ))}
                                    </Select>
                                    {errors.department_id && <p className="text-xs text-destructive">{errors.department_id}</p>}
                                </div>

                                <div className="space-y-2">
                                    <Input
                                        label="Position / Job Title"
                                        isRequired
                                        value={data.position}
                                        onChange={(val) => setData('position', val)}
                                        placeholder="e.g. Senior Electrical Project Engineer"
                                        isInvalid={Boolean(errors.position || (stepAttempted && !data.position.trim()))}
                                        hint={errors.position || (stepAttempted && !data.position.trim() ? 'Position title is required.' : undefined)}
                                        fieldClassName="h-11"
                                    />
                                </div>
                            </div>

                            {/* Workplace Deployment & Contract Model */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-1">
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Label isRequired className="text-sm font-semibold text-foreground">
                                            Work Place
                                        </Label>
                                        <span className="text-xs font-normal text-muted-foreground">Operational Station</span>
                                    </div>
                                    <Select
                                        aria-label="Work Place"
                                        isRequired
                                        placeholder="Select workplace"
                                        selectedKey={data.work_place || null}
                                        onSelectionChange={(v) => v && setData('work_place', String(v))}
                                        triggerClassName="h-11"
                                    >
                                        {workplaceOptions.map((wp) => (
                                            <SelectItem key={wp.value} id={wp.value} textValue={wp.label}>
                                                {wp.label}
                                            </SelectItem>
                                        ))}
                                    </Select>
                                    {errors.work_place && <p className="text-xs text-destructive">{errors.work_place}</p>}
                                </div>

                                <div className="space-y-2">
                                    <Select
                                        label="Contract Model"
                                        isRequired
                                        selectedKey={data.contract_type}
                                        onSelectionChange={(v) => v && setData('contract_type', String(v) as 'Permanent' | 'Contract' | 'Daily')}
                                        triggerClassName="h-11"
                                    >
                                        <SelectItem id="Permanent" textValue="Permanent">Permanent</SelectItem>
                                        <SelectItem id="Contract" textValue="Fixed-Term Contract">Fixed-Term Contract</SelectItem>
                                        <SelectItem id="Daily" textValue="Daily / Casual Labor">Daily / Casual Labor</SelectItem>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Select
                                        label="Initial Status"
                                        isRequired
                                        selectedKey={data.status}
                                        onSelectionChange={(v) => v && setData('status', String(v) as 'Probation' | 'Permanent' | 'Contract')}
                                        triggerClassName="h-11"
                                    >
                                        <SelectItem id="Probation" textValue="Probation (Under Evaluation)">Probation (Under Evaluation)</SelectItem>
                                        <SelectItem id="Permanent" textValue="Permanent (Confirmed)">Permanent (Confirmed)</SelectItem>
                                        <SelectItem id="Contract" textValue="Fixed Contract">Fixed Contract</SelectItem>
                                    </Select>
                                </div>
                            </div>

                            <Divider className="my-2" />

                            {/* Statutory Classification & Grade/Step */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                <div className="space-y-2">
                                    <Select
                                        label="Employment Classification"
                                        isRequired
                                        selectedKey={data.employment_type}
                                        onSelectionChange={(v) => v && setData('employment_type', String(v) as 'Non-Managerial' | 'Managerial')}
                                        triggerClassName="h-11"
                                    >
                                        <SelectItem id="Non-Managerial" textValue="Non-Managerial Staff">Non-Managerial Staff</SelectItem>
                                        <SelectItem id="Managerial" textValue="Managerial / Executive Staff">Managerial / Executive Staff</SelectItem>
                                    </Select>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {data.employment_type === 'Non-Managerial'
                                            ? 'Statutory 60 working days probation under Labour Proclamation 1156/2019.'
                                            : 'Statutory 90 calendar days probation for managerial leadership.'}
                                    </p>
                                </div>

                                <div className="space-y-2">
                                    <Input
                                        label="Salary Grade"
                                        value={data.grade}
                                        onChange={(val) => setData('grade', val)}
                                        placeholder="e.g. IV, VII, X"
                                        fieldClassName="h-11"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Input
                                        label="Salary Step"
                                        value={data.step}
                                        onChange={(val) => setData('step', val)}
                                        placeholder="e.g. 1, 2, 3"
                                        fieldClassName="h-11"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ========================================================================= */}
                    {/* Step 3: Dual Calendar Dates & Milestones */}
                    {/* ========================================================================= */}
                    {step === 3 && (
                        <div data-tour="create-dates-ec" className="p-6 md:p-8 space-y-6">

                            {/* Employment Date Sync Block */}
                            <div className="p-5 rounded-xl bg-muted/40 border border-border space-y-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <RiCalendarLine className="w-4 h-4 text-[#0066cc] dark:text-[#2997ff]" />
                                        <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                                            Date of Employment (Hiring Milestone) <span className="text-destructive">*</span>
                                        </h3>
                                    </div>
                                    <Chip variant="caption" color="neutral" className="text-xs font-medium px-2.5 py-0.5">
                                        Bidirectional Sync
                                    </Chip>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <div className="space-y-2">
                                        <Label isRequired className="text-sm font-semibold text-foreground">
                                            Gregorian Calendar (G.C.)
                                        </Label>
                                        <DatePicker
                                            aria-label="Employment Date Gregorian"
                                            value={safeParseDate(data.employment_date)}
                                            onChange={(d) => handleGcEmploymentDateChange(d ? d.toString() : '')}
                                        />
                                        {errors.employment_date && <p className="text-xs text-destructive">{errors.employment_date}</p>}
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Label isRequired className="text-sm font-semibold text-foreground">
                                                Ethiopian Calendar (E.C.)
                                            </Label>
                                            <span className="text-xs font-normal text-muted-foreground">DD/MM/YYYY</span>
                                        </div>
                                        <Input
                                            isRequired
                                            value={data.employment_date_ec}
                                            onChange={handleEcEmploymentDateChange}
                                            placeholder="DD/MM/YYYY E.C."
                                            fieldClassName="h-11"
                                            inputClassName="font-semibold text-[#0066cc] dark:text-[#2997ff]"
                                            isInvalid={Boolean(errors.employment_date_ec)}
                                            hint={errors.employment_date_ec}
                                        />
                                        {data.employment_date && (
                                            <p className="text-xs font-medium text-[#0066cc] dark:text-[#2997ff]">
                                                {formatEthiopianDisplay(gcToEc(data.employment_date))}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Birth Date & Retirement Engine */}
                            <div className="p-5 rounded-xl bg-muted/40 border border-border space-y-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <RiTimeLine className="w-4 h-4 text-muted-foreground" />
                                        <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                                            Date of Birth &amp; Statutory 60-Year Retirement Projection
                                        </h3>
                                    </div>
                                    {computedRetirement && (
                                        <Chip variant="caption" color="neutral" className="text-xs font-semibold px-2.5 py-0.5">
                                            Retires: {computedRetirement.yearGc} G.C. ({computedRetirement.ec})
                                        </Chip>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <div className="space-y-2">
                                        <Label className="text-sm font-semibold text-foreground">
                                            Birth Date in Gregorian (G.C.)
                                        </Label>
                                        <DatePicker
                                            aria-label="Birth Date Gregorian"
                                            value={safeParseDate(data.birth_date)}
                                            onChange={(d) => handleGcBirthDateChange(d ? d.toString() : '')}
                                        />
                                        {errors.birth_date && <p className="text-xs text-destructive">{errors.birth_date}</p>}
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Label className="text-sm font-semibold text-foreground">
                                                Birth Date in Ethiopian Calendar (E.C.)
                                            </Label>
                                            <span className="text-xs font-normal text-muted-foreground">DD/MM/YYYY</span>
                                        </div>
                                        <Input
                                            value={data.birth_date_ec}
                                            onChange={handleEcBirthDateChange}
                                            placeholder="DD/MM/YYYY E.C."
                                            fieldClassName="h-11"
                                            isInvalid={Boolean(errors.birth_date_ec)}
                                            hint={errors.birth_date_ec}
                                        />
                                        {data.birth_date && (
                                            <p className="text-xs font-medium text-muted-foreground">
                                                {formatEthiopianDisplay(gcToEc(data.birth_date))}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Fixed Term Contract End Date (Only if Contract) */}
                            {data.contract_type === 'Contract' && (
                                <div className="p-5 rounded-xl bg-muted/40 border border-border space-y-3">
                                    <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                                        Fixed-Term Contract Expiration Date
                                    </h3>
                                    <div className="max-w-xs space-y-2">
                                        <DatePicker
                                            aria-label="Contract Expiration Date"
                                            value={safeParseDate(data.contract_end_date)}
                                            onChange={(d) => setData('contract_end_date', d ? d.toString() : '')}
                                        />
                                        <p className="text-xs text-muted-foreground">
                                            Specifies tenure ceiling for automated renewal notifications.
                                        </p>
                                        {errors.contract_end_date && <p className="text-xs text-destructive">{errors.contract_end_date}</p>}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* ========================================================================= */}
                    {/* Step 4: Compensation & Statutory Banking */}
                    {/* ========================================================================= */}
                    {step === 4 && (
                        <div data-tour="create-salary-breakdown" className="p-6 md:p-8 space-y-6">

                            {/* Base Monthly Wage & Live Receipt Tile */}
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                <div className="lg:col-span-2 space-y-5">
                                    <div className="p-5 rounded-xl bg-muted/40 border border-border space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <Label isRequired className="text-sm font-bold uppercase tracking-wider text-foreground">
                                                Basic Monthly Salary (ETB)
                                            </Label>
                                            <span className="text-xs font-normal text-muted-foreground">Pension Base</span>
                                        </div>
                                        <NumberField
                                            aria-label="Basic Monthly Salary"
                                            isRequired
                                            minValue={0}
                                            step={0.01}
                                            formatOptions={{ maximumFractionDigits: 2 }}
                                            value={data.basic_salary === '' ? NaN : Number(data.basic_salary)}
                                            onChange={(val) => setData('basic_salary', Number.isNaN(val) ? '' : String(val))}
                                            placeholder="0.00"
                                            isInvalid={Boolean(errors.basic_salary)}
                                            hint={errors.basic_salary}
                                            fieldClassName="h-12"
                                        />
                                        <p className="text-xs text-muted-foreground">
                                            Subject to 7% employee pension deduction and 11% employer contribution per Proclamation 1268/2022.
                                        </p>
                                    </div>

                                    {/* Operational & Field Allowances */}
                                    <div className="space-y-3">
                                        <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                                            Operational &amp; Field Allowances (ETB)
                                        </h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                                            <NumberField
                                                label="Hardship Allowance"
                                                minValue={0}
                                                step={0.01}
                                                formatOptions={{ maximumFractionDigits: 2 }}
                                                value={Number(data.hardship_allowance) || 0}
                                                onChange={(val) => setData('hardship_allowance', String(Number.isNaN(val) ? 0 : val))}
                                                fieldClassName="h-10"
                                            />
                                            <NumberField
                                                label="Project Site Allowance"
                                                minValue={0}
                                                step={0.01}
                                                formatOptions={{ maximumFractionDigits: 2 }}
                                                value={Number(data.project_allowance) || 0}
                                                onChange={(val) => setData('project_allowance', String(Number.isNaN(val) ? 0 : val))}
                                                fieldClassName="h-10"
                                            />
                                            <NumberField
                                                label="Position Allowance"
                                                minValue={0}
                                                step={0.01}
                                                formatOptions={{ maximumFractionDigits: 2 }}
                                                value={Number(data.position_allowance) || 0}
                                                onChange={(val) => setData('position_allowance', String(Number.isNaN(val) ? 0 : val))}
                                                fieldClassName="h-10"
                                            />
                                            <NumberField
                                                label="Responsibility"
                                                minValue={0}
                                                step={0.01}
                                                formatOptions={{ maximumFractionDigits: 2 }}
                                                value={Number(data.responsibility_allowance) || 0}
                                                onChange={(val) => setData('responsibility_allowance', String(Number.isNaN(val) ? 0 : val))}
                                                fieldClassName="h-10"
                                            />
                                        </div>
                                    </div>

                                    {/* Standard Fringe Allowances */}
                                    <div className="space-y-3">
                                        <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                                            Standard Fringe Allowances (ETB)
                                        </h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                                            <NumberField
                                                label="Transport Allowance"
                                                minValue={0}
                                                step={0.01}
                                                formatOptions={{ maximumFractionDigits: 2 }}
                                                value={Number(data.transport_allowance) || 0}
                                                onChange={(val) => setData('transport_allowance', String(Number.isNaN(val) ? 0 : val))}
                                                fieldClassName="h-10"
                                            />
                                            <NumberField
                                                label="Housing Allowance"
                                                minValue={0}
                                                step={0.01}
                                                formatOptions={{ maximumFractionDigits: 2 }}
                                                value={Number(data.house_allowance) || 0}
                                                onChange={(val) => setData('house_allowance', String(Number.isNaN(val) ? 0 : val))}
                                                fieldClassName="h-10"
                                            />
                                            <NumberField
                                                label="Food Allowance"
                                                minValue={0}
                                                step={0.01}
                                                formatOptions={{ maximumFractionDigits: 2 }}
                                                value={Number(data.food_allowance) || 0}
                                                onChange={(val) => setData('food_allowance', String(Number.isNaN(val) ? 0 : val))}
                                                fieldClassName="h-10"
                                            />
                                            <NumberField
                                                label="Mobile Allowance"
                                                minValue={0}
                                                step={0.01}
                                                formatOptions={{ maximumFractionDigits: 2 }}
                                                value={Number(data.mobile_allowance) || 0}
                                                onChange={(val) => setData('mobile_allowance', String(Number.isNaN(val) ? 0 : val))}
                                                fieldClassName="h-10"
                                            />
                                        </div>
                                    </div>

                                    {/* Per Diem & Site Subsistence */}
                                    <div className="space-y-3">
                                        <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                                            Per Diem &amp; Site Subsistence (ETB)
                                        </h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                                            <NumberField
                                                label="Per Diem Allowance"
                                                minValue={0}
                                                step={0.01}
                                                formatOptions={{ maximumFractionDigits: 2 }}
                                                value={Number(data.perdiem) || 0}
                                                onChange={(val) => setData('perdiem', String(Number.isNaN(val) ? 0 : val))}
                                                fieldClassName="h-10"
                                            />
                                            <NumberField
                                                label="Monthly Per Diem Allowance"
                                                minValue={0}
                                                step={0.01}
                                                formatOptions={{ maximumFractionDigits: 2 }}
                                                value={Number(data.monthly_perdiem) || 0}
                                                onChange={(val) => setData('monthly_perdiem', String(Number.isNaN(val) ? 0 : val))}
                                                fieldClassName="h-10"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Live Statutory Payroll Receipt Card */}
                                <div className="p-5 rounded-xl bg-muted/30 border border-border flex flex-col justify-between space-y-5">
                                    <div>
                                        <div className="flex items-center gap-2 pb-3 border-b border-border/60">
                                            <RiReceiptLine className="w-4 h-4 text-[#0066cc] dark:text-[#2997ff]" />
                                            <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                                                Live Statutory Receipt
                                            </h3>
                                        </div>

                                        <div className="divide-y divide-border/60 text-sm mt-3">
                                            <div className="py-2.5 flex justify-between items-center">
                                                <span className="text-muted-foreground">Basic Salary</span>
                                                <span className="font-semibold text-foreground">{formatCurrency(payrollMetrics.basic)}</span>
                                            </div>
                                            <div className="py-2.5 flex justify-between items-center">
                                                <span className="text-muted-foreground">Total Allowances</span>
                                                <span className="font-semibold text-foreground">{formatCurrency(payrollMetrics.totalAllowances)}</span>
                                            </div>
                                            <div className="py-3 flex justify-between items-center text-base font-bold text-foreground">
                                                <span>Gross Monthly Pay</span>
                                                <span className="text-[#0066cc] dark:text-[#2997ff]">{formatCurrency(payrollMetrics.grossSalary)}</span>
                                            </div>
                                            <div className="py-2.5 flex justify-between items-center text-muted-foreground">
                                                <span>Employee Pension (7%)</span>
                                                <span className="text-destructive font-medium">-{formatCurrency(payrollMetrics.employeePension)}</span>
                                            </div>
                                            <div className="py-2.5 flex justify-between items-center text-muted-foreground">
                                                <span>Employer Share (11%)</span>
                                                <span className="font-medium text-foreground">+{formatCurrency(payrollMetrics.companyPension)}</span>
                                            </div>
                                            <div className="py-2.5 flex justify-between items-center font-semibold">
                                                <span>Total Pension (18%)</span>
                                                <span className="text-foreground">{formatCurrency(payrollMetrics.totalPension)}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-3.5 rounded-xl bg-card border border-border/80 text-xs text-muted-foreground">
                                        Computed in accordance with Ethiopian Private Organizations Pension Proclamation 1268/2022.
                                    </div>
                                </div>
                            </div>

                            <Divider className="my-2" />

                            {/* Banking & Statutory ID Credentials */}
                            <div className="space-y-4">
                                <div>
                                    <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                                        Commercial Banking &amp; Tax Identification
                                    </h3>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        Direct deposit bank details, TIN tax index, and POESSA pension documentation.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                    <div className="space-y-2">
                                        <Select
                                            label="Commercial Bank"
                                            placeholder="Select bank"
                                            selectedKey={data.bank_name || null}
                                            onSelectionChange={(v) => v && setData('bank_name', String(v))}
                                            triggerClassName="h-11"
                                        >
                                            {ETHIOPIAN_BANKS.map((b) => (
                                                <SelectItem key={b} id={b} textValue={b}>{b}</SelectItem>
                                            ))}
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Label className="text-sm font-semibold text-foreground">Bank Account Number</Label>
                                            <span className="text-xs font-normal text-muted-foreground">CBE 13-digit</span>
                                        </div>
                                        <Input
                                            value={data.bank_account_no}
                                            onChange={(val) => setData('bank_account_no', val)}
                                            placeholder="1000..."
                                            fieldClassName="h-11"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Label className="text-sm font-semibold text-foreground">Taxpayer ID (TIN)</Label>
                                            <span className="text-xs font-normal text-muted-foreground">10-digit</span>
                                        </div>
                                        <Input
                                            value={data.tin_no}
                                            onChange={(val) => setData('tin_no', val)}
                                            placeholder="0012345678"
                                            fieldClassName="h-11"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Input
                                            label="POESSA Pension No (Private)"
                                            value={data.poessa_no}
                                            onChange={(val) => setData('poessa_no', val)}
                                            placeholder="POESSA-..."
                                            fieldClassName="h-11"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Input
                                            label="PSSSA Pension No (Public)"
                                            value={data.psssa_no}
                                            onChange={(val) => setData('psssa_no', val)}
                                            placeholder="PSSSA-..."
                                            fieldClassName="h-11"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Input
                                            label="Social Security No"
                                            value={data.social_security_no}
                                            onChange={(val) => setData('social_security_no', val)}
                                            placeholder="SS-..."
                                            fieldClassName="h-11"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Input
                                            label="Assigned Vehicle Plate No"
                                            value={data.plate_number}
                                            onChange={(val) => setData('plate_number', val)}
                                            placeholder="e.g. 3-A-12345"
                                            fieldClassName="h-11"
                                        />
                                    </div>
                                </div>
                            </div>

                            <Divider className="my-2" />

                            <div className="space-y-2">
                                <Textarea
                                    label="Onboarding Remarks & Statutory Notes"
                                    value={data.remarks}
                                    onChange={(val) => setData('remarks', val)}
                                    rows={2}
                                    placeholder="Enter any additional remarks, field placement notes, or onboarding commentary..."
                                />
                            </div>
                        </div>
                    )}

                    {/* ========================================================================= */}
                    {/* Step 5: Review & Confirm Dossier (Pre-Flight Snapshot) */}
                    {/* ========================================================================= */}
                    {step === 5 && (
                        <div className="p-6 md:p-8 space-y-6">

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                {/* Quadrant 1: Identity & Demographics */}
                                <div className="p-5 rounded-xl bg-muted/40 border border-border space-y-3.5">
                                    <div className="flex items-center justify-between pb-2.5 border-b border-border/60">
                                        <div className="flex items-center gap-2">
                                            <RiUserLine className="w-4 h-4 text-[#0066cc] dark:text-[#2997ff]" />
                                            <span className="text-sm font-bold uppercase tracking-wider text-foreground">
                                                Identity &amp; Residence
                                            </span>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="xs"
                                            leadingIcon={RiEdit2Line}
                                            onClick={() => setStep(1)}
                                        >
                                            Edit
                                        </Button>
                                    </div>
                                    <div className="space-y-2 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Full Name:</span>
                                            <span className="font-semibold text-foreground">{data.full_name || '—'}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Gender / Marital:</span>
                                            <span className="text-foreground">{data.gender} • {data.marital_status}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Education:</span>
                                            <span className="text-foreground">{data.education_status || '—'}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Phone:</span>
                                            <span className="text-foreground">{data.phone || '—'}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Address:</span>
                                            <span className="text-foreground text-right">
                                                {data.region}, {data.sub_city}
                                                {data.woreda ? `, ${data.woreda}` : ''}
                                                {data.house_no ? `, ${data.house_no}` : ''}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Emergency Contact:</span>
                                            <span className="text-foreground">
                                                {data.emergency_contact_name 
                                                    ? `${data.emergency_contact_name} (${data.emergency_contact_relationship || 'Contact'})` 
                                                    : '—'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Quadrant 2: Organizational Placement */}
                                <div className="p-5 rounded-xl bg-muted/40 border border-border space-y-3.5">
                                    <div className="flex items-center justify-between pb-2.5 border-b border-border/60">
                                        <div className="flex items-center gap-2">
                                            <RiBriefcaseLine className="w-4 h-4 text-[#0066cc] dark:text-[#2997ff]" />
                                            <span className="text-sm font-bold uppercase tracking-wider text-foreground">
                                                Role &amp; Deployment
                                            </span>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="xs"
                                            leadingIcon={RiEdit2Line}
                                            onClick={() => setStep(2)}
                                        >
                                            Edit
                                        </Button>
                                    </div>
                                    <div className="space-y-2 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">File Number:</span>
                                            <span className="font-semibold text-foreground">{data.file_no || '—'}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Department:</span>
                                            <span className="font-semibold text-foreground">{selectedDepartment?.name || '—'}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Position:</span>
                                            <span className="text-foreground">{data.position || '—'}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Workplace Station:</span>
                                            <Chip variant="caption" color="neutral" className="text-xs font-medium px-2.5 py-0.5">
                                                {data.work_place}
                                            </Chip>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Classification:</span>
                                            <span className="text-foreground">{data.employment_type}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Contract &amp; Status:</span>
                                            <span className="text-foreground">{data.contract_type} • {data.status}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Quadrant 3: Dual Calendar Milestones */}
                                <div className="p-5 rounded-xl bg-muted/40 border border-border space-y-3.5">
                                    <div className="flex items-center justify-between pb-2.5 border-b border-border/60">
                                        <div className="flex items-center gap-2">
                                            <RiCalendarLine className="w-4 h-4 text-[#0066cc] dark:text-[#2997ff]" />
                                            <span className="text-sm font-bold uppercase tracking-wider text-foreground">
                                                Statutory Milestones
                                            </span>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="xs"
                                            leadingIcon={RiEdit2Line}
                                            onClick={() => setStep(3)}
                                        >
                                            Edit
                                        </Button>
                                    </div>
                                    <div className="space-y-2 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Employment Date (G.C.):</span>
                                            <span className="font-semibold text-foreground">{data.employment_date || '—'}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Employment Date (E.C.):</span>
                                            <span className="font-semibold text-[#0066cc] dark:text-[#2997ff]">
                                                {data.employment_date_ec ? `${data.employment_date_ec} E.C.` : '—'}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Birth Date:</span>
                                            <span className="text-foreground">
                                                {data.birth_date ? `${data.birth_date} G.C.` : '—'}
                                                {data.birth_date_ec ? ` (${data.birth_date_ec} E.C.)` : ''}
                                            </span>
                                        </div>
                                        {computedRetirement && (
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">Retirement Horizon (60y):</span>
                                                <span className="text-foreground">{computedRetirement.yearGc} G.C.</span>
                                            </div>
                                        )}
                                        {data.contract_type === 'Contract' && data.contract_end_date && (
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">Contract Expiration:</span>
                                                <span className="text-foreground">{data.contract_end_date}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Quadrant 4: Compensation & Bank Details */}
                                <div className="p-5 rounded-xl bg-muted/40 border border-border space-y-3.5">
                                    <div className="flex items-center justify-between pb-2.5 border-b border-border/60">
                                        <div className="flex items-center gap-2">
                                            <RiBankCardLine className="w-4 h-4 text-[#0066cc] dark:text-[#2997ff]" />
                                            <span className="text-sm font-bold uppercase tracking-wider text-foreground">
                                                Gross Pay &amp; Banking
                                            </span>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="xs"
                                            leadingIcon={RiEdit2Line}
                                            onClick={() => setStep(4)}
                                        >
                                            Edit
                                        </Button>
                                    </div>
                                    <div className="space-y-2 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Basic Monthly Salary:</span>
                                            <span className="font-semibold text-foreground">{formatCurrency(payrollMetrics.basic)}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Total Allowances:</span>
                                            <span className="text-foreground">{formatCurrency(payrollMetrics.totalAllowances)}</span>
                                        </div>
                                        <div className="flex justify-between text-base font-bold pt-2 border-t border-border/60">
                                            <span>Gross Total Pay:</span>
                                            <span className="text-[#0066cc] dark:text-[#2997ff]">{formatCurrency(payrollMetrics.grossSalary)}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Statutory Pension (7% / 11%):</span>
                                            <span className="text-foreground">
                                                {formatCurrency(payrollMetrics.employeePension)} / {formatCurrency(payrollMetrics.companyPension)}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Bank &amp; Account:</span>
                                            <span className="text-foreground text-right truncate max-w-[200px]">
                                                {data.bank_name} {data.bank_account_no ? `(${data.bank_account_no})` : ''}
                                            </span>
                                        </div>
                                        {data.tin_no && (
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">TIN:</span>
                                                <span className="text-foreground">{data.tin_no}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Navigation Buttons Footer */}
                    <div className="p-4 sm:p-6 border-t border-border/80 bg-muted/20 rounded-b-2xl flex justify-between items-center">
                        {step > 1 ? (
                            <Button
                                type="button"
                                variant="secondary"
                                size="medium"
                                leadingIcon={RiArrowLeftLine}
                                onClick={prevStep}
                            >
                                Previous
                            </Button>
                        ) : (
                            <div />
                        )}

                        {step < 5 ? (
                            <Button
                                type="button"
                                variant="primary"
                                size="medium"
                                trailingIcon={RiArrowRightLine}
                                onClick={nextStep}
                            >
                                Continue
                            </Button>
                        ) : (
                            <Button
                                data-tour="create-form-submit"
                                type="submit"
                                variant="primary"
                                size="medium"
                                disabled={processing}
                                leadingIcon={RiCheckboxCircleLine}
                            >
                                {processing ? 'Enlisting Personnel...' : 'Complete Onboarding & Save Employee'}
                            </Button>
                        )}
                    </div>
                    </div>
                </form>
            </BoardCard>
        </AuthenticatedLayout>
    );
}
