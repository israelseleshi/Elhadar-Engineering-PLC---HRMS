import { useState, useEffect } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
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
import { toast } from '@/Components/board/toast';
import {
    RiArrowLeftLine,
    RiCompass3Line,
    RiFileTextLine,
    RiMegaphoneLine,
    RiPushpinLine,
    RiSaveLine,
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
    RiDeleteBinLine,
} from '@remixicon/react';

interface AnnouncementRecord {
    id: number;
    title: string;
    title_am?: string | null;
    content: string;
    content_am?: string | null;
    priority: 'standard' | 'important' | 'critical';
    category: 'general' | 'policy' | 'safety' | 'payroll' | 'holiday' | 'event';
    target_type: 'all' | 'departments' | 'work_places' | 'roles' | 'contract_types' | 'custom';
    target_department_ids?: number[] | null;
    target_work_places?: string[] | null;
    target_roles?: string[] | null;
    target_contract_types?: string[] | null;
    target_user_ids?: number[] | null;
    attachment_path?: string | null;
    attachment_name?: string | null;
    attachment_url?: string | null;
    requires_acknowledgment: boolean;
    allow_reactions: boolean;
    send_sms: boolean;
    status: 'published' | 'draft' | 'scheduled';
    is_pinned: boolean;
    is_active: boolean;
    published_at: string | null;
    expires_at: string | null;
}

interface Props {
    announcement: AnnouncementRecord;
    departments: { id: number; name: string }[];
    work_places: string[];
    roles: string[];
    contract_types: string[];
    employees: { id: number; name: string; role: string }[];
}

const announcementEditTourSteps: TourStep[] = [
    {
        target: '[data-tour="edit-back-btn"]',
        title: 'Exit Without Saving',
        content: 'Return to the main Notice Board without applying changes to this active announcement.',
        badge: 'Navigation',
        placement: 'bottom',
        tip: 'Changes made during this session will be preserved only if you click Save Circular Changes.',
    },
    {
        target: '[data-tour="edit-tour-btn"]',
        title: 'Editing Workflow Tour',
        content: 'Explore the full revision workflow including bilingual adjustments, attachment swapping, and re-targeting.',
        badge: 'Help & Walkthrough',
        placement: 'bottom',
        tip: 'Use this guide to inspect all available settings before modifying live circulars.',
    },
    {
        target: '[data-tour="edit-lang-tabs"]',
        title: 'Bilingual Revision Switcher',
        content: 'Toggle between English and Amharic copy to synchronize translations and ensure message consistency.',
        badge: 'Bilingual Copy',
        placement: 'bottom',
        tip: 'Both English and Amharic versions will update simultaneously upon saving.',
    },
    {
        target: '[data-tour="edit-title-input"]',
        title: 'Revise Circular Title',
        content: 'Refine the headline to reflect updated directives, extended deadlines, or corrected circular numbers.',
        badge: 'Title & Heading',
        placement: 'bottom',
        tip: 'Clear titles help employees quickly understand what was revised.',
    },
    {
        target: '[data-tour="edit-content-input"]',
        title: 'Modify Directive Text',
        content: 'Refine instructions, update deadlines, or expand details while preserving version clarity.',
        badge: 'Content Revision',
        placement: 'bottom',
        tip: 'Use clear paragraph breaks and bullet points for effortless on-screen reading.',
    },
    {
        target: '[data-tour="edit-attachment-section"]',
        title: 'Manage Circular Attachment',
        content: 'View the active attached file, remove obsolete documentation, or upload a newly signed replacement PDF.',
        badge: 'Document Vault',
        placement: 'top',
        tip: 'Uploading a new file will automatically replace the previous attachment.',
    },
    {
        target: '[data-tour="edit-audience-selector"]',
        title: 'Reconfigure Target Audience',
        content: 'Broaden or narrow the distribution scope across departments, project sites, job classifications, or custom staff.',
        badge: 'Audience Scope',
        placement: 'top',
        tip: 'Newly targeted employees will immediately see the updated circular in their notifications feed.',
    },
    {
        target: '[data-tour="edit-priority-selector"]',
        title: 'Adjust Urgency Level',
        content: 'Escalate to Critical for urgent compliance or downgrade to General once deadlines have lapsed.',
        badge: 'Severity Triage',
        placement: 'left',
        tip: 'Card borders and badge indicators on the notice board update immediately.',
    },
    {
        target: '[data-tour="edit-category-select"]',
        title: 'Reclassify Circular Category',
        content: 'Change the thematic classification between Policy, Safety, Payroll, Holiday, or Corporate Milestone.',
        badge: 'Category Taxonomy',
        placement: 'left',
        tip: 'Proper categorization ensures accurate long-term record keeping and fast searching.',
    },
    {
        target: '[data-tour="edit-esign-switch"]',
        title: 'Maintain Statutory E-Sign',
        content: 'Keep electronic signature enforcement active to mandate that employees acknowledge revised instructions.',
        badge: 'E-Sign Compliance',
        placement: 'left',
        tip: 'Existing employee acknowledgments are preserved in the permanent compliance audit ledger.',
    },
    {
        target: '[data-tour="edit-governance-options"]',
        title: 'Reactions & Hero Pinning',
        content: 'Manage staff engagement by enabling emoji feedback or anchoring the bulletin to the top of home screens.',
        badge: 'Engagement & Pinning',
        placement: 'left',
        tip: 'Unpinning allows newer company directives to claim top rotation on the notice board.',
    },
    {
        target: '[data-tour="edit-save-btn"]',
        title: 'Commit Circular Revisions',
        content: 'Save and immediately publish your updates. The revised circular is instantly synchronized across all devices.',
        badge: 'Save & Broadcast',
        placement: 'top',
        tip: 'A success notification will confirm that all changes have been committed securely.',
    },
];

