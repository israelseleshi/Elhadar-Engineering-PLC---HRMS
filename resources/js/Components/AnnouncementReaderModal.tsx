import { useState } from 'react';
import { Modal } from '@/Components/boardui/components/base/modal/modal';
import { Button, ButtonLink } from '@/Components/boardui/components/base/buttons/button';
import { Chip } from '@/Components/boardui/components/base/badges/chip';
import {
    SegmentedControl,
    SegmentedControlItem,
} from '@/Components/boardui/components/base/segmented-control/segmented-control';
import { toast } from '@/Components/board/toast';
import axios from 'axios';
import {
    RiAlertLine,
    RiNotification3Line,
    RiCheckboxCircleLine,
    RiDownloadLine,
    RiFileTextLine,
    RiPushpinLine,
    RiShieldLine,
    RiShieldCheckLine,
    RiTimeLine,
    RiUserLine,
} from '@remixicon/react';

export interface AnnouncementItem {
    id: number;
    title: string;
    title_am?: string | null;
    content: string;
    content_am?: string | null;
    priority: 'standard' | 'important' | 'critical';
    category: 'general' | 'policy' | 'safety' | 'payroll' | 'holiday' | 'event';
    is_pinned: boolean;
    requires_acknowledgment: boolean;
    allow_reactions: boolean;
    attachment_url?: string | null;
    attachment_name?: string | null;
    published_at: string | null;
    expires_at?: string | null;
    created_at: string;
    is_read?: boolean;
    is_acknowledged?: boolean;
    user_reaction?: string | null;
    reactions?: Record<string, number>;
    total_reactions?: number;
    creator?: {
        id: number;
        name: string;
        role: string;
    } | null;
}

interface Props {
    announcement: AnnouncementItem | null;
    isOpen: boolean;
    onClose: () => void;
    onAcknowledged?: (id: number) => void;
    onReactionChanged?: (id: number, reaction: string | null, counts: Record<string, number>) => void;
}

