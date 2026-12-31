import { useState, useRef, useEffect, useMemo } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import { parseDate } from '@internationalized/date';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePageTour } from '@/Components/TourProvider';
import EmployeeAvatar from '@/Components/EmployeeAvatar';
import {
    BoardCard,
    BoardCardContent,
    BoardCardDescription,
    BoardCardHeader,
    BoardCardTitle,
} from '@/Components/board/BoardCard';
import { Chip } from '@/Components/boardui/components/base/badges/chip';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Input } from '@/Components/boardui/components/base/input/input';
import { DatePicker } from '@/Components/boardui/components/base/date-picker/date-picker';
import { Label } from '@/Components/boardui/components/base/input/label';
import { NumberField } from '@/Components/boardui/components/base/number-field/number-field';
import { Textarea } from '@/Components/boardui/components/base/textarea/textarea';
import { Select, SelectItem } from '@/Components/boardui/components/base/select/select';
import {
    AlertDialog,
    Modal,
    ModalBody,
    ModalFooter,
    ModalHeader,
} from '@/Components/boardui/components/base/modal/modal';
import { gcToEc, ecToGc, formatEthiopianDisplay } from '@/lib/ethiopianDate';
import { formatEthPhoneInput, formatEthPhone } from '@/lib/utils';
import {
    RiUserLine,
    RiBriefcaseLine,
    RiCalendarLine,
    RiBankCardLine,
    RiSaveLine,
    RiArrowLeftLine,
    RiLineChartLine,
    RiAddLine,
    RiCloseLine,
    RiBuilding2Line,
    RiShieldCheckLine,
    RiCameraLine,
    RiDeleteBinLine,
    RiFileTextLine,
    RiGraduationCapLine,
    RiAwardLine,
    RiMapPinLine,
    RiErrorWarningLine,
    RiCheckboxCircleLine,
    RiRestartLine,
    RiSparkling2Line,
    RiCheckLine,
    RiUploadCloud2Line,
    RiPhoneLine,
    RiEyeLine,
} from '@remixicon/react';

interface SalaryRecord {
    id: number;
    basic_salary: number;
    responsibility_allowance?: number;
    project_allowance?: number;
    position_allowance?: number;
    hardship_allowance?: number;
    transport_allowance?: number;
    house_allowance?: number;
    mobile_allowance?: number;
    food_allowance?: number;
    perdiem?: number;
    monthly_perdiem?: number;
    total_salary: number;
    pension_employee: number;
    pension_company: number;
    effective_date: string;
    is_current: boolean;
}

interface Props {
    employee: {
        id: number;
        file_no: string;
        employee_id_no?: string;
        full_name: string;
        profile_photo_url?: string | null;
        gender: 'Male' | 'Female' | string;
        education_status?: string;
        institution?: string;
        graduation_year_ec?: string;
        professional_license?: string;
        cost_sharing_status?: string;
        marital_status?: string;
        phone?: string;
        email?: string;
        region?: string;
        city?: string;
        sub_city?: string;
        woreda?: string;
        house_no?: string;
        emergency_contact_name?: string;
        emergency_contact_relationship?: string;
        emergency_contact_phone?: string;
        department_id: number;
        department?: { id: number; name: string };
        position: string;
        work_place: string;
        employment_type: string;
        contract_type: string;
        status: string;
        grade?: string;
        step?: string;
        employment_date: string;
        employment_date_ec: string;
        birth_date?: string;
        birth_date_ec?: string;
        probation_end_date?: string;
        probation_status?: string;
        permanent_status_date?: string;
        contract_end_date?: string;
        retirement_date?: string;
        previous_experience?: string;
        company_experience?: string;
        total_experience?: string;
        performance_score_round_1?: number | string;
        performance_score_round_2?: number | string;
        disciplinary_action?: string;
        bank_name?: string;
        bank_account_no?: string;
        tin_no?: string;
        social_security_no?: string;
        poessa_no?: string;
        psssa_no?: string;
        plate_number?: string;
        remarks?: string;
        currentSalary?: SalaryRecord;
        salaries?: SalaryRecord[];
    };
    departments: { id: number; name: string }[];
    workplaces?: { id: number | null; name: string; type: string; code?: string | null }[];
}

const safeParseDate = (val?: string | null) => {
    if (!val) return null;
    try {
        return parseDate(val.slice(0, 10));
    } catch {
        return null;
    }
};

const ETHIOPIAN_BANKS = [
    'Commercial Bank of Ethiopia (CBE)',
    'Awash International Bank',
    'Dashen Bank',
    'Bank of Abyssinia',
    'Wegagen Bank',
    'United Bank (Hibret Bank)',
    'Nib International Bank',
    'Cooperative Bank of Oromia',
    'Oromia Bank',
    'Zemen Bank',
    'Berhan Bank',
    'Abay Bank',
    'Lion International Bank',
    'Enat Bank',
    'Global Bank Ethiopia',
    'Sinqee Bank',
    'Siinqee Bank',
    'Tsehay Bank',
    'Ahadu Bank',
    'Gadaa Bank',
    'Hijra Bank',
    'Zad Bank',
];

const SECTIONS = [
    { id: 'identity', label: '1. Identity & Personal', icon: RiUserLine, color: 'text-primary' },
    { id: 'employment', label: '2. Job Assignment', icon: RiBriefcaseLine, color: 'text-blue-600 dark:text-blue-400' },
    { id: 'dates', label: '3. Statutory Dates', icon: RiCalendarLine, color: 'text-teal-600 dark:text-teal-400' },
    { id: 'academic', label: '4. Education & Licenses', icon: RiGraduationCapLine, color: 'text-purple-600 dark:text-purple-400' },
    { id: 'experience', label: '5. Tenure & Performance', icon: RiAwardLine, color: 'text-sky-600 dark:text-sky-400' },
    { id: 'financial', label: '6. Banking & Identifiers', icon: RiBankCardLine, color: 'text-amber-600 dark:text-amber-400' },
    { id: 'compensation', label: '7. Wage & Remarks', icon: RiLineChartLine, color: 'text-emerald-600 dark:text-emerald-400' },
];

