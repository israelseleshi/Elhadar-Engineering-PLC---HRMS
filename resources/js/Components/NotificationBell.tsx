import { useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import axios from 'axios';
import { Popover, PopoverTrigger } from '@/Components/boardui/components/base/popover/popover';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Chip } from '@/Components/boardui/components/base/badges/chip';
import {
    SegmentedControl,
    SegmentedControlItem,
} from '@/Components/boardui/components/base/segmented-control/segmented-control';
import { toast } from '@/Components/board/toast';
import AnnouncementReaderModal, { AnnouncementItem } from './AnnouncementReaderModal';
import {
    RiNotification3Line,
    RiCheckLine,
    RiCheckDoubleLine,
    RiAlertLine,
    RiShieldLine,
    RiFileTextLine,
    RiPushpinLine,
    RiExternalLinkLine,
    RiArrowRightSLine,
    RiMegaphoneLine,
    RiVolumeUpLine,
} from '@remixicon/react';

// Helper to trigger native OS desktop notifications via Service Worker or Web Notification API
const triggerDesktopNotification = async (title: string, body: string, url: string = '/announcements') => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    try {
        if ('serviceWorker' in navigator) {
            const reg = await navigator.serviceWorker.ready;
            if (reg && reg.showNotification) {
                await reg.showNotification(title, {
                    body,
                    icon: '/elhadar_logo.png',
                    badge: '/elhadar_logo.png',
                    data: { url },
                });
                return;
            }
        }
    } catch {
        // Fallback to standard Notification API
    }

    try {
        new Notification(title, {
            body,
            icon: '/elhadar_logo.png',
        });
    } catch {
        // Ignored
    }
};

const getToastedIds = (): Set<number> => {
    try {
        const stored = localStorage.getItem('elhadar_toasted_announcements');
        return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
        return new Set();
    }
};

const markAsToasted = (ids: number[]) => {
    try {
        const current = getToastedIds();
        ids.forEach((id) => current.add(id));
        const arr = Array.from(current).slice(-100);
        localStorage.setItem('elhadar_toasted_announcements', JSON.stringify(arr));
    } catch {
        // Ignored
    }
};