const formatGregorianDate = (dateString?: string | null): string => {
    if (!dateString) return '';
    const d = new Date(dateString);
    return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

export default function AnnouncementReaderModal({
    announcement,
    isOpen,
    onClose,
    onAcknowledged,
    onReactionChanged,
}: Props) {
    const [lang, setLang] = useState<'en' | 'am'>('en');
    const [acknowledging, setAcknowledging] = useState(false);
    const [isAcknowledged, setIsAcknowledged] = useState(Boolean(announcement?.is_acknowledged));
    const [userReaction, setUserReaction] = useState<string | null>(announcement?.user_reaction ?? null);
    const [reactionCounts, setReactionCounts] = useState<Record<string, number>>(
        announcement?.reactions ?? { clap: 0, party: 0, heart: 0, thumbs_up: 0, verified: 0 }
    );

    if (!announcement) return null;

    const hasAmharic = Boolean(announcement.title_am || announcement.content_am);
    const currentTitle = (lang === 'am' && announcement.title_am) ? announcement.title_am : announcement.title;
    const currentContent = (lang === 'am' && announcement.content_am) ? announcement.content_am : announcement.content;

    const handleAcknowledge = async () => {
        if (!announcement) return;
        setAcknowledging(true);
        try {
            const res = await axios.post(`/announcements/${announcement.id}/acknowledge`);
            if (res.data.success) {
                setIsAcknowledged(true);
                toast.success('Official circular receipt confirmed and recorded.');
                onAcknowledged?.(announcement.id);
            }
        } catch {
            toast.error('Failed to record acknowledgment. Please try again.');
        } finally {
            setAcknowledging(false);
        }
    };

    const handleReact = async (reactionType: string) => {
        if (!announcement || !announcement.allow_reactions) return;

        // Optimistic UI update
        const prevReaction = userReaction;
        const newReaction = prevReaction === reactionType ? null : reactionType;
        setUserReaction(newReaction);

        try {
            const res = await axios.post(`/announcements/${announcement.id}/react`, { reaction: reactionType });
            setUserReaction(res.data.user_reaction);
            setReactionCounts(res.data.reactions);
            onReactionChanged?.(announcement.id, res.data.user_reaction, res.data.reactions);
        } catch {
            setUserReaction(prevReaction);
            toast.error('Could not save reaction.');
        }
    };

    const getPriorityBadge = (p: string) => {
        switch (p) {
            case 'critical':
                return (
                    <Chip variant="caption" color="rose">
                        <RiAlertLine className="mr-1 h-3 w-3" aria-hidden /> Critical Notice
                    </Chip>
                );
            case 'important':
                return (
                    <Chip variant="caption" color="yellow">
                        <RiNotification3Line className="mr-1 h-3 w-3" aria-hidden /> Important
                    </Chip>
                );
            default:
                return (
                    <Chip variant="caption" color="neutral">
                        General
                    </Chip>
                );
        }
    };

    const getCategoryBadge = (c: string) => {
        const labels: Record<string, string> = {
            policy: 'HR Policy',
            safety: 'Health & Safety',
            payroll: 'Payroll & Benefits',
            holiday: 'Public Holiday',
            event: 'Company Event',
            general: 'General Memo',
        };
        return (
            <Chip variant="caption" color="soft">
                {labels[c] || 'Circular'}
            </Chip>
        );
    };

    return (
        <Modal
            isOpen={isOpen}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
            size="lg"
            aria-label={currentTitle}
            className="max-h-[90vh] gap-0 overflow-hidden rounded-2xl p-0"
        >
            {/* Header Banner */}
            <div
                className={`shrink-0 border-b border-border/60 p-6 pb-4 ${
                    announcement.priority === 'critical'
                        ? 'bg-status-rose-background/40'
                        : announcement.priority === 'important'
                          ? 'bg-status-yellow-background/40'
                          : 'bg-muted/30'
                }`}
            >
                <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                        {getPriorityBadge(announcement.priority)}
                        {getCategoryBadge(announcement.category)}
                        {announcement.is_pinned && (
                            <Chip variant="caption" color="blue">
                                <RiPushpinLine className="mr-1 h-2.5 w-2.5" aria-hidden /> Pinned
                            </Chip>
                        )}
                    </div>

                    {/* Language Switcher */}
                    {hasAmharic && (
                        <SegmentedControl
                            selectedKeys={new Set([lang])}
                            onSelectionChange={(keys) => {
                                const next = Array.from(keys)[0];
                                if (next === 'en' || next === 'am') {
                                    setLang(next);
                                }
                            }}
                        >
                            <SegmentedControlItem id="en">English</SegmentedControlItem>
                            <SegmentedControlItem id="am">አማርኛ</SegmentedControlItem>
                        </SegmentedControl>
                    )}
                </div>

                <h2 className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight leading-snug">
                    {currentTitle}
                </h2>

                <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2.5 flex-wrap">
                    <div className="flex items-center gap-1.5">
                        <RiTimeLine className="w-3.5 h-3.5" />
                        <span>{formatGregorianDate(announcement.published_at || announcement.created_at)}</span>
                    </div>
                    {announcement.creator && (
                        <div className="flex items-center gap-1.5">
                            <RiUserLine className="w-3.5 h-3.5" />
                            <span>
                                Issued by:{' '}
                                <strong className="text-text-primary font-medium">{announcement.creator.name}</strong> (
                                {announcement.creator.role})
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {/* Body Content */}
            <div className="min-h-0 flex-1 overflow-y-auto p-6 space-y-5 text-sm leading-relaxed text-text-primary">
                <div className="whitespace-pre-line font-normal text-[14px] sm:text-[15px] space-y-3">
                    {currentContent}
                </div>

                {/* Official Attachment Document Card */}
                {announcement.attachment_url && (
                    <div className="mt-4 p-4 rounded-xl border border-border/80 bg-accent/40 flex items-center justify-between gap-3 transition-colors hover:bg-accent/70">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                <RiFileTextLine className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-text-primary truncate">
                                    {announcement.attachment_name || 'Official Company Circular Document'}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    Official signed / stamped attachment
                                </p>
                            </div>
                        </div>
                        <ButtonLink
                            href={announcement.attachment_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            download
                            size="small"
                            leadingIcon={RiDownloadLine}
                            className="shrink-0 rounded-lg"
                        >
                            Download
                        </ButtonLink>
                    </div>
                )}

                {/* Mandatory Compliance Acknowledgment Box */}
                {announcement.requires_acknowledgment && (
                    <div
                        className={`mt-6 p-4 rounded-xl border transition-all ${
                            isAcknowledged
                                ? 'bg-emerald-500/[0.06] border-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                                : 'bg-primary/[0.04] border-primary/20 text-text-primary'
                        }`}
                    >
                        <div className="flex items-start gap-3">
                            {isAcknowledged ? (
                                <RiShieldCheckLine className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            ) : (
                                <RiShieldLine className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                            )}
                            <div className="flex-1 min-w-0">
                                <h4 className="text-xs font-semibold uppercase tracking-wider">
                                    {isAcknowledged ? 'Official Circular Acknowledged' : 'Formal Employee Acknowledgment Required'}
                                </h4>
                                <p className="text-xs text-muted-foreground mt-1">
                                    {isAcknowledged
                                        ? 'You have formally acknowledged reading and understanding this company circular. Your confirmation is logged in the compliance ledger.'
                                        : 'By confirming receipt, you certify that you have read, understood, and agreed to adhere to this official circular and any associated directives.'}
                                </p>

                                {!isAcknowledged && (
                                    <div className="mt-3">
                                        <Button
                                            size="small"
                                            onClick={handleAcknowledge}
                                            disabled={acknowledging}
                                            leadingIcon={RiCheckboxCircleLine}
                                            className="rounded-lg"
                                        >
                                            {acknowledging ? 'Recording...' : 'I Acknowledge & Confirm Receipt'}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Footer Bar with Emoji Reactions */}
            <div className="shrink-0 p-4 px-6 bg-muted/20 border-t border-border flex items-center justify-between gap-3 flex-wrap">
                {/* Emoji Reaction Bar */}
                {announcement.allow_reactions ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs text-muted-foreground font-medium mr-1 hidden sm:inline">React:</span>
                        {[
                            { key: 'thumbs_up', emoji: '👍', label: 'Like' },
                            { key: 'clap', emoji: '👏', label: 'Applaud' },
                            { key: 'party', emoji: '🎉', label: 'Celebrate' },
                            { key: 'heart', emoji: '❤️', label: 'Support' },
                            { key: 'verified', emoji: '🛡️', label: 'Noted' },
                        ].map((btn) => {
                            const count = reactionCounts[btn.key] || 0;
                            const isSelected = userReaction === btn.key;
                            return (
                                <Button
                                    key={btn.key}
                                    size="xs"
                                    variant={isSelected ? 'primary' : 'secondary'}
                                    onClick={() => handleReact(btn.key)}
                                    title={btn.label}
                                    aria-pressed={isSelected}
                                    className="rounded-full px-2.5"
                                >
                                    <span>{btn.emoji}</span>
                                    {count > 0 && <span className="text-[11px] font-semibold">{count}</span>}
                                </Button>
                            );
                        })}
                    </div>
                ) : (
                    <div />
                )}

                <Button variant="secondary" size="small" onClick={onClose} className="rounded-xl ml-auto">
                    Close
                </Button>
            </div>
        </Modal>
    );
}
