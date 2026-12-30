import { useState, useEffect } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { parseDate } from '@internationalized/date';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InteractiveTour, { TourStep } from '@/Components/InteractiveTour';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import {
    BoardCard,
    BoardCardContent,
    BoardCardDescription,
    BoardCardHeader,
    BoardCardTitle,
} from '@/Components/board/BoardCard';
import { Input } from '@/Components/boardui/components/base/input/input';
import { Label } from '@/Components/boardui/components/base/input/label';
import { Switch } from '@/Components/boardui/components/base/switch/switch';
import { Textarea } from '@/Components/boardui/components/base/textarea/textarea';
import { Checkbox } from '@/Components/boardui/components/base/checkbox/checkbox';
import { Select, SelectItem } from '@/Components/boardui/components/base/select/select';
import { SegmentedControl, SegmentedControlItem } from '@/Components/boardui/components/base/segmented-control/segmented-control';
import { DatePicker } from '@/Components/boardui/components/base/date-picker/date-picker';
import { toast } from '@/Components/board/toast';
import {
    RiArrowLeftLine,
    RiCalendarScheduleLine,
    RiCompass3Line,
    RiFileTextLine,
    RiMegaphoneLine,
    RiPushpinLine,
    RiSendPlaneLine,
    RiShieldLine,
    RiUpload2Line,
    RiCloseLine,
    RiAlertLine,
    RiNotification3Line,
    RiGroupLine,
    RiBuilding2Line,
    RiMapPinLine,
    RiSmartphoneLine,
    RiEmotionHappyLine,
    RiCalendarLine,
} from '@remixicon/react';

interface Props {
    departments: { id: number; name: string }[];
    work_places: string[];
    roles: string[];
    contract_types: string[];
    employees: { id: number; name: string; role: string }[];
}

interface FormData {
    title: string;
    title_am: string;
    content: string;
    content_am: string;
    priority: 'standard' | 'important' | 'critical';
    category: 'general' | 'policy' | 'safety' | 'payroll' | 'holiday' | 'event';
    target_type: 'all' | 'departments' | 'work_places' | 'roles' | 'contract_types' | 'custom';
    target_department_ids: number[];
    target_work_places: string[];
    target_roles: string[];
    target_contract_types: string[];
    target_user_ids: number[];
    attachment: File | null;
    requires_acknowledgment: boolean;
    allow_reactions: boolean;
    send_sms: boolean;
    status: 'published' | 'draft' | 'scheduled';
    is_pinned: boolean;
    is_active: boolean;
    published_at: string;
    expires_at: string;
}

const today = (): string => new Date().toISOString().split('T')[0];

const safeParseDate = (val?: string | null) => {
    if (!val) return null;
    try {
        return parseDate(val.slice(0, 10));
    } catch {
        return null;
    }
};

