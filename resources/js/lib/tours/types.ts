import type { TourStep } from '@/Components/InteractiveTour';

/**
 * Unique identifier for centralized page tours.
 * Future phases will extend this union with HR & Admin tour keys.
 */
export type TourKey =
    | 'portal.leave'
    | 'portal.leave-requests'
    | 'chat'
    | 'organization.structure'
    | 'announcements.show'
    | 'employees.create'
    | 'employees.edit'
    | 'probation.index'
    | 'contracts.index'
    | 'separations.index'
    | 'promotions.index'
    | 'training.index'
    | 'import.index'
    | 'settings.index'
    | 'audit.index'
    | 'profile.edit';

export interface AppTourStep extends TourStep {
    /** Stable identifier passed to onStepChange so tabs/drawers do not depend on array index. */
    id: string;
}

export interface PageTourDefinition {
    key: TourKey;
    title: string;
    subtitle?: string;
    /** Highlights the Tour trigger / prompts once on a user's first visit to high-priority flows. */
    autoPromptOnFirstVisit?: boolean;
    steps: AppTourStep[];
}

export interface RegisteredTourHandlers {
    /** Called whenever the active step changes while the tour is open. */
    onStepChange?: (stepId: string, stepIndex: number) => void;
    /** Called when the tour closes or resets so temporary drawers/tabs can restore cleanly. */
    onTourClose?: () => void;
    /** Optional predicate to exclude conditional steps (e.g. optional circular sections). */
    filterStep?: (step: AppTourStep) => boolean;
}
