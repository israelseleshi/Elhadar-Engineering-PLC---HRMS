import { PORTAL_TOURS } from './portalTours';
import { HR_TOURS } from './hrTours';
import { ADMIN_TOURS } from './adminTours';
import type { PageTourDefinition, TourKey } from './types';

export * from './types';
export { PORTAL_TOURS } from './portalTours';
export { HR_TOURS } from './hrTours';
export { ADMIN_TOURS } from './adminTours';

export const ALL_PAGE_TOURS: Record<TourKey, PageTourDefinition> = {
    ...PORTAL_TOURS,
    ...HR_TOURS,
    ...ADMIN_TOURS,
};

export function getTourDefinition(key: TourKey | null | undefined): PageTourDefinition | null {
    if (!key) return null;
    return ALL_PAGE_TOURS[key] ?? null;
}

export function getTourStorageKey(userId: number | string, tourKey: string): string {
    return `hrms_tour_seen_${userId}_${tourKey}`;
}

export function hasSeenTour(userId: number | string | null | undefined, tourKey: string): boolean {
    if (typeof window === 'undefined' || !userId || !tourKey) return true;
    try {
        return window.localStorage.getItem(getTourStorageKey(userId, tourKey)) === '1';
    } catch {
        return true;
    }
}

export function markTourSeen(userId: number | string | null | undefined, tourKey: string): void {
    if (typeof window === 'undefined' || !userId || !tourKey) return;
    try {
        window.localStorage.setItem(getTourStorageKey(userId, tourKey), '1');
    } catch {
        // Ignore storage quota or private-mode errors gracefully
    }
}

/**
 * Fallback custom-event mapping for legacy pages that still manage their own
 * local <InteractiveTour /> instance while the codebase migrates centrally.
 */
export function resolveLegacyTourEvent(pathname: string): string | null {
    if (pathname.match(/\/employees\/\d+/)) {
        return 'open-employee-detail-tour';
    }
    if (pathname.includes('/employees') && !pathname.includes('/create')) {
        return 'open-staff-directory-tour';
    }
    if (pathname.includes('/leave') && !pathname.startsWith('/portal')) {
        return 'open-leave-ledger-tour';
    }
    if (pathname === '/portal' || pathname === '/portal/profile' || pathname.startsWith('/portal/profile')) {
        return 'open-portal-tour';
    }
    if (pathname.includes('/announcements/create')) {
        return 'open-announcement-create-tour';
    }
    if (pathname.match(/\/announcements\/\d+\/edit/)) {
        return 'open-announcement-edit-tour';
    }
    if (pathname === '/announcements' || pathname === '/announcements/') {
        return 'open-announcements-index-tour';
    }
    if (pathname.includes('/dashboard') || pathname === '/') {
        return 'open-dashboard-tour';
    }

    return null;
}