const announcementCreateTourSteps: TourStep[] = [
    {
        target: '[data-tour="create-back-btn"]',
        title: 'Navigation & Breadcrumbs',
        content: 'Return safely to the Company Notice Board anytime without publishing an incomplete circular.',
        badge: 'Navigation',
        placement: 'bottom',
        tip: 'Unsaved form changes will be discarded if you navigate away.',
    },
    {
        target: '[data-tour="create-tour-btn"]',
        title: 'Publishing Walkthrough',
        content: 'Revisit this guided tour to understand audience targeting, bilingual support, and statutory compliance switches.',
        badge: 'Tour Guide',
        placement: 'bottom',
        tip: 'Click this button whenever you need a quick refresher on broadcast policies.',
    },
    {
        target: '[data-tour="create-lang-tabs"]',
        title: 'Bilingual Localization Toggle',
        content: 'Author circulars in English and Amharic (አማርኛ) to guarantee comprehensive communication across site and office staff.',
        badge: 'Bilingual Engine',
        placement: 'bottom',
        tip: 'Switch tabs to supply Amharic titles and directives for bilingual staff members.',
    },
    {
        target: '[data-tour="create-title-input"]',
        title: 'Official Circular Title',
        content: 'Provide a crisp, authoritative headline summarizing the directive, safety requirement, or policy notice.',
        badge: 'Directive Title',
        placement: 'bottom',
        tip: 'Keep titles concise (under 80 characters) for optimal visibility on employee notification cards.',
    },
    {
        target: '[data-tour="create-content-input"]',
        title: 'Executive Body Content',
        content: 'Draft the full memorandum with key operative clauses, effective dates, procedures, and accountable departments.',
        badge: 'Body & Clauses',
        placement: 'bottom',
        tip: 'Break content into clear numbered points or paragraphs for effortless reading in the reader modal.',
    },
    {
        target: '[data-tour="create-attachment-upload"]',
        title: 'Official Signed Attachment',
        content: 'Drag and drop or upload signed PDF circulars, official seal memos, or engineering policy handbooks up to 10 MB.',
        badge: 'Document Vault',
        placement: 'top',
        tip: 'Supported formats include PDF, DOCX, JPG, and PNG.',
    },
    {
        target: '[data-tour="create-audience-selector"]',
        title: 'Target Audience Segmentation',
        content: 'Broadcast to All Staff or segment by Department, Project Site, Employee Level, Contract Type, or Specific Individuals.',
        badge: 'Audience Targeting',
        placement: 'top',
        tip: 'Selecting a segment reveals targeted checkboxes for granular distribution control.',
    },
    {
        target: '[data-tour="create-priority-selector"]',
        title: 'Urgency & Severity Tier',
        content: 'Select Standard, Important, or Critical. Critical bulletins display red warning borders and immediate alert styling.',
        badge: 'Severity Triage',
        placement: 'left',
        tip: 'Use Critical strictly for urgent health & safety directives or mandatory operational changes.',
    },
    {
        target: '[data-tour="create-category-select"]',
        title: 'Regulatory Category',
        content: 'Categorize under General News, Policy, Safety & HSE, Payroll, Public Holiday, or Corporate Event for structured archiving.',
        badge: 'Taxonomy',
        placement: 'left',
        tip: 'Category filters on the notice board help employees find archived directives easily.',
    },
    {
        target: '[data-tour="create-esign-switch"]',
        title: 'Mandatory E-Sign Compliance',
        content: 'Require targeted employees to digitally acknowledge receipt and acceptance, establishing an audited compliance trail.',
        badge: 'Statutory E-Sign',
        placement: 'left',
        tip: 'The Delivery Audit drawer records each employee’s confirmation timestamp for HR audits.',
    },
    {
        target: '[data-tour="create-governance-options"]',
        title: 'Engagement & Hero Pinning',
        content: 'Toggle emoji reactions, hero-pin the circular to the top of employee dashboards, or dispatch simulated SMS alerts.',
        badge: 'Governance & Reach',
        placement: 'left',
        tip: 'Hero pinning ensures the announcement remains permanently visible until manually unpinned.',
    },
    {
        target: '[data-tour="create-submit-btn"]',
        title: 'Broadcast & Publish',
        content: 'Review your settings and dispatch the announcement. Targeted personnel will receive immediate portal notifications.',
        badge: 'Final Broadcast',
        placement: 'top',
        tip: 'Once published, you can monitor live delivery and read rates from the Delivery Audit drawer.',
    },
];