export default function AnnouncementsEdit({
    announcement,
    departments,
    work_places,
    roles,
    contract_types,
    employees,
}: Props) {
    const [langTab, setLangTab] = useState<'en' | 'am'>('en');
    const [hasExpiry, setHasExpiry] = useState(Boolean(announcement.expires_at));
    const [isTourOpen, setIsTourOpen] = useState(false);

    useEffect(() => {
        const handleOpenTour = () => setIsTourOpen(true);
        window.addEventListener('open-announcement-edit-tour', handleOpenTour);

        if (typeof window !== 'undefined' && window.location.search.includes('tour=true')) {
            setIsTourOpen(true);
        }

        return () => {
            window.removeEventListener('open-announcement-edit-tour', handleOpenTour);
        };
    }, []);

    const { data, setData, post, processing, errors } = useForm({
        _method: 'PUT',
        title: announcement.title || '',
        title_am: announcement.title_am || '',
        content: announcement.content || '',
        content_am: announcement.content_am || '',
        priority: announcement.priority || 'standard',
        category: announcement.category || 'general',
        target_type: announcement.target_type || 'all',
        target_department_ids: announcement.target_department_ids || [],
        target_work_places: announcement.target_work_places || [],
        target_roles: announcement.target_roles || [],
        target_contract_types: announcement.target_contract_types || [],
        target_user_ids: announcement.target_user_ids || [],
        attachment: null as File | null,
        remove_attachment: false,
        requires_acknowledgment: Boolean(announcement.requires_acknowledgment),
        allow_reactions: Boolean(announcement.allow_reactions),
        send_sms: Boolean(announcement.send_sms),
        status: announcement.status || 'published',
        is_pinned: Boolean(announcement.is_pinned),
        is_active: Boolean(announcement.is_active),
        published_at: announcement.published_at ? announcement.published_at.split('T')[0] : '',
        expires_at: announcement.expires_at ? announcement.expires_at.split('T')[0] : '',
    });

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

        post(route('announcements.update', announcement.id), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Announcement updated successfully.');
            },
            onError: () => {
                toast.error('Please check highlighted fields.');
            },
        });
    };

    return (
        <AuthenticatedLayout
            title="Edit Official Announcement"
            subtitle={`Editing: ${announcement.title}`}
        >
            <Head title={`Edit Circular - ${announcement.title}`} />

            <div className="mb-6 flex items-center justify-between">
                <Button
                    type="button"
                    variant="ghost"
                    size="small"
                    leadingIcon={RiArrowLeftLine}
                    onClick={() => router.visit(route('announcements.index'))}
                    data-tour="edit-back-btn"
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
                    data-tour="edit-tour-btn"
                >
                    Tour Editor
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
                                        Update the circular details in English and optional Amharic.
                                    </BoardCardDescription>
                                </div>

                                <div data-tour="edit-lang-tabs">
                                    <SegmentedControl
                                        aria-label="Language"
                                        selectedKeys={new Set([langTab])}
                                        onSelectionChange={(keys) => {
                                            const next = Array.from(keys)[0];
                                            if (next === 'en' || next === 'am') setLangTab(next);
                                        }}
                                    >
                                        <SegmentedControlItem id="en">English</SegmentedControlItem>
                                        <SegmentedControlItem id="am">አማርኛ</SegmentedControlItem>
                                    </SegmentedControl>
                                </div>
                            </BoardCardHeader>

                            <BoardCardContent className="p-6 space-y-5">
                                {langTab === 'en' ? (
                                    <>
                                        <div data-tour="edit-title-input" className="space-y-2">
                                            <Label htmlFor="title" isRequired className="text-xs font-semibold text-foreground">
                                                Announcement Title (English)
                                            </Label>
                                            <Input
                                                id="title"
                                                value={data.title}
                                                onChange={(val) => setData('title', val)}
                                                isRequired
                                                isInvalid={Boolean(errors.title)}
                                                hint={errors.title}
                                            />
                                        </div>

                                        <div data-tour="edit-content-input" className="space-y-2">
                                            <Label htmlFor="content" isRequired className="text-xs font-semibold text-foreground">
                                                Body Content (English)
                                            </Label>
                                            <Textarea
                                                id="content"
                                                rows={7}
                                                value={data.content}
                                                onChange={(val) => setData('content', val)}
                                                isRequired
                                                isInvalid={Boolean(errors.content)}
                                                hint={errors.content}
                                            />
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div data-tour="edit-title-input" className="space-y-2">
                                            <Label htmlFor="title_am" className="text-xs font-semibold text-foreground">
                                                የማስታወቂያው ርዕስ (አማርኛ)
                                            </Label>
                                            <Input
                                                id="title_am"
                                                value={data.title_am}
                                                onChange={(val) => setData('title_am', val)}
                                            />
                                        </div>

                                        <div data-tour="edit-content-input" className="space-y-2">
                                            <Label htmlFor="content_am" className="text-xs font-semibold text-foreground">
                                                ዝርዝር መግለጫ (አማርኛ)
                                            </Label>
                                            <Textarea
                                                id="content_am"
                                                rows={7}
                                                value={data.content_am}
                                                onChange={(val) => setData('content_am', val)}
                                            />
                                        </div>
                                    </>
                                )}

                                {/* Attachment Section */}
                                <div data-tour="edit-attachment-section" className="pt-2 border-t border-border/60">
                                    <Label className="text-xs font-semibold text-foreground block mb-2">
                                        Official Circular Attachment
                                    </Label>

                                    {announcement.attachment_url && !data.remove_attachment && !data.attachment && (
                                        <div className="p-3 mb-3 rounded-xl border border-primary/20 bg-primary/5 flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <RiFileTextLine className="w-4 h-4 text-primary shrink-0" />
                                                <span className="text-xs font-medium text-foreground truncate">
                                                    {announcement.attachment_name || 'Existing Attachment'}
                                                </span>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="xs"
                                                leadingIcon={RiCloseLine}
                                                onClick={() => setData('remove_attachment', true)}
                                                className="text-destructive"
                                            >
                                                Remove
                                            </Button>
                                        </div>
                                    )}

                                    {data.attachment ? (
                                        <div className="p-3 rounded-xl border border-primary/20 bg-primary/5 flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <RiFileTextLine className="w-4 h-4 text-primary shrink-0" />
                                                <span className="text-xs font-medium text-foreground truncate">
                                                    New: {data.attachment.name}
                                                </span>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="xs"
                                                iconOnly
                                                leadingIcon={RiCloseLine}
                                                aria-label="Remove replacement attachment"
                                                onClick={() => setData('attachment', null)}
                                            />
                                        </div>
                                    ) : (
                                        <label className="border-2 border-dashed border-border/80 hover:border-primary/50 rounded-xl p-5 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors bg-muted/10 hover:bg-muted/20">
                                            <RiUpload2Line className="w-6 h-6 text-muted-foreground" />
                                            <span className="text-xs font-medium text-foreground">
                                                {announcement.attachment_url && !data.remove_attachment ? 'Upload replacement circular' : 'Click to upload circular file'}
                                            </span>
                                            <span className="text-[10px] text-muted-foreground">PDF, JPG, PNG, DOCX up to 10 MB</span>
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
                        <BoardCard data-tour="edit-audience-selector" className="rounded-2xl border border-border/80 shadow-xs bg-card">
                            <BoardCardHeader className="p-6 pb-3">
                                <BoardCardTitle className="text-base sm:text-lg font-bold text-foreground tracking-tight flex items-center gap-2">
                                    <RiGroupLine className="w-4 h-4 text-primary" />
                                    <span>Target Audience Segmentation</span>
                                </BoardCardTitle>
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
                                                onClick={() => setData('target_type', t.id as AnnouncementRecord['target_type'])}
                                                className="justify-start h-auto py-2.5 px-3 text-xs"
                                            >
                                                {t.label}
                                            </Button>
                                        );
                                    })}
                                </div>

                                {data.target_type === 'departments' && (
                                    <div className="pt-3 border-t border-border/60">
                                        <Label className="text-xs font-semibold text-foreground block mb-2">
                                            Targeted Departments:
                                        </Label>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                                            {departments.map((d) => (
                                                <div key={d.id} className="flex items-center gap-2 text-xs p-2 rounded-lg border border-border/60 bg-muted/20 hover:bg-muted/40">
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
                                            Targeted Workplaces:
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
                            </BoardCardContent>
                        </BoardCard>
                    </div>

                    {/* RIGHT COLUMN: Settings & Actions (4 cols) */}
                    <div className="lg:col-span-4 space-y-6">
                        <BoardCard className="rounded-2xl border border-border/80 shadow-xs bg-card">
                            <BoardCardHeader className="p-5 pb-3">
                                <BoardCardTitle className="text-sm sm:text-base font-bold text-foreground tracking-tight">
                                    Priority &amp; Category
                                </BoardCardTitle>
                            </BoardCardHeader>
                            <BoardCardContent className="p-5 pt-0 space-y-4">
                                <div data-tour="edit-priority-selector">
                                    <Label className="text-xs font-semibold text-foreground block mb-1.5">
                                        Urgency Level
                                    </Label>
                                    <SegmentedControl
                                        aria-label="Urgency Level"
                                        className="grid w-full grid-cols-3"
                                        selectedKeys={new Set([data.priority])}
                                        onSelectionChange={(keys) => {
                                            const next = Array.from(keys)[0];
                                            if (next) setData('priority', String(next) as AnnouncementRecord['priority']);
                                        }}
                                    >
                                        <SegmentedControlItem id="standard">General</SegmentedControlItem>
                                        <SegmentedControlItem id="important">Important</SegmentedControlItem>
                                        <SegmentedControlItem id="critical">Critical</SegmentedControlItem>
                                    </SegmentedControl>
                                </div>

                                <div data-tour="edit-category-select">
                                    <Select
                                        label="Category"
                                        placeholder="Select category"
                                        selectedKey={data.category}
                                        onSelectionChange={(val) => val && setData('category', String(val) as AnnouncementRecord['category'])}
                                        triggerClassName="h-10"
                                    >
                                        <SelectItem id="general" textValue="General">General</SelectItem>
                                        <SelectItem id="policy" textValue="Policy">Policy</SelectItem>
                                        <SelectItem id="safety" textValue="Safety">Safety</SelectItem>
                                        <SelectItem id="payroll" textValue="Payroll">Payroll</SelectItem>
                                        <SelectItem id="holiday" textValue="Holiday">Holiday</SelectItem>
                                        <SelectItem id="event" textValue="Event">Event</SelectItem>
                                    </Select>
                                </div>
                            </BoardCardContent>
                        </BoardCard>

                        <BoardCard data-tour="edit-governance-options" className="rounded-2xl border border-border/80 shadow-xs bg-card">
                            <BoardCardHeader className="p-5 pb-3">
                                <BoardCardTitle className="text-sm sm:text-base font-bold text-foreground tracking-tight">
                                    Governance
                                </BoardCardTitle>
                            </BoardCardHeader>
                            <BoardCardContent className="p-5 pt-0 space-y-4 text-xs">
                                <div data-tour="edit-esign-switch" className="flex items-center justify-between gap-3">
                                    <div>
                                        <p className="font-semibold text-foreground">Require Acknowledgment</p>
                                        <p className="text-muted-foreground text-[11px]">E-Sign tracking active</p>
                                    </div>
                                    <Switch
                                        aria-label="Require Acknowledgment"
                                        isSelected={data.requires_acknowledgment}
                                        onChange={(c) => setData('requires_acknowledgment', c)}
                                    />
                                </div>

                                <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/40">
                                    <div>
                                        <p className="font-semibold text-foreground">Allow Reactions</p>
                                        <p className="text-muted-foreground text-[11px]">Emoji reactions</p>
                                    </div>
                                    <Switch
                                        aria-label="Allow Reactions"
                                        isSelected={data.allow_reactions}
                                        onChange={(c) => setData('allow_reactions', c)}
                                    />
                                </div>

                                <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/40">
                                    <div>
                                        <p className="font-semibold text-foreground">Pinned to Top</p>
                                        <p className="text-muted-foreground text-[11px]">Notice board hero</p>
                                    </div>
                                    <Switch
                                        aria-label="Pinned to Top"
                                        isSelected={data.is_pinned}
                                        onChange={(c) => setData('is_pinned', c)}
                                    />
                                </div>
                            </BoardCardContent>
                        </BoardCard>

                        <Button
                            type="submit"
                            variant="primary"
                            size="medium"
                            disabled={processing}
                            leadingIcon={RiSaveLine}
                            data-tour="edit-save-btn"
                            className="w-full"
                        >
                            {processing ? 'Saving Changes...' : 'Save Circular Changes'}
                        </Button>
                    </div>
                </div>
            </form>

            {/* Guided Tour Spotlight */}
            <InteractiveTour
                steps={announcementEditTourSteps}
                isOpen={isTourOpen}
                onClose={() => setIsTourOpen(false)}
                tourTitle="Edit circular tour"
            />
        </AuthenticatedLayout>
    );
}