export default function Edit({ employee, departments, workplaces = [] }: Props) {
    const workplaceOptions = useMemo(() => {
        const mapped = workplaces.map((wp) => ({
            value: wp.name,
            label: wp.code && wp.code !== wp.name ? `${wp.name} (${wp.code})` : wp.name,
        }));

        if (employee.work_place && !mapped.some((wp) => wp.value === employee.work_place)) {
            mapped.push({
                value: employee.work_place,
                label: employee.work_place,
            });
        }

        if (mapped.length === 0) {
            return [
                { value: 'H.O', label: 'Head Office (H.O)' },
                { value: 'Project', label: 'Project Site' },
            ];
        }

        return mapped;
    }, [workplaces, employee.work_place]);

    const initialValues = useMemo(() => ({
        file_no: employee.file_no || '',
        employee_id_no: employee.employee_id_no || '',
        full_name: employee.full_name || '',
        gender: employee.gender || 'Male',
        marital_status: employee.marital_status || '',
        phone: employee.phone || '',
        email: employee.email || '',
        region: employee.region || '',
        city: employee.city || '',
        sub_city: employee.sub_city || '',
        woreda: employee.woreda || '',
        house_no: employee.house_no || '',
        emergency_contact_name: employee.emergency_contact_name || '',
        emergency_contact_relationship: employee.emergency_contact_relationship || '',
        emergency_contact_phone: employee.emergency_contact_phone || '',
        department_id: employee.department_id || (departments[0]?.id ?? 1),
        position: employee.position || '',
        work_place: employee.work_place || 'Project',
        employment_type: employee.employment_type || 'Non-Managerial',
        contract_type: employee.contract_type || 'Permanent',
        status: employee.status || 'Permanent',
        grade: employee.grade || '',
        step: employee.step || '',
        employment_date: employee.employment_date ? employee.employment_date.substring(0, 10) : '',
        employment_date_ec: employee.employment_date_ec || (employee.employment_date ? gcToEc(employee.employment_date.substring(0, 10)) || '' : ''),
        birth_date: employee.birth_date ? employee.birth_date.substring(0, 10) : '',
        birth_date_ec: employee.birth_date_ec || (employee.birth_date ? gcToEc(employee.birth_date.substring(0, 10)) || '' : ''),
        probation_end_date: employee.probation_end_date ? employee.probation_end_date.substring(0, 10) : '',
        probation_status: employee.probation_status || 'Pending',
        permanent_status_date: employee.permanent_status_date ? employee.permanent_status_date.substring(0, 10) : '',
        contract_end_date: employee.contract_end_date ? employee.contract_end_date.substring(0, 10) : '',
        retirement_date: employee.retirement_date ? employee.retirement_date.substring(0, 10) : '',
        education_status: employee.education_status || '',
        institution: employee.institution || '',
        graduation_year_ec: employee.graduation_year_ec || '',
        professional_license: employee.professional_license || '',
        cost_sharing_status: employee.cost_sharing_status || '',
        previous_experience: employee.previous_experience || '',
        company_experience: employee.company_experience || '',
        total_experience: employee.total_experience || '',
        performance_score_round_1: employee.performance_score_round_1 !== undefined && employee.performance_score_round_1 !== null ? String(employee.performance_score_round_1) : '',
        performance_score_round_2: employee.performance_score_round_2 !== undefined && employee.performance_score_round_2 !== null ? String(employee.performance_score_round_2) : '',
        disciplinary_action: employee.disciplinary_action || '',
        bank_name: employee.bank_name || '',
        bank_account_no: employee.bank_account_no || '',
        tin_no: employee.tin_no || '',
        social_security_no: employee.social_security_no || '',
        poessa_no: employee.poessa_no || '',
        psssa_no: employee.psssa_no || '',
        plate_number: employee.plate_number || '',
        remarks: employee.remarks || '',
    }), [employee, departments]);

    const { data, setData, put, processing, errors, reset, isDirty } = useForm(initialValues);

    const [allRegions, setAllRegions] = useState<Array<{ id: string | number; name: string }>>([]);
    const [allZones, setAllZones] = useState<Array<{ id: string | number; name: string; parent_id: string | number }>>([]);
    const [allWoredas, setAllWoredas] = useState<Array<{ id: string | number; name: string; parent_id: string | number }>>([]);
    const [filteredZones, setFilteredZones] = useState<Array<{ id: string | number; name: string; parent_id: string | number }>>([]);
    const [filteredWoredas, setFilteredWoredas] = useState<Array<{ id: string | number; name: string; parent_id: string | number }>>([]);
    const [addressLoading, setAddressLoading] = useState(false);

    useEffect(() => {
        setAddressLoading(true);
        fetch('https://openadmindata.org/api/v1/countries/et.json')
            .then((res) => res.json())
            .then((payload) => {
                const d = payload?.data || {};
                setAllRegions((d.region || []).map((r: any) => ({ id: r.id, name: r.name_en })));
                setAllZones((d.zone || []).map((z: any) => ({ id: z.id, name: z.name_en, parent_id: z.parent_id })));
                setAllWoredas((d.woreda || []).map((w: any) => ({ id: w.id, name: w.name_en, parent_id: w.parent_id })));
                setAddressLoading(false);
            })
            .catch(() => setAddressLoading(false));
    }, []);

    useEffect(() => {
        const region = allRegions.find((r) => r.name === data.region);
        if (region) {
            setFilteredZones(allZones.filter((z) => z.parent_id === region.id));
        } else {
            setFilteredZones([]);
        }
        setData('city', '');
        setData('sub_city', '');
    }, [data.region, allRegions, allZones]);

    useEffect(() => {
        const zone = allZones.find((z) => z.name === data.city);
        if (zone) {
            setFilteredWoredas(allWoredas.filter((w) => w.parent_id === zone.id));
        } else {
            setFilteredWoredas([]);
        }
        setData('sub_city', '');
    }, [data.city, allZones, allWoredas]);

    const [activeSection, setActiveSection] = useState('identity');
    const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);
    const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
    const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Unsaved changes browser prompt
    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (isDirty) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isDirty]);

    // Count how many fields differ from initial values
    const dirtyCount = useMemo(() => {
        let count = 0;
        for (const key of Object.keys(initialValues) as (keyof typeof initialValues)[]) {
            if (data[key] !== initialValues[key]) {
                count++;
            }
        }
        return count;
    }, [data, initialValues]);

    // Salary form state for increment modal
    const [salaryModalOpen, setSalaryModalOpen] = useState(false);
    const [deletePhotoOpen, setDeletePhotoOpen] = useState(false);
    const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

    usePageTour('employees.edit', {
        onStepChange: (stepId) => {
            if (stepId === 'edit-dates') setActiveSection('dates');
            else if (stepId === 'edit-compensation') setActiveSection('compensation');
            else if (stepId === 'edit-header' || stepId === 'edit-sections') setActiveSection('identity');
        },
    });
    const salaryForm = useForm({
        basic_salary: employee.currentSalary?.basic_salary || 0,
        responsibility_allowance: employee.currentSalary?.responsibility_allowance || 0,
        project_allowance: employee.currentSalary?.project_allowance || 0,
        position_allowance: employee.currentSalary?.position_allowance || 0,
        hardship_allowance: employee.currentSalary?.hardship_allowance || 0,
        transport_allowance: employee.currentSalary?.transport_allowance || 0,
        house_allowance: employee.currentSalary?.house_allowance || 0,
        mobile_allowance: employee.currentSalary?.mobile_allowance || 0,
        food_allowance: employee.currentSalary?.food_allowance || 0,
        perdiem: employee.currentSalary?.perdiem || 0,
        monthly_perdiem: employee.currentSalary?.monthly_perdiem || 0,
        effective_date: new Date().toISOString().split('T')[0],
        remarks: '',
    });

    const handlePhotoFile = (file: File) => {
        if (!file) return;
        setPreviewPhotoUrl(URL.createObjectURL(file));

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
        setDeletePhotoOpen(true);
    };

    const confirmDeletePhoto = () => {
        setPreviewPhotoUrl(null);
        router.delete(route('employees.photo.destroy', employee.id), {
            preserveScroll: true,
            onFinish: () => setDeletePhotoOpen(false),
        });
    };

    const handleProfileSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        put(route('employees.update', employee.id), {
            preserveScroll: true,
        });
    };

    const handleSalarySubmit = (e: React.FormEvent) => {
        e.preventDefault();
        salaryForm.post(route('employees.salaries.store', employee.id), {
            onSuccess: () => setSalaryModalOpen(false),
        });
    };

    const formatCurrency = (amount?: number) => {
        if (!amount || amount <= 0) return '0.00 ETB';
        return new Intl.NumberFormat('en-ET', {
            style: 'currency',
            currency: 'ETB',
            maximumFractionDigits: 2,
        }).format(amount);
    };

    const calculateModalGross = () => {
        const basic = Number(salaryForm.data.basic_salary) || 0;
        const resp = Number(salaryForm.data.responsibility_allowance) || 0;
        const proj = Number(salaryForm.data.project_allowance) || 0;
        const pos = Number(salaryForm.data.position_allowance) || 0;
        const hard = Number(salaryForm.data.hardship_allowance) || 0;
        const trans = Number(salaryForm.data.transport_allowance) || 0;
        const house = Number(salaryForm.data.house_allowance) || 0;
        const mob = Number(salaryForm.data.mobile_allowance) || 0;
        const food = Number(salaryForm.data.food_allowance) || 0;
        const perdiem = Number(salaryForm.data.perdiem) || 0;
        const monthlyPerdiem = Number(salaryForm.data.monthly_perdiem) || 0;
        return basic + resp + proj + pos + hard + trans + house + mob + food + perdiem + monthlyPerdiem;
    };

    return (
        <AuthenticatedLayout
            title={`Edit Profile: ${employee.full_name} (${employee.file_no})`}
        >
            <Head title={`Edit ${employee.full_name} - Elhadar Engineering HRMS`} />

            {/* Sticky Command Bar */}
            <div data-tour="edit-dirty-bar" className="sticky top-0 z-30 -mx-4 lg:-mx-8 px-4 lg:px-8 py-3 bg-card/95 backdrop-blur-md border-b border-border shadow-xs transition-all mb-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <Button
                            type="button"
                            variant="secondary"
                            size="small"
                            leadingIcon={RiArrowLeftLine}
                            onClick={() => router.visit(route('employees.show', employee.id))}
                        >
                            <span className="hidden sm:inline">Profile</span>
                        </Button>

                        <div className="flex items-center gap-2.5 truncate">
                            <EmployeeAvatar
                                name={employee.full_name}
                                src={previewPhotoUrl || employee.profile_photo_url}
                                size="sm"
                            />
                            <div className="truncate">
                                <div className="flex items-center gap-2">
                                    <h2 className="text-sm font-bold text-foreground truncate leading-tight">
                                        {employee.full_name}
                                    </h2>
                                    <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-xl bg-muted/40 text-primary border border-border">
                                        {employee.file_no}
                                    </span>
                                </div>
                                <p className="text-[11px] text-muted-foreground truncate">
                                    {employee.position} · {employee.department?.name || 'General Operations'}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 self-end md:self-auto">
                        {/* Dirty State Indicator */}
                        {isDirty ? (
                            <div className="flex items-center gap-1.5">
                                <Chip variant="subtle" color="yellow" className="text-xs font-semibold gap-1 py-1">
                                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                                    <span>{dirtyCount} unsaved change{dirtyCount > 1 ? 's' : ''}</span>
                                </Chip>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    leadingIcon={RiRestartLine}
                                    onClick={() => setResetConfirmOpen(true)}
                                    title="Discard unsaved changes"
                                >
                                    <span className="hidden sm:inline">Reset</span>
                                </Button>
                            </div>
                        ) : (
                            <Chip variant="caption" color="neutral" className="text-xs gap-1 py-1 hidden sm:inline-flex">
                                <RiCheckLine className="w-3 h-3 text-primary" />
                                <span>All changes saved</span>
                            </Chip>
                        )}

                        <Button
                            type="button"
                            variant="secondary"
                            size="small"
                            leadingIcon={RiEyeLine}
                            onClick={() => router.visit(route('employees.show', employee.id))}
                            className="hidden lg:inline-flex"
                        >
                            Preview Card
                        </Button>

                        <Button
                            type="button"
                            variant="primary"
                            size="small"
                            leadingIcon={RiSaveLine}
                            onClick={handleProfileSubmit}
                            disabled={processing}
                        >
                            {processing ? 'Saving...' : 'Save Profile'}
                        </Button>
                    </div>
                </div>
            </div>

            {/* Section Stepper / Progressive Disclosure Navigation */}
            <div data-tour="edit-section-nav" className="mb-6 overflow-x-auto pb-1 scrollbar-none">
                <div className="flex items-center gap-2 min-w-max p-1 bg-muted/40 border border-border/60 rounded-xl">
                    {SECTIONS.map((sec) => {
                        const Icon = sec.icon;
                        const isActive = activeSection === sec.id;
                        return (
                            <Button
                                key={sec.id}
                                type="button"
                                variant={isActive ? 'secondary' : 'ghost'}
                                size="xs"
                                leadingIcon={Icon}
                                onClick={() => {
                                    setActiveSection(sec.id);
                                    const el = document.getElementById(sec.id);
                                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                }}
                                className="whitespace-nowrap font-bold"
                            >
                                {sec.label}
                            </Button>
                        );
                    })}
                </div>
            </div>

            {/* Global Errors Banner */}
            {Object.keys(errors).length > 0 && (
                <div className="mb-6 p-4 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive text-xs">
                    <div className="flex items-center gap-2 font-bold mb-1">
                        <RiErrorWarningLine className="w-4 h-4 text-destructive" />
                        <span>Validation errors found in submitted form:</span>
                    </div>
                    <ul className="list-disc list-inside space-y-0.5 text-destructive/90 pl-2">
                        {Object.entries(errors).slice(0, 5).map(([field, msg]) => (
                            <li key={field}><strong className="capitalize">{field.replace(/_/g, ' ')}:</strong> {msg}</li>
                        ))}
                    </ul>
                </div>
            )}

            <form onSubmit={handleProfileSubmit} className="space-y-8">
                {/* 1. Identity & Personal Details */}
                <BoardCard id="identity" className="border-border bg-card shadow-xs shadow-sm overflow-hidden scroll-mt-24">
                    <BoardCardHeader className="border-b border-border/60 py-4 px-6 bg-muted/20 dark:bg-muted/10 flex flex-row items-center justify-between">
                        <div>
                            <BoardCardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                                <span className="w-7 h-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                                    <RiUserLine className="w-4 h-4" />
                                </span>
                                <span>1. Personal &amp; Identity Credentials</span>
                            </BoardCardTitle>
                            <BoardCardDescription className="text-xs text-muted-foreground mt-0.5">
                                Government legal identity, demographics, residential locations, and emergency contacts.
                            </BoardCardDescription>
                        </div>
                        <Chip variant="caption" color="blue" className="text-xs font-semibold">
                            Required &amp; Core
                        </Chip>
                    </BoardCardHeader>
                    <BoardCardContent className="p-6 lg:p-8">
                        {/* Interactive Photo Avatar Management with Drag & Drop */}
                        <div className="mb-8 p-5 rounded-2xl border border-border bg-muted/20 dark:bg-muted/10">
                            <div className="flex flex-col sm:flex-row items-center gap-6">
                                <div 
                                    className={`relative group shrink-0 rounded-full border-2 transition-all p-1 ${
                                        isDraggingPhoto ? 'border-[#0066cc] scale-105' : 'border-border'
                                    }`}
                                    onDragOver={(e) => { e.preventDefault(); setIsDraggingPhoto(true); }}
                                    onDragLeave={() => setIsDraggingPhoto(false)}
                                    onDrop={(e) => {
                                        e.preventDefault();
                                        setIsDraggingPhoto(false);
                                        const file = e.dataTransfer.files?.[0];
                                        if (file) handlePhotoFile(file);
                                    }}
                                >
                                    <EmployeeAvatar
                                        name={employee.full_name}
                                        src={previewPhotoUrl || employee.profile_photo_url}
                                        size="2xl"
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={isUploadingPhoto}
                                        title="Click or drag new image here"
                                        className="absolute inset-0 h-auto w-auto flex-col rounded-full bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity text-white hover:text-white hover:bg-black/60"
                                    >
                                        <RiCameraLine className="w-6 h-6 mb-1" />
                                        <span className="text-[10px] font-bold">{isUploadingPhoto ? 'Uploading...' : 'Change'}</span>
                                    </Button>
                                    {(previewPhotoUrl || employee.profile_photo_url) && (
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            size="xs"
                                            iconOnly
                                            leadingIcon={RiDeleteBinLine}
                                            aria-label="Remove profile image"
                                            onClick={handleDeletePhoto}
                                            className="absolute bottom-0 right-0 rounded-full text-destructive"
                                        />
                                    )}
                                </div>

                                <div className="space-y-1.5 text-center sm:text-left flex-1">
                                    <div className="flex items-center justify-center sm:justify-start gap-2">
                                        <h4 className="text-sm font-bold text-foreground">Official Profile Portrait</h4>
                                        <Chip variant="caption" color="blue" className="text-[10px]">
                                            96px Dossier Spec
                                        </Chip>
                                    </div>
                                    <p className="text-xs text-muted-foreground max-w-md">
                                        Drag and drop or browse to replace avatar photo. High resolution JPEG, PNG, or WEBP supported (Max 2MB).
                                    </p>
                                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-2">
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            size="small"
                                            leadingIcon={RiUploadCloud2Line}
                                            onClick={() => fileInputRef.current?.click()}
                                            disabled={isUploadingPhoto}
                                        >
                                            {isUploadingPhoto ? 'Saving Image...' : 'Browse New Portrait'}
                                        </Button>
                                        {(previewPhotoUrl || employee.profile_photo_url) && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="small"
                                                leadingIcon={RiDeleteBinLine}
                                                onClick={handleDeletePhoto}
                                                className="text-destructive"
                                            >
                                                Delete Photo
                                            </Button>
                                        )}
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            className="hidden"
                                            accept="image/png,image/jpeg,image/webp,image/jpg"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) handlePhotoFile(file);
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Fields Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                            <div>
                                <Input
                                    label="Company File No"
                                    isRequired
                                    value={data.file_no}
                                    onChange={(val) => setData('file_no', val)}
                                    placeholder="e.g. 001"
                                    fieldClassName="mt-1.5 h-11"
                                    inputClassName="text-xs font-mono font-bold"
                                    isInvalid={Boolean(errors.file_no)}
                                    hint={errors.file_no}
                                />
                            </div>

                            <div>
                                <Input
                                    label="National / FAN ID Code"
                                    value={data.employee_id_no}
                                    onChange={(val) => setData('employee_id_no', val)}
                                    placeholder="e.g. ETH-FAN-102938"
                                    fieldClassName="mt-1.5 h-11"
                                    inputClassName="text-xs font-mono"
                                    isInvalid={Boolean(errors.employee_id_no)}
                                    hint={errors.employee_id_no}
                                />
                            </div>

                            <div>
                                <Input
                                    label="Full Legal Name"
                                    isRequired
                                    value={data.full_name}
                                    onChange={(val) => setData('full_name', val)}
                                    placeholder="First Middle Last"
                                    fieldClassName="mt-1.5 h-11"
                                    isInvalid={Boolean(errors.full_name)}
                                    hint={errors.full_name}
                                />
                            </div>

                            <div>
                                <Select
                                    label="Gender"
                                    isRequired
                                    placeholder="Select gender"
                                    selectedKey={data.gender || null}
                                    onSelectionChange={(val) => val && setData('gender', String(val))}
                                    triggerClassName="mt-1.5 h-11"
                                >
                                    <SelectItem id="Male" textValue="Male">Male</SelectItem>
                                    <SelectItem id="Female" textValue="Female">Female</SelectItem>
                                </Select>
                            </div>

                            <div>
                                <Select
                                    label="Marital Status"
                                    placeholder="Select status"
                                    selectedKey={data.marital_status || '__none__'}
                                    onSelectionChange={(val) => setData('marital_status', !val || val === '__none__' ? '' : String(val))}
                                    triggerClassName="mt-1.5 h-11"
                                >
                                    <SelectItem id="__none__" textValue="Not Specified">Not Specified</SelectItem>
                                    <SelectItem id="Single" textValue="Single">Single</SelectItem>
                                    <SelectItem id="Married" textValue="Married">Married</SelectItem>
                                    <SelectItem id="Divorced" textValue="Divorced">Divorced</SelectItem>
                                    <SelectItem id="Widowed" textValue="Widowed">Widowed</SelectItem>
                                </Select>
                            </div>

                            <div>
                                <Label className="text-sm font-semibold text-foreground">Primary Phone (Ethiopia)</Label>
                                <div className="relative mt-1.5 flex items-center">
                                    <span className="pointer-events-none absolute left-3 z-10 text-xs font-bold text-primary select-none">
                                        +251
                                    </span>
                                    <Input
                                        aria-label="Primary Phone (Ethiopia)"
                                        value={data.phone}
                                        onChange={(val) => setData('phone', formatEthPhoneInput(val))}
                                        placeholder="0911 000 000"
                                        fieldClassName="h-11 w-full"
                                        inputClassName="pl-14 text-xs font-mono font-medium"
                                    />
                                </div>
                            </div>

                            <div>
                                <Input
                                    label="Official Email Address"
                                    type="email"
                                    value={data.email}
                                    onChange={(val) => setData('email', val)}
                                    placeholder="employee@elhadar.com"
                                    fieldClassName="mt-1.5 h-11"
                                    isInvalid={Boolean(errors.email)}
                                    hint={errors.email}
                                />
                            </div>

                            <div>
                                <Select
                                    label="Region / State"
                                    placeholder="Select region"
                                    selectedKey={allRegions.find((r) => r.name === data.region)?.id?.toString() ?? null}
                                    onSelectionChange={(val) => {
                                        const r = allRegions.find((region) => region.id?.toString() === String(val));
                                        if (r) setData('region', r.name);
                                    }}
                                    isDisabled={addressLoading}
                                    triggerClassName="mt-1.5 h-11"
                                >
                                    {allRegions.map((r) => (
                                        <SelectItem key={r.id} id={r.id.toString()} textValue={r.name}>{r.name}</SelectItem>
                                    ))}
                                </Select>
                            </div>

                            <div>
                                <Select
                                    label="City"
                                    placeholder="Select city"
                                    selectedKey={allZones.find((z) => z.name === data.city)?.id?.toString() ?? null}
                                    onSelectionChange={(val) => {
                                        const z = allZones.find((zone) => zone.id?.toString() === String(val));
                                        if (z) setData('city', z.name);
                                    }}
                                    isDisabled={!filteredZones.length || addressLoading}
                                    triggerClassName="mt-1.5 h-11"
                                >
                                    {filteredZones.map((z) => (
                                        <SelectItem key={z.id} id={z.id.toString()} textValue={z.name}>{z.name}</SelectItem>
                                    ))}
                                </Select>
                            </div>

                            <div>
                                <Select
                                    label="Sub-City / Zone"
                                    placeholder="Select sub-city"
                                    selectedKey={allWoredas.find((w) => w.name === data.sub_city)?.id?.toString() ?? null}
                                    onSelectionChange={(val) => {
                                        const w = allWoredas.find((woreda) => woreda.id?.toString() === String(val));
                                        if (w) setData('sub_city', w.name);
                                    }}
                                    isDisabled={!filteredWoredas.length || addressLoading}
                                    triggerClassName="mt-1.5 h-11"
                                >
                                    {filteredWoredas.map((w) => (
                                        <SelectItem key={w.id} id={w.id.toString()} textValue={w.name}>{w.name}</SelectItem>
                                    ))}
                                </Select>
                            </div>

                            <div>
                                <Input
                                    label="Woreda / Kebele"
                                    value={data.woreda}
                                    onChange={(val) => setData('woreda', val)}
                                    placeholder="e.g. Woreda 03"
                                    fieldClassName="mt-1.5 h-11"
                                />
                            </div>

                            <div>
                                <Input
                                    label="House Number"
                                    value={data.house_no}
                                    onChange={(val) => setData('house_no', val)}
                                    placeholder="e.g. House 142 / New"
                                    fieldClassName="mt-1.5 h-11"
                                />
                            </div>

                            <div>
                                <Input
                                    label="Emergency Contact Person"
                                    value={data.emergency_contact_name}
                                    onChange={(val) => setData('emergency_contact_name', val)}
                                    placeholder="Next of kin full name"
                                    fieldClassName="mt-1.5 h-11"
                                />
                            </div>

                            <div>
                                <Input
                                    label="Emergency Relationship"
                                    value={data.emergency_contact_relationship}
                                    onChange={(val) => setData('emergency_contact_relationship', val)}
                                    placeholder="e.g. Spouse, Brother, Parent"
                                    fieldClassName="mt-1.5 h-11"
                                />
                            </div>

                            <div>
                                <Label className="text-sm font-semibold text-foreground">Emergency Contact Phone</Label>
                                <div className="relative mt-1.5 flex items-center">
                                    <span className="pointer-events-none absolute left-3 z-10 text-xs font-bold text-primary select-none">
                                        +251
                                    </span>
                                    <Input
                                        aria-label="Emergency Contact Phone"
                                        value={data.emergency_contact_phone}
                                        onChange={(val) => setData('emergency_contact_phone', formatEthPhoneInput(val))}
                                        placeholder="0911 000 000"
                                        fieldClassName="h-11 w-full"
                                        inputClassName="pl-14 text-xs font-mono"
                                    />
                                </div>
                            </div>
                        </div>
                    </BoardCardContent>
                </BoardCard>

                {/* 2. Department & Employment Assignment */}
                <BoardCard id="employment" className="border-border bg-card shadow-xs shadow-sm overflow-hidden scroll-mt-24">
                    <BoardCardHeader className="border-b border-border/60 py-4 px-6 bg-muted/20 dark:bg-muted/10 flex flex-row items-center justify-between">
                        <div>
                            <BoardCardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                                <span className="w-7 h-7 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                                    <RiBriefcaseLine className="w-4 h-4" />
                                </span>
                                <span>2. Department &amp; Employment Assignment</span>
                            </BoardCardTitle>
                            <BoardCardDescription className="text-xs text-muted-foreground mt-0.5">
                                Operating unit placement, job title, site deployment, and compensation grade/step.
                            </BoardCardDescription>
                        </div>
                        <Chip variant="caption" color="blue" className="text-xs font-semibold">
                            Organization
                        </Chip>
                    </BoardCardHeader>
                    <BoardCardContent className="p-6 lg:p-8">
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                            <div>
                                <Select
                                    label="Assigned Department"
                                    isRequired
                                    placeholder="Select department"
                                    selectedKey={String(data.department_id)}
                                    onSelectionChange={(val) => val && setData('department_id', Number(val))}
                                    triggerClassName="mt-1.5 h-11"
                                >
                                    {departments.map((d) => (
                                        <SelectItem key={d.id} id={String(d.id)} textValue={d.name}>{d.name}</SelectItem>
                                    ))}
                                </Select>
                                {errors.department_id && <p className="text-[11px] text-destructive mt-1">{errors.department_id}</p>}
                            </div>

                            <div>
                                <Input
                                    label="Job Position / Title"
                                    isRequired
                                    value={data.position}
                                    onChange={(val) => setData('position', val)}
                                    placeholder="e.g. Project Manager, Resident Engineer"
                                    fieldClassName="mt-1.5 h-11"
                                    isInvalid={Boolean(errors.position)}
                                    hint={errors.position}
                                />
                            </div>

                            <div>
                                <Select
                                    label="Work Place / Site Station"
                                    isRequired
                                    placeholder="Select workplace or project site"
                                    selectedKey={data.work_place || null}
                                    onSelectionChange={(v) => v && setData('work_place', String(v))}
                                    triggerClassName="mt-1.5 h-11"
                                >
                                    {workplaceOptions.map((wp) => (
                                        <SelectItem key={wp.value} id={wp.value} textValue={wp.label}>
                                            {wp.label}
                                        </SelectItem>
                                    ))}
                                </Select>
                                {errors.work_place && <p className="text-[11px] text-destructive mt-1">{errors.work_place}</p>}
                            </div>

                            <div>
                                <Select
                                    label="Employment Classification"
                                    isRequired
                                    placeholder="Select classification"
                                    selectedKey={data.employment_type || null}
                                    onSelectionChange={(val) => val && setData('employment_type', String(val))}
                                    triggerClassName="mt-1.5 h-11"
                                >
                                    <SelectItem id="Non-Managerial" textValue="Non-Managerial (60 Working Days Probation)">Non-Managerial (60 Working Days Probation)</SelectItem>
                                    <SelectItem id="Managerial" textValue="Managerial / Executive (90 Days Statutory)">Managerial / Executive (90 Days Statutory)</SelectItem>
                                </Select>
                            </div>

                            <div>
                                <Select
                                    label="Contract Category"
                                    isRequired
                                    placeholder="Select contract type"
                                    selectedKey={data.contract_type || null}
                                    onSelectionChange={(val) => val && setData('contract_type', String(val))}
                                    triggerClassName="mt-1.5 h-11"
                                >
                                    <SelectItem id="Permanent" textValue="Permanent">Permanent</SelectItem>
                                    <SelectItem id="Contract" textValue="Fixed-Term Project Contract">Fixed-Term Project Contract</SelectItem>
                                    <SelectItem id="Daily" textValue="Daily Staff">Daily Staff</SelectItem>
                                </Select>
                            </div>

                            <div>
                                <Select
                                    label="Current Status"
                                    isRequired
                                    placeholder="Select status"
                                    selectedKey={data.status || null}
                                    onSelectionChange={(val) => val && setData('status', String(val))}
                                    triggerClassName="mt-1.5 h-11"
                                >
                                    <SelectItem id="Permanent" textValue="Permanent">Permanent</SelectItem>
                                    <SelectItem id="Probation" textValue="Probation">Probation</SelectItem>
                                    <SelectItem id="Contract" textValue="Contract">Contract</SelectItem>
                                    <SelectItem id="Separated" textValue="Separated">Separated</SelectItem>
                                </Select>
                            </div>

                            <div>
                                <Input
                                    label="Salary Grade Band"
                                    value={data.grade}
                                    onChange={(val) => setData('grade', val)}
                                    placeholder="e.g. VIII, XII"
                                    fieldClassName="mt-1.5 h-11"
                                />
                            </div>

                            <div>
                                <Input
                                    label="Step Level"
                                    value={data.step}
                                    onChange={(val) => setData('step', val)}
                                    placeholder="e.g. 1, 2, 3"
                                    fieldClassName="mt-1.5 h-11"
                                />
                            </div>
                        </div>
                    </BoardCardContent>
                </BoardCard>

                {/* 3. Dates & Statutory Milestones */}
                <BoardCard id="dates" data-tour="edit-dual-dates" className="border-border bg-card shadow-xs shadow-sm overflow-hidden scroll-mt-24">
                    <BoardCardHeader className="border-b border-border/60 py-4 px-6 bg-muted/20 dark:bg-muted/10 flex flex-row items-center justify-between">
                        <div>
                            <BoardCardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                                <span className="w-7 h-7 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold">
                                    <RiCalendarLine className="w-4 h-4" />
                                </span>
                                <span>3. Statutory Dates &amp; Milestone Calendars</span>
                            </BoardCardTitle>
                            <BoardCardDescription className="text-xs text-muted-foreground mt-0.5">
                                Dual Gregorian (G.C.) and Ethiopian (E.C.) date synchronizer with automatic astronomical conversion.
                            </BoardCardDescription>
                        </div>
                        <Chip variant="caption" color="cyan" className="text-xs font-semibold">
                            Auto-Sync Enabled
                        </Chip>
                    </BoardCardHeader>
                    <BoardCardContent className="p-6 lg:p-8 space-y-6">
                        {/* Employment Date Row */}
                        <div className="p-5 rounded-2xl border border-border bg-muted/20 dark:bg-muted/10 space-y-4">
                            <div>
                                <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                                    Employment / Onboarding Date
                                </span>
                                <p className="text-[11px] text-primary font-medium mt-0.5">
                                    {formatEthiopianDisplay(data.employment_date_ec || (data.employment_date ? gcToEc(data.employment_date) : ''))
                                        ? `Ethiopian Date: ${formatEthiopianDisplay(data.employment_date_ec || (data.employment_date ? gcToEc(data.employment_date) : ''))} (${data.employment_date_ec || (data.employment_date ? gcToEc(data.employment_date) : '')})`
                                        : 'Select Gregorian date to auto-populate Ethiopian calendar'}
                                </p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <Label isRequired className="text-xs font-semibold text-foreground/90 mb-1 block">Gregorian Date (G.C.)</Label>
                                    <DatePicker
                                        aria-label="Gregorian Employment Date"
                                        value={safeParseDate(data.employment_date)}
                                        onChange={(d) => {
                                            const val = d ? d.toString() : '';
                                            const autoEc = val ? (gcToEc(val) || '') : '';
                                            setData((prev) => ({
                                                ...prev,
                                                employment_date: val,
                                                employment_date_ec: autoEc || (val ? prev.employment_date_ec : ''),
                                            }));
                                        }}
                                    />
                                    {errors.employment_date && <p className="text-[11px] text-destructive mt-1">{errors.employment_date}</p>}
                                </div>
                                <div>
                                    <Input
                                        label="Ethiopian Date (E.C.)"
                                        isRequired
                                        value={data.employment_date_ec}
                                        onChange={(val) => {
                                            const autoGc = ecToGc(val);
                                            setData((prev) => ({
                                                ...prev,
                                                employment_date_ec: val,
                                                employment_date: autoGc || prev.employment_date,
                                            }));
                                        }}
                                        placeholder="YYYY-MM-DD (e.g. 2017-01-20)"
                                        fieldClassName="h-11"
                                        inputClassName="text-xs font-mono font-medium"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Birth Date Row */}
                        <div className="p-5 rounded-2xl border border-border bg-muted/20 dark:bg-muted/10 space-y-4">
                            <div>
                                <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                                    Date of Birth
                                </span>
                                <p className="text-[11px] text-primary font-medium mt-0.5">
                                    {formatEthiopianDisplay(data.birth_date_ec || (data.birth_date ? gcToEc(data.birth_date) : ''))
                                        ? `Ethiopian Date: ${formatEthiopianDisplay(data.birth_date_ec || (data.birth_date ? gcToEc(data.birth_date) : ''))} (${data.birth_date_ec || (data.birth_date ? gcToEc(data.birth_date) : '')})`
                                        : 'Select Gregorian birth date to auto-populate Ethiopian calendar'}
                                </p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <Label className="text-xs font-semibold text-foreground/90 mb-1 block">Gregorian Birth Date (G.C.)</Label>
                                    <DatePicker
                                        aria-label="Gregorian Birth Date"
                                        value={safeParseDate(data.birth_date)}
                                        onChange={(d) => {
                                            const val = d ? d.toString() : '';
                                            const autoEc = val ? (gcToEc(val) || '') : '';
                                            setData((prev) => ({
                                                ...prev,
                                                birth_date: val,
                                                birth_date_ec: autoEc || (val ? prev.birth_date_ec : ''),
                                            }));
                                        }}
                                    />
                                </div>
                                <div>
                                    <Input
                                        label="Ethiopian Birth Date (E.C.)"
                                        value={data.birth_date_ec}
                                        onChange={(val) => {
                                            const autoGc = ecToGc(val);
                                            setData((prev) => ({
                                                ...prev,
                                                birth_date_ec: val,
                                                birth_date: autoGc || prev.birth_date,
                                            }));
                                        }}
                                        placeholder="YYYY-MM-DD"
                                        fieldClassName="h-11"
                                        inputClassName="text-xs font-mono font-medium"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Additional Milestone Dates Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 pt-2">
                            <div>
                                <Label className="text-sm font-semibold text-foreground mb-1.5 block">Contract End Date (If Contract)</Label>
                                <DatePicker
                                    aria-label="Contract End Date"
                                    value={safeParseDate(data.contract_end_date)}
                                    onChange={(d) => setData('contract_end_date', d ? d.toString() : '')}
                                />
                            </div>

                            <div>
                                <Label className="text-sm font-semibold text-foreground mb-1.5 block">Probation Target End Date</Label>
                                <DatePicker
                                    aria-label="Probation Target End Date"
                                    value={safeParseDate(data.probation_end_date)}
                                    onChange={(d) => setData('probation_end_date', d ? d.toString() : '')}
                                />
                            </div>

                            <div>
                                <Select
                                    label="Probation Milestone Status"
                                    placeholder="Select probation status"
                                    selectedKey={data.probation_status || 'Pending'}
                                    onSelectionChange={(val) => val && setData('probation_status', String(val))}
                                    triggerClassName="mt-1.5 h-11"
                                >
                                    <SelectItem id="Pending" textValue="Pending Review">Pending Review</SelectItem>
                                    <SelectItem id="Passed" textValue="Passed / Confirmed">Passed / Confirmed</SelectItem>
                                    <SelectItem id="Extended" textValue="Extended (30 Days)">Extended (30 Days)</SelectItem>
                                    <SelectItem id="Failed" textValue="Failed / Terminated">Failed / Terminated</SelectItem>
                                </Select>
                            </div>

                            <div>
                                <Label className="text-sm font-semibold text-foreground mb-1.5 block">Permanent Status Date</Label>
                                <DatePicker
                                    aria-label="Permanent Status Date"
                                    value={safeParseDate(data.permanent_status_date)}
                                    onChange={(d) => setData('permanent_status_date', d ? d.toString() : '')}
                                />
                            </div>

                            <div>
                                <Label className="text-sm font-semibold text-foreground mb-1.5 block">Statutory Retirement Date</Label>
                                <DatePicker
                                    aria-label="Statutory Retirement Date"
                                    value={safeParseDate(data.retirement_date)}
                                    onChange={(d) => setData('retirement_date', d ? d.toString() : '')}
                                />
                            </div>
                        </div>
                    </BoardCardContent>
                </BoardCard>

                {/* 4. Academic Background & Professional Accreditation */}
                <BoardCard id="academic" className="border-border bg-card shadow-xs shadow-sm overflow-hidden scroll-mt-24">
                    <BoardCardHeader className="border-b border-border/60 py-4 px-6 bg-muted/20 dark:bg-muted/10 flex flex-row items-center justify-between">
                        <div>
                            <BoardCardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                                <span className="w-7 h-7 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
                                    <RiGraduationCapLine className="w-4 h-4" />
                                </span>
                                <span>4. Academic Credentials &amp; Accreditation (Section 4)</span>
                            </BoardCardTitle>
                            <BoardCardDescription className="text-xs text-muted-foreground mt-0.5">
                                University degrees, certifying institution, graduation calendar year, and professional practice licenses.
                            </BoardCardDescription>
                        </div>
                        <Chip variant="caption" color="purple" className="text-xs font-semibold">
                            Accreditation
                        </Chip>
                    </BoardCardHeader>
                    <BoardCardContent className="p-6 lg:p-8">
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                            <div>
                                <Input
                                    label="Highest Education Status"
                                    value={data.education_status}
                                    onChange={(val) => setData('education_status', val)}
                                    placeholder="e.g. BSc in Civil Engineering, MSc, Diploma"
                                    fieldClassName="mt-1.5 h-11"
                                />
                            </div>

                            <div>
                                <Input
                                    label="Institution Graduated From"
                                    value={data.institution}
                                    onChange={(val) => setData('institution', val)}
                                    placeholder="e.g. Addis Ababa University (AAU)"
                                    fieldClassName="mt-1.5 h-11"
                                />
                            </div>

                            <div>
                                <Input
                                    label="Graduation Year (E.C.)"
                                    value={data.graduation_year_ec}
                                    onChange={(val) => setData('graduation_year_ec', val)}
                                    placeholder="e.g. 2012 E.C."
                                    fieldClassName="mt-1.5 h-11"
                                    inputClassName="text-xs font-mono"
                                />
                            </div>

                            <div>
                                <Input
                                    label="Professional License Code"
                                    value={data.professional_license}
                                    onChange={(val) => setData('professional_license', val)}
                                    placeholder="e.g. Practicing Civil Engineer (PE-1049)"
                                    fieldClassName="mt-1.5 h-11"
                                />
                            </div>

                            <div>
                                <Select
                                    label="Cost Sharing Certificate Status"
                                    placeholder="Select status"
                                    selectedKey={data.cost_sharing_status || '__none__'}
                                    onSelectionChange={(val) => setData('cost_sharing_status', !val || val === '__none__' ? '' : String(val))}
                                    triggerClassName="mt-1.5 h-11"
                                >
                                    <SelectItem id="__none__" textValue="Not Specified">Not Specified</SelectItem>
                                    <SelectItem id="Cleared" textValue="Cleared (Letter on File)">Cleared (Letter on File)</SelectItem>
                                    <SelectItem id="In Progress" textValue="In Progress (Paying)">In Progress (Paying)</SelectItem>
                                    <SelectItem id="Exempt" textValue="Exempt / Not Applicable">Exempt / Not Applicable</SelectItem>
                                </Select>
                            </div>
                        </div>
                    </BoardCardContent>
                </BoardCard>

                {/* 5. Experience & Performance Records */}
                <BoardCard id="experience" className="border-border bg-card shadow-xs shadow-sm overflow-hidden scroll-mt-24">
                    <BoardCardHeader className="border-b border-border/60 py-4 px-6 bg-muted/20 dark:bg-muted/10 flex flex-row items-center justify-between">
                        <div>
                            <BoardCardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                                <span className="w-7 h-7 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold">
                                    <RiAwardLine className="w-4 h-4" />
                                </span>
                                <span>5. Experience &amp; Performance Records (Section 5)</span>
                            </BoardCardTitle>
                            <BoardCardDescription className="text-xs text-muted-foreground mt-0.5">
                                External industry experience, longevity calculation overrides, evaluation appraisal scores, and disciplinary records.
                            </BoardCardDescription>
                        </div>
                        <Chip variant="caption" color="cyan" className="text-xs font-semibold">
                            Service Records
                        </Chip>
                    </BoardCardHeader>
                    <BoardCardContent className="p-6 lg:p-8">
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                            <div>
                                <Input
                                    label="Previous Outside Experience"
                                    value={data.previous_experience}
                                    onChange={(val) => setData('previous_experience', val)}
                                    placeholder="e.g. 4 Years at MIDROC Construction"
                                    fieldClassName="mt-1.5 h-11"
                                />
                            </div>

                            <div>
                                <Input
                                    label="Company Service Tenure String"
                                    value={data.company_experience}
                                    onChange={(val) => setData('company_experience', val)}
                                    placeholder="Leave empty for auto-calculated tenure"
                                    fieldClassName="mt-1.5 h-11"
                                />
                            </div>

                            <div>
                                <Input
                                    label="Total Career Longevity String"
                                    value={data.total_experience}
                                    onChange={(val) => setData('total_experience', val)}
                                    placeholder="e.g. 6 Years, 4 Months"
                                    fieldClassName="mt-1.5 h-11"
                                />
                            </div>

                            <div>
                                <NumberField
                                    label="Appraisal Round 1 Score (%)"
                                    step={0.1}
                                    minValue={0}
                                    maxValue={100}
                                    formatOptions={{ maximumFractionDigits: 2 }}
                                    value={data.performance_score_round_1 === '' ? NaN : Number(data.performance_score_round_1)}
                                    onChange={(val) => setData('performance_score_round_1', Number.isNaN(val) ? '' : String(val))}
                                    placeholder="e.g. 88.5"
                                    fieldClassName="mt-1.5 h-11"
                                />
                            </div>

                            <div>
                                <NumberField
                                    label="Appraisal Round 2 Score (%)"
                                    step={0.1}
                                    minValue={0}
                                    maxValue={100}
                                    formatOptions={{ maximumFractionDigits: 2 }}
                                    value={data.performance_score_round_2 === '' ? NaN : Number(data.performance_score_round_2)}
                                    onChange={(val) => setData('performance_score_round_2', Number.isNaN(val) ? '' : String(val))}
                                    placeholder="e.g. 91.0"
                                    fieldClassName="mt-1.5 h-11"
                                />
                            </div>

                            <div>
                                <Input
                                    label="Disciplinary Standing / Record"
                                    value={data.disciplinary_action}
                                    onChange={(val) => setData('disciplinary_action', val)}
                                    placeholder="Clean Record (None) or Warning Details"
                                    fieldClassName="mt-1.5 h-11"
                                />
                            </div>
                        </div>
                    </BoardCardContent>
                </BoardCard>

                {/* 6. Banking & Tax Identification */}
                <BoardCard id="financial" className="border-border bg-card shadow-xs shadow-sm overflow-hidden scroll-mt-24">
                    <BoardCardHeader className="border-b border-border/60 py-4 px-6 bg-muted/20 dark:bg-muted/10 flex flex-row items-center justify-between">
                        <div>
                            <BoardCardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                                <span className="w-7 h-7 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                                    <RiBankCardLine className="w-4 h-4" />
                                </span>
                                <span>6. Banking, Tax &amp; Statutory Identifiers (Section 6)</span>
                            </BoardCardTitle>
                            <BoardCardDescription className="text-xs text-muted-foreground mt-0.5">
                                Ethiopian commercial bank institutions, bank accounts, TIN, POESSA/PSSSA pension records, and vehicle plates.
                            </BoardCardDescription>
                        </div>
                        <Chip variant="caption" color="yellow" className="text-xs font-semibold">
                            Statutory &amp; Tax
                        </Chip>
                    </BoardCardHeader>
                    <BoardCardContent className="p-6 lg:p-8">
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                            <div>
                                <Select
                                    label="Bank Institution"
                                    placeholder="Commercial Bank of Ethiopia (CBE)"
                                    selectedKey={data.bank_name || null}
                                    onSelectionChange={(val) => setData('bank_name', val ? String(val) : '')}
                                    triggerClassName="mt-1.5 h-11"
                                >
                                    {[
                                        ...ETHIOPIAN_BANKS,
                                        ...(data.bank_name && !ETHIOPIAN_BANKS.includes(data.bank_name) ? [data.bank_name] : []),
                                    ].map((b) => (
                                        <SelectItem key={b} id={b} textValue={b}>{b}</SelectItem>
                                    ))}
                                </Select>
                            </div>

                            <div>
                                <Input
                                    label="Bank Account Number"
                                    value={data.bank_account_no}
                                    onChange={(val) => setData('bank_account_no', val)}
                                    placeholder="1000..."
                                    fieldClassName="mt-1.5 h-11"
                                    inputClassName="text-xs font-mono"
                                />
                            </div>

                            <div>
                                <Input
                                    label="Tax Identification Number (TIN)"
                                    value={data.tin_no}
                                    onChange={(val) => setData('tin_no', val)}
                                    placeholder="0012345678"
                                    fieldClassName="mt-1.5 h-11"
                                    inputClassName="text-xs font-mono"
                                />
                            </div>

                            <div>
                                <Input
                                    label="POESSA Private Pension Code"
                                    value={data.poessa_no}
                                    onChange={(val) => setData('poessa_no', val)}
                                    placeholder="e.g. POESSA-10293"
                                    fieldClassName="mt-1.5 h-11"
                                    inputClassName="text-xs font-mono"
                                />
                            </div>

                            <div>
                                <Input
                                    label="PSSSA Public Pension Code"
                                    value={data.psssa_no}
                                    onChange={(val) => setData('psssa_no', val)}
                                    placeholder="e.g. PSSSA-4928"
                                    fieldClassName="mt-1.5 h-11"
                                    inputClassName="text-xs font-mono"
                                />
                            </div>

                            <div>
                                <Input
                                    label="Assigned Vehicle Plate Number"
                                    value={data.plate_number}
                                    onChange={(val) => setData('plate_number', val)}
                                    placeholder="e.g. 3-A-12345"
                                    fieldClassName="mt-1.5 h-11"
                                    inputClassName="text-xs font-mono"
                                />
                            </div>

                            <div>
                                <Input
                                    label="Social Security Scheme Code"
                                    value={data.social_security_no}
                                    onChange={(val) => setData('social_security_no', val)}
                                    placeholder="SS-..."
                                    fieldClassName="mt-1.5 h-11"
                                    inputClassName="text-xs font-mono"
                                />
                            </div>
                        </div>
                    </BoardCardContent>
                </BoardCard>

                {/* 7. Remarks & Official Observations */}
                <BoardCard id="compensation" className="border-border bg-card shadow-xs shadow-sm overflow-hidden scroll-mt-24">
                    <BoardCardHeader className="border-b border-border/60 py-4 px-6 bg-muted/20 dark:bg-muted/10">
                        <BoardCardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                            <span className="w-7 h-7 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                                <RiFileTextLine className="w-4 h-4" />
                            </span>
                            <span>7. Remarks &amp; Personnel Notes (Section 8)</span>
                        </BoardCardTitle>
                        <BoardCardDescription className="text-xs text-muted-foreground mt-0.5">
                            Official administrative notes, special contractual stipulations, or HR audit notations.
                        </BoardCardDescription>
                    </BoardCardHeader>
                    <BoardCardContent className="p-6 lg:p-8">
                        <div>
                            <Textarea
                                label="Official Remarks / Observations"
                                value={data.remarks}
                                onChange={(val) => setData('remarks', val)}
                                rows={4}
                                placeholder="Enter any HR observations, remarks, or special personnel conditions..."
                            />
                        </div>
                    </BoardCardContent>
                </BoardCard>

                {/* Bottom Action Footer */}
                <div className="flex items-center justify-between p-4 bg-card border border-border rounded-xl shadow-xs">
                    <div className="text-xs text-muted-foreground">
                        {isDirty ? (
                            <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                                Unsaved changes pending commit to database.
                            </span>
                        ) : (
                            <span className="text-primary font-semibold flex items-center gap-1.5">
                                <RiCheckboxCircleLine className="w-3.5 h-3.5" />
                                Profile is up-to-date.
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-3">
                        <Button
                            type="button"
                            variant="secondary"
                            size="medium"
                            onClick={() => router.visit(route('employees.show', employee.id))}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            size="medium"
                            leadingIcon={RiSaveLine}
                            disabled={processing}
                        >
                            {processing ? 'Saving Changes...' : 'Save & Update Employee Profile'}
                        </Button>
                    </div>
                </div>
            </form>

            {/* Compensation & Salary Increment Adjuster Section */}
            <div data-tour="edit-compensation-ledger" className="mt-12 pt-8 border-t border-border">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                    <div>
                        <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                            <RiLineChartLine className="w-5 h-5 text-primary" />
                            Compensation Package &amp; Salary Increment Ledger
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            Active monthly wage, itemized field allowances, statutory pension computations, and increment archives.
                        </p>
                    </div>

                    <Button
                        type="button"
                        variant="primary"
                        size="medium"
                        leadingIcon={RiAddLine}
                        onClick={() => setSalaryModalOpen(true)}
                    >
                        Record Salary Increment
                    </Button>
                </div>

                {/* Current Active Salary Spec Card */}
                {employee.currentSalary && (
                    <BoardCard className="border-border bg-card mb-6 shadow-sm">
                        <BoardCardContent className="p-6">
                            <div className="flex items-center justify-between mb-4">
                                <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                                    Current Active Milestone (Effective {new Date(employee.currentSalary.effective_date).toLocaleDateString()})
                                </span>
                                <Chip variant="bold" color="blue" className="text-xs font-bold">
                                    Current Package
                                </Chip>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="p-4 bg-muted/20 dark:bg-muted/10 rounded-xl border border-border">
                                    <p className="text-[10px] uppercase font-bold text-muted-foreground">Basic Salary</p>
                                    <p className="text-lg font-bold text-foreground mt-0.5">{formatCurrency(employee.currentSalary.basic_salary)}</p>
                                </div>
                                <div className="p-4 bg-muted/20 dark:bg-muted/10 rounded-xl border border-border">
                                    <p className="text-[10px] uppercase font-bold text-muted-foreground">Total Gross Wage</p>
                                    <p className="text-lg font-bold text-primary mt-0.5">{formatCurrency(employee.currentSalary.total_salary)}</p>
                                </div>
                                <div className="p-4 bg-muted/20 dark:bg-muted/10 rounded-xl border border-border">
                                    <p className="text-[10px] uppercase font-bold text-muted-foreground">Pension 7% (Employee)</p>
                                    <p className="text-lg font-bold text-foreground mt-0.5">{formatCurrency(employee.currentSalary.pension_employee)}</p>
                                </div>
                                <div className="p-4 bg-muted/20 dark:bg-muted/10 rounded-xl border border-border">
                                    <p className="text-[10px] uppercase font-bold text-muted-foreground">Pension 11% (Company)</p>
                                    <p className="text-lg font-bold text-foreground mt-0.5">{formatCurrency(employee.currentSalary.pension_company)}</p>
                                </div>
                            </div>
                        </BoardCardContent>
                    </BoardCard>
                )}

                {/* Historical Salary Milestones */}
                {employee.salaries && employee.salaries.length > 1 && (
                    <BoardCard className="border-border bg-card shadow-xs shadow-sm">
                        <BoardCardHeader className="border-b border-border/60 py-3.5 px-6">
                            <BoardCardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                Historical Salary Increments &amp; Archives
                            </BoardCardTitle>
                        </BoardCardHeader>
                        <BoardCardContent className="p-0">
                            <div className="divide-y divide-border">
                                {employee.salaries.map((sal) => (
                                    <div key={sal.id} className="p-4 flex items-center justify-between text-xs">
                                        <div>
                                            <span className="font-bold text-foreground">
                                                Effective: {new Date(sal.effective_date).toLocaleDateString()}
                                            </span>
                                            <span className="ml-3 text-muted-foreground">
                                                Basic: {formatCurrency(sal.basic_salary)}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="font-bold text-foreground">
                                                Gross: {formatCurrency(sal.total_salary)}
                                            </span>
                                            {sal.is_current ? (
                                                <Chip variant="caption" color="blue" className="text-[10px]">Current</Chip>
                                            ) : (
                                                <Chip variant="caption" color="neutral" className="text-[10px]">Archived</Chip>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </BoardCardContent>
                    </BoardCard>
                )}
            </div>

            {/* Record Salary Increment Modal */}
            <Modal
                isOpen={salaryModalOpen}
                onOpenChange={setSalaryModalOpen}
                size="lg"
                aria-label={`Record Salary Increment for ${employee.full_name}`}
            >
                <ModalHeader
                    title={`Record Salary Increment for ${employee.full_name}`}
                    description="Update basic compensation and statutory operational allowances. This creates a timestamped wage record."
                    icon={RiLineChartLine}
                />
                <ModalBody>
                    <form id="salary-increment-form" onSubmit={handleSalarySubmit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                            <div>
                                <Label isRequired className="font-bold text-foreground mb-1 block">Effective Date</Label>
                                <DatePicker
                                    aria-label="Effective Date"
                                    value={safeParseDate(salaryForm.data.effective_date)}
                                    onChange={(d) => salaryForm.setData('effective_date', d ? d.toString() : '')}
                                />
                            </div>

                            <div>
                                <NumberField
                                    label="New Basic Wage (ETB)"
                                    isRequired
                                    minValue={0}
                                    step={0.01}
                                    formatOptions={{ maximumFractionDigits: 2 }}
                                    value={salaryForm.data.basic_salary}
                                    onChange={(val) => salaryForm.setData('basic_salary', Number.isNaN(val) ? 0 : val)}
                                    fieldClassName="mt-1 h-9"
                                />
                            </div>

                            <div>
                                <NumberField
                                    label="Responsibility Allowance"
                                    minValue={0}
                                    step={0.01}
                                    formatOptions={{ maximumFractionDigits: 2 }}
                                    value={salaryForm.data.responsibility_allowance}
                                    onChange={(val) => salaryForm.setData('responsibility_allowance', Number.isNaN(val) ? 0 : val)}
                                    fieldClassName="mt-1 h-9"
                                />
                            </div>

                            <div>
                                <NumberField
                                    label="Project Site Allowance"
                                    minValue={0}
                                    step={0.01}
                                    formatOptions={{ maximumFractionDigits: 2 }}
                                    value={salaryForm.data.project_allowance}
                                    onChange={(val) => salaryForm.setData('project_allowance', Number.isNaN(val) ? 0 : val)}
                                    fieldClassName="mt-1 h-9"
                                />
                            </div>

                            <div>
                                <NumberField
                                    label="Hardship Allowance"
                                    minValue={0}
                                    step={0.01}
                                    formatOptions={{ maximumFractionDigits: 2 }}
                                    value={salaryForm.data.hardship_allowance}
                                    onChange={(val) => salaryForm.setData('hardship_allowance', Number.isNaN(val) ? 0 : val)}
                                    fieldClassName="mt-1 h-9"
                                />
                            </div>

                            <div>
                                <NumberField
                                    label="Transport Allowance"
                                    minValue={0}
                                    step={0.01}
                                    formatOptions={{ maximumFractionDigits: 2 }}
                                    value={salaryForm.data.transport_allowance}
                                    onChange={(val) => salaryForm.setData('transport_allowance', Number.isNaN(val) ? 0 : val)}
                                    fieldClassName="mt-1 h-9"
                                />
                            </div>

                            <div>
                                <NumberField
                                    label="Housing Allowance"
                                    minValue={0}
                                    step={0.01}
                                    formatOptions={{ maximumFractionDigits: 2 }}
                                    value={salaryForm.data.house_allowance}
                                    onChange={(val) => salaryForm.setData('house_allowance', Number.isNaN(val) ? 0 : val)}
                                    fieldClassName="mt-1 h-9"
                                />
                            </div>

                            <div>
                                <NumberField
                                    label="Mobile / Phone Allowance"
                                    minValue={0}
                                    step={0.01}
                                    formatOptions={{ maximumFractionDigits: 2 }}
                                    value={salaryForm.data.mobile_allowance}
                                    onChange={(val) => salaryForm.setData('mobile_allowance', Number.isNaN(val) ? 0 : val)}
                                    fieldClassName="mt-1 h-9"
                                />
                            </div>

                            <div>
                                <NumberField
                                    label="Per Diem Allowance"
                                    minValue={0}
                                    step={0.01}
                                    formatOptions={{ maximumFractionDigits: 2 }}
                                    value={salaryForm.data.perdiem}
                                    onChange={(val) => salaryForm.setData('perdiem', Number.isNaN(val) ? 0 : val)}
                                    fieldClassName="mt-1 h-9"
                                />
                            </div>

                            <div>
                                <NumberField
                                    label="Monthly Per Diem Allowance"
                                    minValue={0}
                                    step={0.01}
                                    formatOptions={{ maximumFractionDigits: 2 }}
                                    value={salaryForm.data.monthly_perdiem}
                                    onChange={(val) => salaryForm.setData('monthly_perdiem', Number.isNaN(val) ? 0 : val)}
                                    fieldClassName="mt-1 h-9"
                                />
                            </div>
                        </div>

                        {/* Calculated Summary Preview in Modal */}
                        <div className="mt-4 p-3 bg-muted/20 dark:bg-muted/10 border border-border rounded-xl flex items-center justify-between text-xs">
                            <div>
                                <p className="font-bold text-foreground">Calculated Gross Salary</p>
                                <p className="text-[11px] text-foreground/80">Basic + Itemized Allowances</p>
                            </div>
                            <p className="text-base font-bold text-primary">
                                {formatCurrency(calculateModalGross())}
                            </p>
                        </div>
                    </form>
                </ModalBody>
                <ModalFooter>
                    <Button
                        type="button"
                        variant="secondary"
                        size="small"
                        onClick={() => setSalaryModalOpen(false)}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        form="salary-increment-form"
                        variant="primary"
                        size="small"
                        disabled={salaryForm.processing}
                    >
                        {salaryForm.processing ? 'Saving...' : 'Apply Salary Increment'}
                    </Button>
                </ModalFooter>
            </Modal>

            {/* Discard Unsaved Changes Confirmation Dialog */}
            <AlertDialog
                isOpen={resetConfirmOpen}
                onOpenChange={setResetConfirmOpen}
                title="Discard Unsaved Modifications?"
                description={`You have ${dirtyCount} modified parameter${dirtyCount > 1 ? 's' : ''} that will be reverted back to their saved state. This action cannot be undone.`}
                confirmLabel="Discard Changes"
                cancelLabel="Keep Editing"
                onConfirm={() => {
                    reset();
                    setResetConfirmOpen(false);
                }}
            />

            {/* Remove Profile Photo Confirmation Dialog */}
            <AlertDialog
                isOpen={deletePhotoOpen}
                onOpenChange={setDeletePhotoOpen}
                title="Remove Profile Photo?"
                description={`Are you sure you want to delete the profile photo for ${employee.full_name}?`}
                variant="danger"
                confirmLabel="Delete Photo"
                cancelLabel="Cancel"
                onConfirm={confirmDeletePhoto}
            />
        </AuthenticatedLayout>
    );
}


