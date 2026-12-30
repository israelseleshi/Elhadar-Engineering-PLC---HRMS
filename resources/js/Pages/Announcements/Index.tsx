import { useState, useEffect } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageProps } from '@/types';
import { AlertDialog } from '@/Components/boardui/components/base/modal/modal';
import { Chip } from '@/Components/boardui/components/base/badges/chip';
import { Button, ButtonLink } from '@/Components/boardui/components/base/buttons/button';
import { BoardCard } from '@/Components/board/BoardCard';
import {
    Dropdown,
    DropdownDivider,
    DropdownItem,
    DropdownPopover,
    DropdownTrigger,
} from '@/Components/boardui/components/base/dropdown/dropdown';
import { Input } from '@/Components/boardui/components/base/input/input';
import { toast } from '@/Components/board/toast';
import AnnouncementReaderModal, { AnnouncementItem } from '@/Components/AnnouncementReaderModal';
import AnnouncementAnalyticsDrawer from '@/Components/AnnouncementAnalyticsDrawer';
import InteractiveTour, { TourStep } from '@/Components/InteractiveTour';
import {
    RiPulseLine,
    RiAlertLine,
    RiNotification3Line,
    RiCheckboxCircleLine,
    RiTimeLine,
    RiCompass3Line,
    RiFileTextLine,
    RiMegaphoneLine,
    RiMoreLine,
    RiPencilLine,
    RiPushpinLine,
    RiAddLine,
    RiSearchLine,
    RiShieldLine,
    RiDeleteBinLine,
    RiCloseLine,
    RiGroupLine,
    RiDownloadLine,
    RiEyeLine,
} from '@remixicon/react';

interface AnnouncementRecord extends AnnouncementItem {
    is_active: boolean;
    reads_count?: number;
    acknowledgments_count?: number;
    reactions_count?: number;
    is_read_by_user?: boolean;
    is_acknowledged_by_user?: boolean;
    current_user_reaction?: string | null;
}

interface Props {
    announcements: {
        data: AnnouncementRecord[];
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
        category?: string;
        priority?: string;
        status?: string;
    };
    categories: string[];
    priorities: string[];
    departments: { id: number; name: string }[];
}

