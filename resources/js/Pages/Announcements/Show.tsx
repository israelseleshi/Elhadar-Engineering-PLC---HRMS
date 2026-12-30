import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePageTour } from '@/Components/TourProvider';
import { Button, ButtonLink } from '@/Components/boardui/components/base/buttons/button';
import { Chip } from '@/Components/boardui/components/base/badges/chip';
import { SegmentedControl, SegmentedControlItem } from '@/Components/boardui/components/base/segmented-control/segmented-control';
import { BoardCard, BoardCardContent } from '@/Components/board/BoardCard';
import { toast } from '@/Components/board/toast';
import axios from 'axios';
import {
    RiArrowLeftLine,
    RiTimeLine,
    RiFileTextLine,
    RiDownloadLine,
    RiCheckboxCircleLine,
    RiShieldLine,
    RiShieldCheckLine,
    RiAlertLine,
    RiNotification3Line,
    RiPushpinLine,
    RiUserLine,
    RiThumbUpLine,
    RiHeartLine,
    RiSparklingLine,
} from '@remixicon/react';
import { AnnouncementItem } from '@/Components/AnnouncementReaderModal';

interface Props {
    announcement: AnnouncementItem;
    is_acknowledged: boolean;
    user_reaction: string | null;
}

export default function AnnouncementsShow({
    announcement,
    is_acknowledged,
    user_reaction,
}: Props) {
    const [lang, setLang] = useState<'en' | 'am'>('en');
    const [acknowledged, setAcknowledged] = useState(is_acknowledged);
    const [acknowledging, setAcknowledging] = useState(false);
    const [currentReaction, setCurrentReaction] = useState<string | null>(user_reaction);
    const [reactionCounts, setReactionCounts] = useState<Record<string, number>>(
        announcement.reactions || { clap: 0, party: 0, heart: 0, thumbs_up: 0, verified: 0 }
    );

    usePageTour('announcements.show', {
        filterStep: (step) => {
            if (step.id === 'circular-acknowledge') {
                return Boolean(announcement.requires_acknowledgment);
            }
            if (step.id === 'circular-reactions') {
                return Boolean(announcement.allow_reactions);
            }
            return true;
        },
    });

    const hasAmharic = Boolean(announcement.title_am || announcement.content_am);
    const title = (lang === 'am' && announcement.title_am) ? announcement.title_am : announcement.title;
    const content = (lang === 'am' && announcement.content_am) ? announcement.content_am : announcement.content;

    const handleAcknowledge = async () => {
        setAcknowledging(true);
        try {
            const res = await axios.post(`/announcements/${announcement.id}/acknowledge`);
            if (res.data.success) {
                setAcknowledged(true);
                toast.success('Circular acknowledgment recorded.');
            }
        } catch {
            toast.error('Could not record acknowledgment.');
        } finally {
            setAcknowledging(false);
        }
    };

    const handleReact = async (r: string) => {
        if (!announcement.allow_reactions) return;

        const prev = currentReaction;
        setCurrentReaction(prev === r ? null : r);

        try {
            const res = await axios.post(`/announcements/${announcement.id}/react`, { reaction: r });
            setCurrentReaction(res.data.user_reaction);
            setReactionCounts(res.data.reactions);
        } catch {
            setCurrentReaction(prev);
            toast.error('Could not save reaction.');
        }
    };

    return (
        <AuthenticatedLayout
            title="Official Company Circular"
            subtitle="Review full directive, policies, and attachments."
        >
            <Head title={`${title} - Elhadar Engineering HRMS`} />

            <div className="max-w-3xl mx-auto space-y-6">
                <Button
                    type="button"
                    variant="ghost"
                    size="small"
                    leadingIcon={RiArrowLeftLine}
                    onClick={() => router.visit(route('announcements.index'))}
                    className="-ml-2 text-muted-foreground hover:text-foreground"
                >
                    Back to Notice Board
                </Button>

                <BoardCard className="rounded-2xl border border-border shadow-xs overflow-hidden bg-card">
                    {/* Header Banner */}
                    <div
                        data-tour="circular-header"
                        className={`p-6 sm:p-8 border-b border-border/60 ${
                        announcement.priority === 'critical'
                            ? 'bg-red-500/[0.04]'
                            : announcement.priority === 'important'
                            ? 'bg-amber-500/[0.04]'
                            : 'bg-muted/20'
                    }`}>
                        <div className="flex items-center justify-between gap-3 mb-3">
                            <div className="flex items-center gap-2 flex-wrap">
                                {announcement.priority === 'critical' && (
                                    <Chip variant="subtle" color="rose" className="text-xs font-semibold">
                                        <RiAlertLine className="w-3 h-3" />
                                        <span>Critical Notice</span>
                                    </Chip>
                                )}
                                {announcement.priority === 'important' && (
                                    <Chip variant="subtle" color="yellow" className="text-xs font-semibold">
                                        <RiNotification3Line className="w-3 h-3" />
                                        <span>Important</span>
                                    </Chip>
                                )}
                                <Chip variant="caption" color="gray" className="text-xs uppercase">
                                    {announcement.category}
                                </Chip>
                                {announcement.is_pinned && (
                                    <Chip variant="caption" color="blue" className="text-xs font-semibold">
                                        <RiPushpinLine className="w-3 h-3" />
                                        <span>Pinned</span>
                                    </Chip>
                                )}
                            </div>

                            {hasAmharic && (
                                <SegmentedControl
                                    aria-label="Language"
                                    selectedKeys={new Set([lang])}
                                    onSelectionChange={(keys) => {
                                        const next = Array.from(keys)[0];
                                        if (next === 'en' || next === 'am') setLang(next);
                                    }}
                                >
                                    <SegmentedControlItem id="en">English</SegmentedControlItem>
                                    <SegmentedControlItem id="am">አማርኛ</SegmentedControlItem>
                                </SegmentedControl>
                            )}
                        </div>

                        <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight leading-tight">
                            {title}
                        </h1>

                        <div className="flex items-center gap-4 text-xs text-muted-foreground mt-3 flex-wrap">
                            <span className="flex items-center gap-1.5">
                                <RiTimeLine className="w-3.5 h-3.5" />
                                {new Date(announcement.published_at || announcement.created_at).toLocaleDateString('en-US', {
                                    month: 'long',
                                    day: 'numeric',
                                    year: 'numeric',
                                })}
                            </span>
                            {announcement.creator && (
                                <span className="flex items-center gap-1.5">
                                    <RiUserLine className="w-3.5 h-3.5" />
                                    <span>Issued by <strong>{announcement.creator.name}</strong> ({announcement.creator.role})</span>
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Content Body */}
                    <BoardCardContent className="p-6 sm:p-8 space-y-6">
                        <div data-tour="circular-body" className="space-y-6">
                        <div className="whitespace-pre-line text-sm sm:text-base leading-relaxed text-foreground/90">
                            {content}
                        </div>

                        {/* Attachment Download */}
                        {announcement.attachment_url && (
                            <div className="p-4 rounded-xl border border-border bg-accent/30 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                        <RiFileTextLine className="w-5 h-5" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-foreground truncate">
                                            {announcement.attachment_name || 'Official Circular Attachment'}
                                        </p>
                                        <p className="text-[11px] text-muted-foreground">Official stamped circular document</p>
                                    </div>
                                </div>
                                <ButtonLink
                                    href={announcement.attachment_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    variant="primary"
                                    size="small"
                                    leadingIcon={RiDownloadLine}
                                    className="shrink-0"
                                >
                                    Download
                                </ButtonLink>
                            </div>
                        )}
                        </div>

                        {/* Compliance Acknowledgment Box */}
                        {announcement.requires_acknowledgment && (
                            <div
                                data-tour="circular-acknowledge"
                                className={`p-5 rounded-2xl border ${
                                acknowledged
                                    ? 'bg-emerald-500/[0.06] border-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                                    : 'bg-primary/[0.04] border-primary/20 text-foreground'
                            }`}>
                                <div className="flex items-start gap-3">
                                    {acknowledged ? (
                                        <RiShieldCheckLine className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                    ) : (
                                        <RiShieldLine className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                                    )}
                                    <div className="flex-1">
                                        <h4 className="text-xs font-bold uppercase tracking-wider">
                                            {acknowledged ? 'Receipt Acknowledged' : 'Formal Employee Acknowledgment Required'}
                                        </h4>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            {acknowledged
                                                ? 'You have formally acknowledged reading and understanding this company directive.'
                                                : 'By confirming receipt, you certify that you have read, understood, and agreed to adhere to this circular.'}
                                        </p>
                                        {!acknowledged && (
                                            <Button
                                                type="button"
                                                variant="primary"
                                                size="small"
                                                leadingIcon={RiCheckboxCircleLine}
                                                onClick={handleAcknowledge}
                                                disabled={acknowledging}
                                                className="mt-3"
                                            >
                                                {acknowledging ? 'Recording...' : 'I Acknowledge & Confirm Receipt'}
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Reactions Bar */}
                        {announcement.allow_reactions && (
                            <div data-tour="circular-reactions" className="pt-4 border-t border-border flex items-center gap-2 flex-wrap">
                                <span className="text-xs text-muted-foreground font-medium mr-1">Reactions:</span>
                                {[
                                    { key: 'thumbs_up', emoji: '👍' },
                                    { key: 'clap', emoji: '👏' },
                                    { key: 'party', emoji: '🎉' },
                                    { key: 'heart', emoji: '❤️' },
                                    { key: 'verified', emoji: '🛡️' },
                                ].map((b) => {
                                    const count = reactionCounts[b.key] || 0;
                                    const isSelected = currentReaction === b.key;
                                    return (
                                        <Button
                                            key={b.key}
                                            type="button"
                                            variant={isSelected ? 'primary' : 'secondary'}
                                            size="xs"
                                            aria-pressed={isSelected}
                                            onClick={() => handleReact(b.key)}
                                            className="rounded-full px-2.5"
                                        >
                                            <span>{b.emoji}</span>
                                            {count > 0 && <span className="font-semibold text-[11px]">{count}</span>}
                                        </Button>
                                    );
                                })}
                            </div>
                        )}
                    </BoardCardContent>
                </BoardCard>
            </div>
        </AuthenticatedLayout>
    );
}
