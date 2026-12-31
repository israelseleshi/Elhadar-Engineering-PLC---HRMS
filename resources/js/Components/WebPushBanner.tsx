import { useEffect, useState } from 'react';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { RiNotification3Line, RiCloseLine, RiShieldCheckLine } from '@remixicon/react';
import axios from 'axios';
import { toast } from '@/Components/board/toast';

export default function WebPushBanner() {
    const [visible, setVisible] = useState(false);
    const [requesting, setRequesting] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined' || !('Notification' in window)) {
            return;
        }

        const dismissedAt = localStorage.getItem('elhadar_push_dismissed_at');
        if (dismissedAt) {
            const daysSince = (Date.now() - parseInt(dismissedAt, 10)) / (1000 * 60 * 60 * 24);
            if (daysSince < 7) {
                return;
            }
        }

        if (Notification.permission === 'default') {
            // Show prompt after a gentle 3-second delay so page settles
            const timer = setTimeout(() => setVisible(true), 3000);
            return () => clearTimeout(timer);
        }
    }, []);

    const handleEnable = async () => {
        if (typeof window === 'undefined' || !('Notification' in window)) return;
        setRequesting(true);

        try {
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
                setVisible(false);
                toast.success('Desktop notifications enabled!', {
                    description: 'You will receive pop-up alerts for urgent company circulars.',
                });

                // Trigger sample welcome notification
                new Notification('El-Hadar Engineering HRMS', {
                    body: 'Desktop notifications are active. You will receive circulars directly on your screen.',
                    icon: '/elhadar_logo.png',
                });

                // Register subscription placeholder on backend
                try {
                    await axios.post('/notifications/push-subscribe', {
                        endpoint: 'browser_native_notification_api',
                        public_key: null,
                        auth_token: null,
                    });
                } catch {
                    // Ignore background sync error
                }
            } else {
                setVisible(false);
                toast.info('Notification permission was not granted.');
            }
        } catch {
            toast.error('Could not request notification permission.');
        } finally {
            setRequesting(false);
        }
    };

    const handleDismiss = () => {
        setVisible(false);
        localStorage.setItem('elhadar_push_dismissed_at', Date.now().toString());
    };

    if (!visible) return null;

    return (
        <div className="mb-4 p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-primary/[0.08] via-primary/[0.04] to-background border border-primary/20 shadow-sm flex items-center justify-between gap-3 transition-all duration-200">
            <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-xs">
                    <RiNotification3Line className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-semibold text-foreground tracking-tight">
                        Enable Desktop Notifications
                    </h4>
                    <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
                        Get instant on-screen alerts for official engineering directives, public holidays, and HR circulars.
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
                <Button
                    type="button"
                    size="small"
                    onClick={handleEnable}
                    disabled={requesting}
                    leadingIcon={RiShieldCheckLine}
                    className="rounded-xl shadow-xs"
                >
                    {requesting ? 'Enabling...' : 'Enable Alerts'}
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    iconOnly
                    leadingIcon={RiCloseLine}
                    onClick={handleDismiss}
                    aria-label="Dismiss banner"
                    className="rounded-lg"
                />
            </div>
        </div>
    );
}