const announcementsIndexTourSteps: TourStep[] = [
    {
        target: '[data-tour="announcements-search"]',
        title: 'Instant Circular Search',
        content: 'Quickly find directives, engineering safety bulletins, policies, or memos by typing any keyword or subject.',
        badge: 'Search & Retrieval',
        placement: 'bottom',
        tip: 'Press Enter or click the clear icon to reset your search filter.',
    },
    {
        target: '[data-tour="announcements-tour-btn"]',
        title: 'Interactive Guided Tour',
        content: 'Re-trigger this walkthrough anytime to explore key notice board tools, reading modals, and delivery telemetry.',
        badge: 'Help & Navigation',
        placement: 'bottom',
        tip: 'You can also trigger tours using the top navbar Tour button on supported pages.',
    },
    {
        target: '[data-tour="announcements-publish-btn"]',
        title: 'Author New Circular',
        content: 'Draft and broadcast official company notices with bilingual copy, file attachments, and targeted audience rules.',
        badge: 'Executive Publishing',
        placement: 'bottom',
        tip: 'Only HR Administrators and System Administrators can author new circulars.',
    },
    {
        target: '[data-tour="announcements-category-filters"]',
        title: 'Thematic Category Filters',
        content: 'Filter circulars across Policies, Health & Safety, Payroll, Public Holidays, Corporate Events, and General memos.',
        badge: 'Taxonomy',
        placement: 'bottom',
        tip: 'Pills update the active feed immediately without page reload.',
    },
    {
        target: '[data-tour="announcements-priority-filters"]',
        title: 'Urgency & Severity Tiers',
        content: 'Filter notices by severity level — Critical safety directives, Important announcements, or General standard memos.',
        badge: 'Priority Triage',
        placement: 'bottom',
        tip: 'Critical bulletins are highlighted with prominent red borders across the platform.',
    },
    {
        target: '[data-tour="announcements-feed"]',
        title: 'Company Directives Feed',
        content: 'Responsive grid displaying all active announcements with live read badges, e-sign indicators, and publication stamps.',
        badge: 'Notice Board',
        placement: 'top',
        tip: 'Hover over any card to reveal quick actions and elevated card styling.',
    },
    {
        target: '[data-tour="first-circular-card"]',
        title: 'Circular Overview Card',
        content: 'Each card summarizes key metadata, bilingual Amharic subtitle, truncated body copy, and compliance markers.',
        badge: 'Card Dossier',
        placement: 'top',
        tip: 'Cards are arranged chronologically with pinned announcements anchored first.',
    },
    {
        target: '[data-tour="first-circular-badges"]',
        title: 'Urgency & Pinned Status',
        content: 'Visual badges indicate urgency level, category classification, and whether the memo is pinned as a company priority.',
        badge: 'Status Markers',
        placement: 'bottom',
        tip: 'Pinned circulars stay visible at the top of employee portal widgets until unpinned.',
    },
    {
        target: '[data-tour="first-circular-headline"]',
        title: 'Full Reader Modal',
        content: 'Click the headline or excerpt to open the reader modal with full bilingual text, download links, and acknowledgment actions.',
        badge: 'Interactive Reader',
        placement: 'bottom',
        tip: 'Reading a circular automatically logs a read receipt timestamp in the audit database.',
    },
    {
        target: '[data-tour="first-circular-attachment"]',
        title: 'Official Document Download',
        content: 'Download officially stamped circulars, signed executive memos, or PDF annexes directly in one click.',
        badge: 'Document Vault',
        placement: 'top',
        tip: 'Attachments open in a secure browser tab or trigger direct PDF download.',
    },
    {
        target: '[data-tour="first-circular-compliance"]',
        title: 'E-Sign Compliance Status',
        content: 'Shows whether this circular legally mandates employee acknowledgment and whether you have completed sign-off.',
        badge: 'Compliance & E-Sign',
        placement: 'top',
        tip: 'Green indicates verified acknowledgment; blue indicates pending sign-off.',
    },
    {
        target: '[data-tour="first-circular-actions"]',
        title: 'Delivery Audit & Governance',
        content: 'Administrators can open the real-time Delivery Audit drawer to see read receipts, or use the menu to edit or delete circulars.',
        badge: 'Auditing & Controls',
        placement: 'left',
        tip: 'The Audit drawer reveals exact employee names, departments, and confirmation times.',
    },
];

