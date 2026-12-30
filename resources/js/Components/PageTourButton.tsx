import { useEffect } from 'react';
import { RiCompass3Line } from '@remixicon/react';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { useTourContext } from '@/Components/TourProvider';

interface PageTourButtonProps {
    userId?: number | string | null;
    label?: string;
    className?: string;
}

/**
 * Shared top-header Tour trigger used across AuthenticatedLayout and PortalLayout.
 * Syncs authenticated user ID for first-visit tracking and surfaces an unseen indicator badge.
 */
export default function PageTourButton({
    userId,
    label = 'Tour',
    className = '',
}: PageTourButtonProps) {
    const { hasUnseenTour, syncUserId, startTour } = useTourContext();

    useEffect(() => {
        syncUserId(userId);
    }, [userId, syncUserId]);

    return (
        <Button
            type="button"
            size="small"
            variant="secondary"
            leadingIcon={RiCompass3Line}
            onClick={startTour}
            title="Start guided page tour"
            className={`relative inline-flex rounded-full ${
                hasUnseenTour ? 'border-primary/40 bg-primary/[0.04] hover:bg-primary/[0.08]' : ''
            } ${className}`}
        >
            <span className="hidden sm:inline">{label}</span>
            {hasUnseenTour && (
                <span className="relative flex h-2 w-2 shrink-0" aria-label="New tour available">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
                </span>
            )}
        </Button>
    );
}