export default function NotificationBell() {
    const [open, setOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState<number>(0);
    const [notifications, setNotifications] = useState<AnnouncementItem[]>([]);
    const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all');
    const [selectedAnnouncement, setSelectedAnnouncement] = useState<AnnouncementItem | null>(null);
    const [isReaderOpen, setIsReaderOpen] = useState(false);
    const isInitialMountRef = useRef(true);

    const fetchFeed = async () => {
        try {
            const res = await axios.get('/notifications/feed');
            const data = res.data;
            const newCount: number = data.unread_count || 0;
            const items: AnnouncementItem[] = data.notifications || [];

            const toastedIds = getToastedIds();
            const unreadItems = items.filter((it) => !it.is_read);

            // Pop toast for any unread announcement not yet toasted in this browser
            const untoaastedUnread = unreadItems.filter((it) => !toastedIds.has(it.id));

            if (untoaastedUnread.length > 0) {
                const topItem = untoaastedUnread[0];

                toast.info(`New Announcement: ${topItem.title}`, {
                    description:
                        topItem.priority === 'critical'
                            ? 'Critical company directive'
                            : topItem.content.slice(0, 100) + '...',
                    actions: [
                        {
                            label: 'Read',
                            onClick: () => {
                                handleOpenReader(topItem);
                            },
                        },
                    ],
                });

                triggerDesktopNotification(
                    `El-Hadar HRMS: ${topItem.title}`,
                    topItem.content.slice(0, 120) + '...',
                    `/announcements/${topItem.id}`
                );

                markAsToasted(untoaastedUnread.map((n) => n.id));
            }

            setUnreadCount(newCount);
            setNotifications(items);
            isInitialMountRef.current = false;
        } catch {
            // Silently fail background poll
        }
    };

    useEffect(() => {
        // Register Service Worker for background desktop popups
        if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js').catch(() => {});
        }

        fetchFeed();

        // Responsive polling every 10 seconds for real-time updates across browsers
        const timer = setInterval(fetchFeed, 60000);

        // Instantly poll whenever employee focuses or switches to this tab
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                fetchFeed();
            }
        };
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            clearInterval(timer);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, []);

    const handleMarkAllRead = async () => {
        try {
            await axios.post('/notifications/mark-all-read');
            setUnreadCount(0);
            setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
            toast.success('All announcements marked as read.');
        } catch {
            toast.error('Could not mark all as read.');
        }
    };

    const handleTestNotification = async () => {
        toast.info('Test Alert: Real-time notification system is active!', {
            description: 'You will receive on-screen alerts whenever new engineering directives are published.',
        });

        if (typeof window !== 'undefined' && 'Notification' in window) {
            if (Notification.permission === 'granted') {
                triggerDesktopNotification(
                    'El-Hadar Engineering HRMS',
                    'Desktop notifications are active and verified on this browser.'
                );
            } else if (Notification.permission === 'default') {
                const res = await Notification.requestPermission();
                if (res === 'granted') {
                    triggerDesktopNotification(
                        'El-Hadar Engineering HRMS',
                        'Desktop notifications enabled successfully!'
                    );
                }
            } else {
                toast.info('Browser notification permission is blocked in your browser settings.');
            }
        }
    };

    const handleOpenReader = async (item: AnnouncementItem) => {
        setSelectedAnnouncement(item);
        setIsReaderOpen(true);
        setOpen(false);

        if (!item.is_read) {
            setUnreadCount((c) => Math.max(0, c - 1));
            setNotifications((prev) =>
                prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
            );
            try {
                await axios.post(`/notifications/${item.id}/read`);
            } catch {
                // Silently ignore
            }
        }
    };

    const handleAcknowledged = (id: number) => {
        setNotifications((prev) =>
            prev.map((n) => (n.id === id ? { ...n, is_acknowledged: true, is_read: true } : n))
        );
        if (selectedAnnouncement && selectedAnnouncement.id === id) {
            setSelectedAnnouncement((prev) => (prev ? { ...prev, is_acknowledged: true, is_read: true } : null));
        }
    };

    const formatRelativeTime = (isoString: string) => {
        const d = new Date(isoString);
        const now = new Date();
        const diffMs = now.getTime() - d.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    const filteredNotifications =
        activeTab === 'unread'
            ? notifications.filter((n) => !n.is_read)
            : notifications;

    return (
        <>
            <PopoverTrigger isOpen={open} onOpenChange={setOpen}>
                <span className="relative inline-flex">
                    <Button
                        variant="ghost"
                        size="medium"
                        iconOnly
                        leadingIcon={RiNotification3Line}
                        aria-label="View notifications & announcements"
                        className="rounded-xl"
                    />
                    {unreadCount > 0 && (
                        <span className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-status-rose-text px-1 text-[10px] font-bold leading-none text-white shadow-xs">
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                    )}
                </span>

                <Popover
                    placement="bottom end"
                    aria-label="Company notifications"
                    className="w-[360px] overflow-hidden rounded-2xl p-0 sm:w-[420px]"
                    dialogClassName="gap-0 p-0"
                >
                    {/* Popover Header */}
                    <div className="p-4 pb-3 border-b border-border/60 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-text-primary tracking-tight">
                                Company Notices
                            </h3>
                            {unreadCount > 0 && (
                                <Chip variant="caption" color="blue">
                                    {unreadCount} new
                                </Chip>
                            )}
                        </div>

                        <div className="flex items-center gap-1.5">
                            <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                leadingIcon={RiVolumeUpLine}
                                onClick={handleTestNotification}
                                title="Test browser alert sound & toast"
                            >
                                <span className="hidden sm:inline">Test</span>
                            </Button>

                            {unreadCount > 0 && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    leadingIcon={RiCheckDoubleLine}
                                    onClick={handleMarkAllRead}
                                    className="text-primary"
                                >
                                    Mark all read
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Filter Tabs */}
                    <div className="px-4 py-2 bg-muted/30 border-b border-border/40 flex items-center gap-2">
                        <SegmentedControl
                            selectedKeys={new Set([activeTab])}
                            onSelectionChange={(keys) => {
                                const next = Array.from(keys)[0];
                                if (next === 'all' || next === 'unread') {
                                    setActiveTab(next);
                                }
                            }}
                        >
                            <SegmentedControlItem id="all">
                                All ({notifications.length})
                            </SegmentedControlItem>
                            <SegmentedControlItem id="unread">
                                Unread ({unreadCount})
                            </SegmentedControlItem>
                        </SegmentedControl>
                    </div>

                    {/* Notification List */}
                    <div className="max-h-[380px] overflow-y-auto divide-y divide-border/40 custom-scrollbar">
                        {filteredNotifications.length === 0 ? (
                            <div className="py-12 px-4 text-center">
                                <RiMegaphoneLine className="w-8 h-8 mx-auto text-muted-foreground/40 mb-2" />
                                <p className="text-xs font-medium text-foreground">No circulars to display</p>
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                    {activeTab === 'unread'
                                        ? 'You have caught up with all engineering directives.'
                                        : 'No announcements have been published yet.'}
                                </p>
                            </div>
                        ) : (
                            filteredNotifications.map((item) => {
                                const isCritical = item.priority === 'critical';
                                const isImportant = item.priority === 'important';

                                return (
                                    <div
                                        key={item.id}
                                        onClick={() => handleOpenReader(item)}
                                        className={`p-3.5 hover:bg-accent/60 transition-colors cursor-pointer flex items-start gap-3 text-left ${
                                            !item.is_read ? 'bg-primary/[0.04]' : ''
                                        }`}
                                    >
                                        <div className="shrink-0 mt-0.5">
                                            {isCritical ? (
                                                <div className="w-7 h-7 rounded-lg bg-red-500/10 text-red-600 flex items-center justify-center">
                                                    <RiAlertLine className="w-4 h-4" />
                                                </div>
                                            ) : isImportant ? (
                                                <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
                                                    <RiNotification3Line className="w-4 h-4" />
                                                </div>
                                            ) : item.is_pinned ? (
                                                <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                                                    <RiPushpinLine className="w-4 h-4" />
                                                </div>
                                            ) : (
                                                <div className="w-7 h-7 rounded-lg bg-muted text-muted-foreground flex items-center justify-center">
                                                    <RiFileTextLine className="w-4 h-4" />
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between gap-2">
                                                <h4 className={`text-xs truncate ${!item.is_read ? 'font-bold text-[#1d1d1f] dark:text-[#f5f5f7]' : 'font-medium text-foreground/80'}`}>
                                                    {item.title}
                                                </h4>
                                                <span className="text-[10px] text-muted-foreground shrink-0">
                                                    {formatRelativeTime(item.published_at || item.created_at)}
                                                </span>
                                            </div>

                                            <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5 leading-snug">
                                                {item.content}
                                            </p>

                                            <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                                                <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-sm bg-muted text-muted-foreground">
                                                    {item.category}
                                                </span>

                                                {item.requires_acknowledgment && (
                                                    <span className={`text-[10px] font-semibold flex items-center gap-0.5 ${
                                                        item.is_acknowledged ? 'text-emerald-600' : 'text-primary font-bold'
                                                    }`}>
                                                        <RiShieldLine className="w-2.5 h-2.5" />
                                                        {item.is_acknowledged ? 'Acknowledged' : 'Sign-off required'}
                                                    </span>
                                                )}

                                                {item.attachment_url && (
                                                    <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                                        <RiFileTextLine className="w-2.5 h-2.5" /> PDF
                                                    </span>
                                                )}

                                                {!item.is_read && (
                                                    <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 ml-auto" />
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {/* Popover Footer */}
                    <div className="p-2.5 px-4 bg-muted/40 border-t border-border/40 flex items-center justify-between text-xs">
                        <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            trailingIcon={RiArrowRightSLine}
                            onClick={() => {
                                setOpen(false);
                                router.visit(route('announcements.index'));
                            }}
                            className="text-primary"
                        >
                            Browse All Company Circulars
                        </Button>
                    </div>
                </Popover>
            </PopoverTrigger>

            <AnnouncementReaderModal
                announcement={selectedAnnouncement}
                isOpen={isReaderOpen}
                onClose={() => setIsReaderOpen(false)}
                onAcknowledged={handleAcknowledged}
            />
        </>
    );
}