export default function AnnouncementsIndex({
    announcements,
    filters,
    categories,
    priorities,
}: Props) {
    const { auth } = usePage<PageProps>().props;
    const isHR = Boolean(auth.user && (auth.user.role === 'HRAdmin' || auth.user.role === 'SysAdmin'));

    const [search, setSearch] = useState(filters.search || '');
    const [selectedCategory, setSelectedCategory] = useState(filters.category || 'all');
    const [selectedPriority, setSelectedPriority] = useState(filters.priority || 'all');

    // Modals & Tours
    const [readerAnnouncement, setReaderAnnouncement] = useState<AnnouncementItem | null>(null);
    const [isReaderOpen, setIsReaderOpen] = useState(false);
    const [analyticsId, setAnalyticsId] = useState<number | null>(null);
    const [analyticsTitle, setAnalyticsTitle] = useState<string>('');
    const [deleteTarget, setDeleteTarget] = useState<AnnouncementRecord | null>(null);
    const [isTourOpen, setIsTourOpen] = useState(false);

    useEffect(() => {
        const handleOpenTour = () => setIsTourOpen(true);
        window.addEventListener('open-announcements-index-tour', handleOpenTour);

        if (typeof window !== 'undefined' && window.location.search.includes('tour=true')) {
            setIsTourOpen(true);
        }

        return () => {
            window.removeEventListener('open-announcements-index-tour', handleOpenTour);
        };
    }, []);

    const applyFilters = (newCategory?: string, newPriority?: string) => {
        const cat = newCategory !== undefined ? newCategory : selectedCategory;
        const pri = newPriority !== undefined ? newPriority : selectedPriority;

        router.get(
            route('announcements.index'),
            {
                search: search || undefined,
                category: cat !== 'all' ? cat : undefined,
                priority: pri !== 'all' ? pri : undefined,
            },
            { preserveState: true, replace: true }
        );
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters();
    };

    const handleOpenReader = (announcement: AnnouncementRecord) => {
        setReaderAnnouncement({
            ...announcement,
            is_read: announcement.is_read_by_user,
            is_acknowledged: announcement.is_acknowledged_by_user,
            user_reaction: announcement.current_user_reaction,
        });
        setIsReaderOpen(true);
    };

    const handleDelete = () => {
        if (!deleteTarget) return;
        router.delete(route('announcements.destroy', deleteTarget.id), {
            onSuccess: () => {
                setDeleteTarget(null);
            },
            onError: () => {
                toast.error('Could not delete announcement.');
            },
        });
    };

    const getPriorityBadge = (p: string) => {
        switch (p) {
            case 'critical':
                return (
                    <Chip variant="subtle" color="rose" className="text-[10px] font-semibold">
                        <RiAlertLine className="w-2.5 h-2.5" />
                        <span>Critical</span>
                    </Chip>
                );
            case 'important':
                return (
                    <Chip variant="subtle" color="yellow" className="text-[10px] font-semibold">
                        <RiNotification3Line className="w-2.5 h-2.5" />
                        <span>Important</span>
                    </Chip>
                );
            default:
                return (
                    <Chip variant="caption" color="neutral" className="text-[10px] font-medium">
                        General
                    </Chip>
                );
        }
    };

    const getCategoryBadge = (c: string) => {
        const labels: Record<string, string> = {
            policy: 'Policy',
            safety: 'Safety',
            payroll: 'Payroll',
            holiday: 'Holiday',
            event: 'Event',
            general: 'General',
        };
        return (
            <Chip variant="caption" color="gray" className="text-[10px]">
                {labels[c] || c}
            </Chip>
        );
    };

    return (
        <AuthenticatedLayout
            title="Company Notice Board"
            subtitle="Official circulars, engineering safety directives, policies, and company memos."
        >
            <Head title="Notice Board & Announcements - Elhadar Engineering HRMS" />

            {/* Top Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <form onSubmit={handleSearchSubmit} data-tour="announcements-search" className="relative w-full sm:w-80">
                    <Input
                        value={search}
                        onChange={setSearch}
                        placeholder="Search circulars by keyword..."
                        leadingIcon={RiSearchLine}
                        size="small"
                        aria-label="Search circulars by keyword"
                        fieldClassName="rounded-xl"
                        inputClassName={search ? 'pr-8 text-xs' : 'text-xs'}
                    />
                    {search && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            iconOnly
                            leadingIcon={RiCloseLine}
                            aria-label="Clear search"
                            onClick={() => {
                                setSearch('');
                                router.get(route('announcements.index'));
                            }}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2"
                        />
                    )}
                </form>

                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="secondary"
                        size="small"
                        leadingIcon={RiCompass3Line}
                        onClick={() => setIsTourOpen(true)}
                        data-tour="announcements-tour-btn"
                    >
                        Tour Board
                    </Button>
                    {isHR && (
                        <Button
                            type="button"
                            variant="primary"
                            size="small"
                            leadingIcon={RiAddLine}
                            onClick={() => router.visit(route('announcements.create'))}
                            data-tour="announcements-publish-btn"
                        >
                            Publish Circular
                        </Button>
                    )}
                </div>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 mb-6">
                <div data-tour="announcements-category-filters" className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-muted-foreground mr-1">Category:</span>
                    {['all', 'policy', 'safety', 'payroll', 'holiday', 'event', 'general'].map((cat) => (
                        <Button
                            key={cat}
                            type="button"
                            variant={selectedCategory === cat ? 'primary' : 'secondary'}
                            size="xs"
                            onClick={() => {
                                setSelectedCategory(cat);
                                applyFilters(cat, selectedPriority);
                            }}
                            className="rounded-full capitalize"
                        >
                            {cat === 'all' ? 'All Categories' : cat}
                        </Button>
                    ))}
                </div>

                <div className="h-4 w-px bg-border mx-1 hidden sm:block" />

                <div data-tour="announcements-priority-filters" className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-muted-foreground mr-1 hidden sm:inline">Priority:</span>
                    {['all', 'critical', 'important', 'standard'].map((pri) => (
                        <Button
                            key={pri}
                            type="button"
                            variant={selectedPriority === pri ? 'primary' : 'secondary'}
                            size="xs"
                            onClick={() => {
                                setSelectedPriority(pri);
                                applyFilters(selectedCategory, pri);
                            }}
                            className="rounded-full capitalize"
                        >
                            {pri === 'all' ? 'All Priorities' : pri}
                        </Button>
                    ))}
                </div>
            </div>

            {/* Grid of Circular Cards */}
            {announcements.data.length === 0 ? (
                <BoardCard data-tour="announcements-feed" className="rounded-2xl border-dashed border-2 border-border/80 p-12 text-center bg-card/40">
                    <RiMegaphoneLine className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                    <h3 className="text-sm font-semibold text-foreground">No circulars found</h3>
                    <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                        There are no active company announcements matching your search criteria.
                    </p>
                </BoardCard>
            ) : (
                <div data-tour="announcements-feed" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {announcements.data.map((item, idx) => {
                        return (
                            <BoardCard
                                key={item.id}
                                {...(idx === 0 ? { 'data-tour': 'first-circular-card' } : {})}
                                className={`rounded-2xl border transition-all duration-200 hover:shadow-md flex flex-col justify-between overflow-hidden bg-card ${
                                    item.priority === 'critical'
                                        ? 'border-red-500/30'
                                        : item.priority === 'important'
                                        ? 'border-amber-500/30'
                                        : 'border-border/80'
                                }`}
                            >
                                <div className="p-5 pb-3">
                                    {/* Top Metadata */}
                                    <div className="flex items-center justify-between gap-2 mb-2.5">
                                        <div
                                            {...(idx === 0 ? { 'data-tour': 'first-circular-badges' } : {})}
                                            className="flex items-center gap-1.5 flex-wrap"
                                        >
                                            {getPriorityBadge(item.priority)}
                                            {getCategoryBadge(item.category)}
                                            {item.is_pinned && (
                                                <Chip variant="caption" color="blue" className="text-[9px] font-semibold">
                                                    <RiPushpinLine className="w-2 h-2" />
                                                    <span>Pinned</span>
                                                </Chip>
                                            )}
                                        </div>

                                        {isHR && (
                                            <div {...(idx === 0 ? { 'data-tour': 'first-circular-actions' } : {})}>
                                                <Dropdown>
                                                    <DropdownTrigger>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="xs"
                                                            iconOnly
                                                            leadingIcon={RiMoreLine}
                                                            aria-label="Circular actions"
                                                        />
                                                    </DropdownTrigger>
                                                    <DropdownPopover placement="bottom end" aria-label="Circular actions" className="w-44 text-xs">
                                                        <DropdownItem
                                                            onSelect={() => {
                                                                setAnalyticsId(item.id);
                                                                setAnalyticsTitle(item.title);
                                                            }}
                                                        >
                                                            <RiPulseLine className="w-3.5 h-3.5 text-primary" />
                                                            <span>Delivery Audit</span>
                                                        </DropdownItem>
                                                        <DropdownItem
                                                            onSelect={() => router.visit(route('announcements.edit', item.id))}
                                                        >
                                                            <RiPencilLine className="w-3.5 h-3.5" />
                                                            <span>Edit Circular</span>
                                                        </DropdownItem>
                                                        <DropdownDivider />
                                                        <DropdownItem
                                                            onSelect={() => setDeleteTarget(item)}
                                                            className="text-destructive"
                                                        >
                                                            <RiDeleteBinLine className="w-3.5 h-3.5" />
                                                            <span>Delete</span>
                                                        </DropdownItem>
                                                    </DropdownPopover>
                                                </Dropdown>
                                            </div>
                                        )}
                                    </div>

                                    {/* Title & Amharic Pill & Snippet */}
                                    <div {...(idx === 0 ? { 'data-tour': 'first-circular-headline' } : {})}>
                                        <h3
                                            onClick={() => handleOpenReader(item)}
                                            className="text-sm font-bold text-foreground tracking-tight hover:text-primary transition-colors cursor-pointer line-clamp-2 leading-snug"
                                        >
                                            {item.title}
                                        </h3>

                                        {item.title_am && (
                                            <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                                                {item.title_am}
                                            </p>
                                        )}

                                        {/* Snippet */}
                                        <p
                                            onClick={() => handleOpenReader(item)}
                                            className="text-xs text-muted-foreground line-clamp-3 mt-2.5 leading-relaxed cursor-pointer"
                                        >
                                            {item.content}
                                        </p>
                                    </div>
                                </div>

                                {/* Footer & Compliance Badges */}
                                <div className="p-4 pt-3 bg-muted/20 border-t border-border/50 text-xs flex items-center justify-between gap-2 mt-auto">
                                    <div
                                        {...(idx === 0 ? { 'data-tour': 'first-circular-attachment' } : {})}
                                        className="flex items-center gap-2 flex-wrap"
                                    >
                                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                            <RiTimeLine className="w-2.5 h-2.5" />
                                            {new Date(item.published_at || item.created_at).toLocaleDateString('en-US', {
                                                month: 'short',
                                                day: 'numeric',
                                            })}
                                        </span>

                                        {item.attachment_url && (
                                            <ButtonLink
                                                href={item.attachment_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                variant="ghost"
                                                size="xs"
                                                leadingIcon={RiDownloadLine}
                                                onClick={(e) => e.stopPropagation()}
                                                className="text-[10px] text-primary px-1.5"
                                            >
                                                PDF
                                            </ButtonLink>
                                        )}
                                    </div>

                                    <div
                                        {...(idx === 0 ? { 'data-tour': 'first-circular-compliance' } : {})}
                                        className="flex items-center gap-1.5"
                                    >
                                        {item.requires_acknowledgment && (
                                            <Chip
                                                variant="caption"
                                                color={item.is_acknowledged_by_user ? 'lime' : 'blue'}
                                                className="text-[10px] font-semibold"
                                            >
                                                <RiShieldLine className="w-2.5 h-2.5" />
                                                <span>{item.is_acknowledged_by_user ? 'Acknowledged' : 'E-Sign'}</span>
                                            </Chip>
                                        )}

                                        {isHR && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="xs"
                                                leadingIcon={RiEyeLine}
                                                onClick={() => {
                                                    setAnalyticsId(item.id);
                                                    setAnalyticsTitle(item.title);
                                                }}
                                            >
                                                Audit ({item.reads_count || 0})
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </BoardCard>
                        );
                    })}
                </div>
            )}

            {/* Reader Modal */}
            <AnnouncementReaderModal
                announcement={readerAnnouncement}
                isOpen={isReaderOpen}
                onClose={() => setIsReaderOpen(false)}
                onAcknowledged={(id) => {
                    // Update in list
                    announcements.data.forEach((it) => {
                        if (it.id === id) {
                            it.is_acknowledged_by_user = true;
                            it.is_read_by_user = true;
                        }
                    });
                }}
            />

            {/* Compliance & Delivery Audit Drawer */}
            <AnnouncementAnalyticsDrawer
                announcementId={analyticsId}
                announcementTitle={analyticsTitle}
                isOpen={analyticsId !== null}
                onClose={() => setAnalyticsId(null)}
            />

            {/* Delete Confirmation Alert */}
            <AlertDialog
                isOpen={deleteTarget !== null}
                onOpenChange={(open) => !open && setDeleteTarget(null)}
                title="Delete Circular?"
                description={`Are you sure you want to delete "${deleteTarget?.title ?? ''}"? This will remove the circular and all associated compliance records.`}
                variant="danger"
                confirmLabel="Delete Circular"
                cancelLabel="Cancel"
                onConfirm={handleDelete}
            />

            {/* Guided Tour Spotlight */}
            <InteractiveTour
                steps={announcementsIndexTourSteps}
                isOpen={isTourOpen}
                onClose={() => setIsTourOpen(false)}
                tourTitle="Company notice board tour"
            />
        </AuthenticatedLayout>
    );
}