export default function AnnouncementsCreate({
    departments,
    work_places,
    roles,
    contract_types,
    employees,
}: Props) {
    const [langTab, setLangTab] = useState<'en' | 'am'>('en');
    const [publishImmediately, setPublishImmediately] = useState(true);
    const [hasExpiry, setHasExpiry] = useState(false);
    const [isTourOpen, setIsTourOpen] = useState(false);

    useEffect(() => {
        const handleOpenTour = () => setIsTourOpen(true);
        window.addEventListener('open-announcement-create-tour', handleOpenTour);

        if (typeof window !== 'undefined' && window.location.search.includes('tour=true')) {
            setIsTourOpen(true);
        }

        return () => {
            window.removeEventListener('open-announcement-create-tour', handleOpenTour);
        };
    }, []);

    const { data, setData, post, processing, errors } = useForm<FormData>({
        title: '',
        title_am: '',
        content: '',
        content_am: '',
        priority: 'standard',
        category: 'general',
        target_type: 'all',
        target_department_ids: [],
        target_work_places: [],
        target_roles: [],
        target_contract_types: [],
        target_user_ids: [],
        attachment: null,
        requires_acknowledgment: false,
        allow_reactions: true,
        send_sms: false,
        status: 'published',
        is_pinned: false,
        is_active: true,
        published_at: today(),
        expires_at: '',
    });

    const handleTargetTypeChange = (type: FormData['target_type']) => {
        setData('target_type', type);
    };

    const toggleDepartment = (id: number) => {
        setData(
            'target_department_ids',
            data.target_department_ids.includes(id)
                ? data.target_department_ids.filter((x) => x !== id)
                : [...data.target_department_ids, id]
        );
    };

    const toggleWorkPlace = (wp: string) => {
        setData(
            'target_work_places',
            data.target_work_places.includes(wp)
                ? data.target_work_places.filter((x) => x !== wp)
                : [...data.target_work_places, wp]
        );
    };

    const toggleRole = (r: string) => {
        setData(
            'target_roles',
            data.target_roles.includes(r)
                ? data.target_roles.filter((x) => x !== r)
                : [...data.target_roles, r]
        );
    };

    const toggleContractType = (ct: string) => {
        setData(
            'target_contract_types',
            data.target_contract_types.includes(ct)
                ? data.target_contract_types.filter((x) => x !== ct)
                : [...data.target_contract_types, ct]
        );
    };

    const toggleUser = (userId: number) => {
        setData(
            'target_user_ids',
            data.target_user_ids.includes(userId)
                ? data.target_user_ids.filter((x) => x !== userId)
                : [...data.target_user_ids, userId]
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        post(route('announcements.store'), {
            forceFormData: true,
            preserveScroll: true,
            onError: () => {
                toast.error('Please check the required fields before submitting.');
            },
        });
    };

    return (
        <AuthenticatedLayout
            title="Create Official Announcement"
            subtitle="Publish circulars, directives, and notifications with audience targeting."
        >
            <Head title="Publish Announcement - Elhadar Engineering HRMS" />

            <div className="mb-6 flex items-center justify-between">
                <Button
                    type="button"
                    variant="ghost"
                    size="small"
                    leadingIcon={RiArrowLeftLine}
                    onClick={() => router.visit(route('announcements.index'))}
                    data-tour="create-back-btn"
                    className="-ml-2 text-muted-foreground hover:text-foreground"
                >
                    Back to Notice Board
                </Button>

                <Button
                    type="button"
                    variant="secondary"
                    size="small"
                    leadingIcon={RiCompass3Line}
                    onClick={() => setIsTourOpen(true)}
                    data-tour="create-tour-btn"
                >
                    Tour Form
                </Button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* LEFT COLUMN: Main Content & Language Tabs (8 cols) */}
                    <div className="lg:col-span-8 space-y-6">
                        <BoardCard className="rounded-2xl border border-border/80 shadow-xs bg-card overflow-hidden">
                            <BoardCardHeader className="p-6 pb-4 border-b border-border/60 bg-muted/20 flex flex-row items-center justify-between gap-3">
                                <div>
                                    <BoardCardTitle className="text-base sm:text-lg font-bold text-foreground tracking-tight">
                                        Circular Content &amp; Language
                                    </BoardCardTitle>
                                    <BoardCardDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                                        Provide the announcement details in English and optional Amharic.
                                    </BoardCardDescription>
                                </div>

                                {/* Bilingual Tabs */}
                                <div data-tour="create-lang-tabs">
                                    <SegmentedControl
                                        aria-label="Language"
                                        selectedKeys={new Set([langTab])}
                                        onSelectionChange={(keys) => {
                                            const next = Array.from(keys)[0];
                                            if (next === 'en' || next === 'am') setLangTab(next);
                                        }}
                                    >
                                        <SegmentedControlItem id="en">English</SegmentedControlItem>
                                        <SegmentedControlItem id="am">አማርኛ (Amharic)</SegmentedControlItem>
                                    </SegmentedControl>
                                </div>
                            </BoardCardHeader>

                            <BoardCardContent className="p-6 space-y-5">
                                {langTab === 'en' ? (
                                    <>
                                        <div data-tour="create-title-input" className="space-y-2">
                                            <Label htmlFor="title" isRequired className="text-xs font-semibold text-foreground">
                                                Announcement Title (English)
                                            </Label>
                                            <Input
                                                id="title"
                                                value={data.title}
                                                onChange={(val) => setData('title', val)}
                                                placeholder="e.g. Mandatory PPE Protocol Update for Project Sites"
                                                isRequired
                                                isInvalid={Boolean(errors.title)}
                                                hint={errors.title}
                                            />
                                        </div>

                                        <div data-tour="create-content-input" className="space-y-2">
                                            <Label htmlFor="content" isRequired className="text-xs font-semibold text-foreground">
                                                Body Content (English)
                                            </Label>
                                            <Textarea
                                                id="content"
                                                rows={7}
                                                value={data.content}
                                                onChange={(val) => setData('content', val)}
                                                placeholder="Write the full announcement text, key directives, guidelines, and contact persons..."
                                                isRequired
                                                isInvalid={Boolean(errors.content)}
                                                hint={errors.content}
                                            />
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div data-tour="create-title-input" className="space-y-2">
                                            <Label htmlFor="title_am" className="text-xs font-semibold text-foreground">
                                                የማስታወቂያው ርዕስ (አማርኛ)
                                            </Label>
                                            <Input
                                                id="title_am"
                                                value={data.title_am}
                                                onChange={(val) => setData('title_am', val)}
                                                placeholder="ምሳሌ፡ በግንባታ ቦታዎች ላይ የደህንነት አልባሳት አጠቃቀም መመሪያ"
                                            />
                                        </div>

                                        <div data-tour="create-content-input" className="space-y-2">
                                            <Label htmlFor="content_am" className="text-xs font-semibold text-foreground">
                                                ዝርዝር መግለጫ (አማርኛ)
                                            </Label>
                                            <Textarea
                                                id="content_am"
                                                rows={7}
                                                value={data.content_am}
                                                onChange={(val) => setData('content_am', val)}
                                                placeholder="የማስታወቂያውን ሙሉ ዝርዝር እና መመሪያዎች እዚህ ይጻፉ..."
                                            />
                                        </div>
                                    </>
                                )}

                                {/* Official Document Attachment Upload */}
                                <div data-tour="create-attachment-upload" className="pt-2 border-t border-border/60">
                                    <Label className="text-xs font-semibold text-foreground block mb-2">
                                        Official Signed Circular Attachment (PDF, Image, Word)
                                    </Label>
                                    {data.attachment ? (
                                        <div className="p-3 rounded-xl border border-primary/20 bg-primary/5 flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <RiFileTextLine className="w-4 h-4 text-primary shrink-0" />
                                                <span className="text-xs font-medium text-foreground truncate">
                                                    {data.attachment.name}
                                                </span>
                                                <span className="text-[10px] text-muted-foreground">
                                                    ({Math.round(data.attachment.size / 1024)} KB)
                                                </span>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="xs"
                                                iconOnly
                                                leadingIcon={RiCloseLine}
                                                aria-label="Remove attachment"
                                                onClick={() => setData('attachment', null)}
                                            />
                                        </div>
                                    ) : (
                                        <label className="border-2 border-dashed border-border/80 hover:border-primary/50 rounded-xl p-5 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors bg-muted/10 hover:bg-muted/20">
                                            <RiUpload2Line className="w-6 h-6 text-muted-foreground" />
                                            <span className="text-xs font-medium text-foreground">
                                                Click or drag official PDF circular here
                                            </span>
                                            <span className="text-[10px] text-muted-foreground">
                                                PDF, JPG, PNG, DOCX up to 10 MB
                                            </span>
                                            <input
                                                type="file"
                                                accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                                                className="hidden"
                                                onChange={(e) => {
                                                    if (e.target.files && e.target.files[0]) {
                                                        setData('attachment', e.target.files[0]);
                                                    }
                                                }}
                                            />
                                        </label>
                                    )}
                                </div>
                            </BoardCardContent>
                        </BoardCard>

                        {/* Audience Targeting Selector */}
                        <BoardCard data-tour="create-audience-selector" className="rounded-2xl border border-border/80 shadow-xs bg-card">
                            <BoardCardHeader className="p-6 pb-3">
                                <BoardCardTitle className="text-base sm:text-lg font-bold text-foreground tracking-tight flex items-center gap-2">
                                    <RiGroupLine className="w-4 h-4 text-primary" />
                                    <span>Target Audience Segmentation</span>
                                </BoardCardTitle>
                                <BoardCardDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                                    Specify who should receive and see this circular.
                                </BoardCardDescription>
                            </BoardCardHeader>
                            <BoardCardContent className="p-6 pt-2 space-y-4">
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                    {[
                                        { id: 'all', label: 'All Staff', icon: RiGroupLine },
                                        { id: 'departments', label: 'By Department', icon: RiBuilding2Line },
                                        { id: 'work_places', label: 'By Project Site', icon: RiMapPinLine },
                                        { id: 'roles', label: 'By Level', icon: RiShieldLine },
                                        { id: 'contract_types', label: 'By Contract', icon: RiFileTextLine },
                                        { id: 'custom', label: 'Specific Staff', icon: RiGroupLine },
                                    ].map((t) => {
                                        const isSelected = data.target_type === t.id;
                                        return (
                                            <Button
                                                type="button"
                                                key={t.id}
                                                variant={isSelected ? 'primary' : 'secondary'}
                                                size="small"
                                                leadingIcon={t.icon}
                                                onClick={() => handleTargetTypeChange(t.id as FormData['target_type'])}
                                                className="justify-start h-auto py-2.5 px-3 text-xs"
                                            >
                                                {t.label}
                                            </Button>
                                        );
                                    })}
                                </div>

                                {/* Conditional Sub-Selectors */}
                                {data.target_type === 'departments' && (
                                    <div className="pt-3 border-t border-border/60">
                                        <Label className="text-xs font-semibold text-foreground block mb-2">
                                            Select Targeted Departments:
                                        </Label>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                                            {departments.map((d) => (
                                                <div
                                                    key={d.id}
                                                    className="flex items-center gap-2 text-xs p-2 rounded-lg border border-border/60 bg-muted/20 hover:bg-muted/40"
                                                >
                                                    <Checkbox
                                                        isSelected={data.target_department_ids.includes(d.id)}
                                                        onChange={() => toggleDepartment(d.id)}
                                                    >
                                                        <span className="truncate text-xs">{d.name}</span>
                                                    </Checkbox>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {data.target_type === 'work_places' && (
                                    <div className="pt-3 border-t border-border/60">
                                        <Label className="text-xs font-semibold text-foreground block mb-2">
                                            Select Targeted Workplaces / Sites:
                                        </Label>
                                        <div className="flex flex-wrap gap-2">
                                            {work_places.map((wp) => (
                                                <Button
                                                    type="button"
                                                    key={wp}
                                                    size="xs"
                                                    variant={data.target_work_places.includes(wp) ? 'primary' : 'secondary'}
                                                    onClick={() => toggleWorkPlace(wp)}
                                                >
                                                    {wp}
                                                </Button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {data.target_type === 'roles' && (
                                    <div className="pt-3 border-t border-border/60">
                                        <Label className="text-xs font-semibold text-foreground block mb-2">
                                            Select Targeted Staff Level:
                                        </Label>
                                        <div className="flex flex-wrap gap-2">
                                            {roles.map((r) => (
                                                <Button
                                                    type="button"
                                                    key={r}
                                                    size="xs"
                                                    variant={data.target_roles.includes(r) ? 'primary' : 'secondary'}
                                                    onClick={() => toggleRole(r)}
                                                >
                                                    {r}
                                                </Button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {data.target_type === 'contract_types' && (
                                    <div className="pt-3 border-t border-border/60">
                                        <Label className="text-xs font-semibold text-foreground block mb-2">
                                            Select Contract Types:
                                        </Label>
                                        <div className="flex flex-wrap gap-2">
                                            {contract_types.map((ct) => (
                                                <Button
                                                    type="button"
                                                    key={ct}
                                                    size="xs"
                                                    variant={data.target_contract_types.includes(ct) ? 'primary' : 'secondary'}
                                                    onClick={() => toggleContractType(ct)}
                                                >
                                                    {ct}
                                                </Button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {data.target_type === 'custom' && (
                                    <div className="pt-3 border-t border-border/60">
                                        <Label className="text-xs font-semibold text-foreground block mb-2">
                                            Select Individual Employees ({data.target_user_ids.length} selected):
                                        </Label>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                                            {employees.map((emp) => (
                                                <div
                                                    key={emp.id}
                                                    className="flex items-center gap-2 text-xs p-2 rounded-lg border border-border/60 bg-muted/20 hover:bg-muted/40"
                                                >
                                                    <Checkbox
                                                        isSelected={data.target_user_ids.includes(emp.id)}
                                                        onChange={() => toggleUser(emp.id)}
                                                    >
                                                        <span className="truncate text-xs">{emp.name} ({emp.role})</span>
                                                    </Checkbox>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </BoardCardContent>
                        </BoardCard>
                    </div>

                    {/* RIGHT COLUMN: Priority, Compliance, Lifecycle Settings (4 cols) */}
                    <div className="lg:col-span-4 space-y-6">
                        {/* Priority & Category */}
                        <BoardCard className="rounded-2xl border border-border/80 shadow-xs bg-card">
                            <BoardCardHeader className="p-5 pb-3">
                                <BoardCardTitle className="text-sm sm:text-base font-bold text-foreground tracking-tight">
                                    Priority &amp; Category
                                </BoardCardTitle>
                            </BoardCardHeader>
                            <BoardCardContent className="p-5 pt-0 space-y-4">
                                <div data-tour="create-priority-selector">
                                    <Label className="text-xs font-semibold text-foreground block mb-1.5">
                                        Urgency Level
                                    </Label>
                                    <SegmentedControl
                                        aria-label="Urgency Level"
                                        className="grid w-full grid-cols-3"
                                        selectedKeys={new Set([data.priority])}
                                        onSelectionChange={(keys) => {
                                            const next = Array.from(keys)[0];
                                            if (next) setData('priority', String(next) as FormData['priority']);
                                        }}
                                    >
                                        <SegmentedControlItem id="standard">General</SegmentedControlItem>
                                        <SegmentedControlItem id="important">Important</SegmentedControlItem>
                                        <SegmentedControlItem id="critical">Critical</SegmentedControlItem>
                                    </SegmentedControl>
                                </div>

                                <div data-tour="create-category-select">
                                    <Select
                                        label="Circular Category"
                                        placeholder="Select circular category"
                                        selectedKey={data.category}
                                        onSelectionChange={(val) => val && setData('category', String(val) as FormData['category'])}
                                        triggerClassName="h-10"
                                    >
                                        <SelectItem id="general" textValue="General Company News">General Company News</SelectItem>
                                        <SelectItem id="policy" textValue="Official HR Policy">Official HR Policy</SelectItem>
                                        <SelectItem id="safety" textValue="Health, Safety & Environment">Health, Safety &amp; Environment</SelectItem>
                                        <SelectItem id="payroll" textValue="Payroll & Compensation">Payroll &amp; Compensation</SelectItem>
                                        <SelectItem id="holiday" textValue="Public Holiday Notice">Public Holiday Notice</SelectItem>
                                        <SelectItem id="event" textValue="Corporate Event / Milestone">Corporate Event / Milestone</SelectItem>
                                    </Select>
                                </div>
                            </BoardCardContent>
                        </BoardCard>

                        {/* Compliance, E-Sign & Social Settings */}
                        <BoardCard data-tour="create-governance-options" className="rounded-2xl border border-border/80 shadow-xs bg-card">
                            <BoardCardHeader className="p-5 pb-3">
                                <BoardCardTitle className="text-sm sm:text-base font-bold text-foreground tracking-tight">
                                    Governance &amp; Actions
                                </BoardCardTitle>
                            </BoardCardHeader>
                            <BoardCardContent className="p-5 pt-0 space-y-4 text-xs">
                                <div data-tour="create-esign-switch" className="flex items-center justify-between gap-3">
                                    <div>
                                        <p className="font-semibold text-foreground flex items-center gap-1">
                                            <RiShieldLine className="w-3.5 h-3.5 text-primary" /> Require Acknowledgment
                                        </p>
                                        <p className="text-muted-foreground text-[11px]">
                                            Employee must click E-Sign receipt confirmation.
                                        </p>
                                    </div>
                                    <Switch
                                        aria-label="Require Acknowledgment"
                                        isSelected={data.requires_acknowledgment}
                                        onChange={(c) => setData('requires_acknowledgment', c)}
                                    />
                                </div>

                                <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/40">
                                    <div>
                                        <p className="font-semibold text-foreground flex items-center gap-1">
                                            <RiEmotionHappyLine className="w-3.5 h-3.5 text-primary" /> Allow Reactions
                                        </p>
                                        <p className="text-muted-foreground text-[11px]">
                                            Employees can react with 👏 🎉 ❤️ 👍.
                                        </p>
                                    </div>
                                    <Switch
                                        aria-label="Allow Reactions"
                                        isSelected={data.allow_reactions}
                                        onChange={(c) => setData('allow_reactions', c)}
                                    />
                                </div>

                                <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/40">
                                    <div>
                                        <p className="font-semibold text-foreground flex items-center gap-1">
                                            <RiPushpinLine className="w-3.5 h-3.5 text-primary" /> Pin to Notice Board
                                        </p>
                                        <p className="text-muted-foreground text-[11px]">
                                            Keeps this circular hero-pinned on dashboard.
                                        </p>
                                    </div>
                                    <Switch
                                        aria-label="Pin to Notice Board"
                                        isSelected={data.is_pinned}
                                        onChange={(c) => setData('is_pinned', c)}
                                    />
                                </div>

                                <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/40">
                                    <div>
                                        <p className="font-semibold text-foreground flex items-center gap-1">
                                            <RiSmartphoneLine className="w-3.5 h-3.5 text-amber-500" /> Dispatch Field SMS
                                        </p>
                                        <p className="text-muted-foreground text-[11px]">
                                            Simulate SMS memo (Log/Sandbox mode).
                                        </p>
                                    </div>
                                    <Switch
                                        aria-label="Dispatch Field SMS"
                                        isSelected={data.send_sms}
                                        onChange={(c) => setData('send_sms', c)}
                                    />
                                </div>
                            </BoardCardContent>
                        </BoardCard>

                        {/* Scheduling & Lifecycle */}
                        <BoardCard className="rounded-2xl border border-border/80 shadow-xs bg-card">
                            <BoardCardHeader className="p-5 pb-3">
                                <BoardCardTitle className="text-sm sm:text-base font-bold text-foreground tracking-tight">
                                    Publishing &amp; Lifecycle
                                </BoardCardTitle>
                            </BoardCardHeader>
                            <BoardCardContent className="p-5 pt-0 space-y-3.5 text-xs">
                                <div className="space-y-1.5">
                                    <Label className="font-semibold text-foreground">Publication Date</Label>
                                    <DatePicker
                                        aria-label="Publication Date"
                                        value={safeParseDate(data.published_at)}
                                        onChange={(d) => setData('published_at', d ? d.toString() : '')}
                                    />
                                </div>

                                <div className="space-y-1.5 pt-2 border-t border-border/40">
                                    <div className="flex items-center justify-between">
                                        <Label className="font-semibold text-foreground">Auto-Expire Circular</Label>
                                        <Switch
                                            aria-label="Auto-Expire Circular"
                                            isSelected={hasExpiry}
                                            onChange={(c) => {
                                                setHasExpiry(c);
                                                if (!c) setData('expires_at', '');
                                            }}
                                        />
                                    </div>
                                    {hasExpiry && (
                                        <div className="mt-2">
                                            <DatePicker
                                                aria-label="Expiration Date"
                                                value={safeParseDate(data.expires_at)}
                                                onChange={(d) => setData('expires_at', d ? d.toString() : '')}
                                            />
                                        </div>
                                    )}
                                </div>
                            </BoardCardContent>
                        </BoardCard>

                        {/* Submit Action */}
                        <Button
                            type="submit"
                            variant="primary"
                            size="medium"
                            disabled={processing}
                            leadingIcon={RiSendPlaneLine}
                            data-tour="create-submit-btn"
                            className="w-full"
                        >
                            {processing ? 'Publishing Circular...' : 'Publish Announcement'}
                        </Button>
                    </div>
                </div>
            </form>

            {/* Guided Tour Spotlight */}
            <InteractiveTour
                steps={announcementCreateTourSteps}
                isOpen={isTourOpen}
                onClose={() => setIsTourOpen(false)}
                tourTitle="Publish announcement tour"
            />
        </AuthenticatedLayout>
    );
}
