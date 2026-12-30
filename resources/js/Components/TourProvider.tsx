import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { router } from '@inertiajs/react';
import { toast } from '@/Components/board/toast';
import InteractiveTour from '@/Components/InteractiveTour';
import {
    getTourDefinition,
    hasSeenTour,
    markTourSeen,
    resolveLegacyTourEvent,
    type AppTourStep,
    type RegisteredTourHandlers,
    type TourKey,
} from '@/lib/tours';

interface TourContextValue {
    /** Currently registered page tour key (if registered via usePageTour). */
    activeTourKey: TourKey | null;
    /** Whether the registered tour currently has unseen status for the active user. */
    hasUnseenTour: boolean;
    /** Whether a centralized tour is currently open. */
    isTourOpen: boolean;
    /** Synchronizes the authenticated user id from layouts for localStorage tracking. */
    syncUserId: (userId: number | string | null | undefined) => void;
    /** Registers a page's tour key and dynamic step/tab/drawer handlers. */
    registerPageTour: (tourKey: TourKey, handlers?: RegisteredTourHandlers) => () => void;
    /** Triggers the active centralized tour or falls back cleanly to legacy custom events. */
    startTour: () => void;
    /** Closes any open tour and runs page cleanup (e.g. closing drawers). */
    closeTour: () => void;
}

const TourContext = createContext<TourContextValue | null>(null);

export function TourProvider({ children }: { children: React.ReactNode }) {
    const [activeTourKey, setActiveTourKey] = useState<TourKey | null>(null);
    const [isTourOpen, setIsTourOpen] = useState(false);
    const [userId, setUserId] = useState<number | string | null>(null);
    const [seenVersion, setSeenVersion] = useState(0);

    const handlersRef = useRef<RegisteredTourHandlers>({});
    const activeTourKeyRef = useRef<TourKey | null>(null);
    const userIdRef = useRef<number | string | null>(null);
    const promptedKeysRef = useRef<Set<string>>(new Set());

    useEffect(() => {
        activeTourKeyRef.current = activeTourKey;
    }, [activeTourKey]);

    useEffect(() => {
        userIdRef.current = userId;
    }, [userId]);

    // Close any active tour automatically when Inertia completes navigation to a different path
    useEffect(() => {
        if (typeof window === 'undefined') return;
        let lastPath = window.location.pathname;
        const removeListener = router.on('navigate', () => {
            const nextPath = window.location.pathname;
            if (nextPath !== lastPath) {
                lastPath = nextPath;
                setIsTourOpen(false);
                handlersRef.current.onTourClose?.();
            }
        });
        return () => {
            if (typeof removeListener === 'function') {
                removeListener();
            }
        };
    }, []);

    const syncUserId = useCallback((nextUserId: number | string | null | undefined) => {
        const normalized = nextUserId ?? null;
        setUserId((prev) => (prev === normalized ? prev : normalized));
    }, []);

    const activeDefinition = useMemo(
        () => getTourDefinition(activeTourKey),
        [activeTourKey]
    );

    const visibleSteps: AppTourStep[] = useMemo(() => {
        if (!activeDefinition) return [];
        const filterStep = handlersRef.current.filterStep;
        return filterStep
            ? activeDefinition.steps.filter((step) => filterStep(step))
            : activeDefinition.steps;
    }, [activeDefinition, isTourOpen, activeTourKey]);

    const hasUnseenTour = useMemo(() => {
        // seenVersion triggers recomputation whenever markSeen updates localStorage
        void seenVersion;
        if (!activeTourKey || !userId) return false;
        return !hasSeenTour(userId, activeTourKey);
    }, [activeTourKey, userId, seenVersion]);

    const markCurrentSeen = useCallback(
        (key: TourKey | null = activeTourKeyRef.current) => {
            if (!key || !userIdRef.current) return;
            markTourSeen(userIdRef.current, key);
            setSeenVersion((v) => v + 1);
        },
        []
    );

    const startTour = useCallback(() => {
        const key = activeTourKeyRef.current;
        if (key && getTourDefinition(key)) {
            markCurrentSeen(key);
            setIsTourOpen(true);
            return;
        }

        if (typeof window !== 'undefined') {
            const legacyEvent = resolveLegacyTourEvent(window.location.pathname);
            if (legacyEvent) {
                window.dispatchEvent(new CustomEvent(legacyEvent));
                return;
            }
        }

        toast.info('A guided tour is not available for this page yet.');
    }, [markCurrentSeen]);

    const closeTour = useCallback(() => {
        setIsTourOpen(false);
        handlersRef.current.onTourClose?.();
        markCurrentSeen(activeTourKeyRef.current);
    }, [markCurrentSeen]);

    const handleStepChange = useCallback(
        (stepIndex: number) => {
            const step = visibleSteps[stepIndex];
            if (!step) return;
            handlersRef.current.onStepChange?.(step.id, stepIndex);
        },
        [visibleSteps]
    );

    const registerPageTour = useCallback(
        (tourKey: TourKey, handlers: RegisteredTourHandlers = {}) => {
            handlersRef.current = handlers;
            activeTourKeyRef.current = tourKey;
            setActiveTourKey(tourKey);

            return () => {
                if (activeTourKeyRef.current === tourKey) {
                    handlersRef.current.onTourClose?.();
                    handlersRef.current = {};
                    activeTourKeyRef.current = null;
                    setActiveTourKey(null);
                    setIsTourOpen(false);
                }
            };
        },
        []
    );

    // Unobtrusive first-visit prompt on key portal pages
    useEffect(() => {
        if (!activeTourKey || !userId || isTourOpen) return;
        const def = getTourDefinition(activeTourKey);
        if (!def?.autoPromptOnFirstVisit) return;
        if (hasSeenTour(userId, activeTourKey)) return;

        const sessionKey = `${userId}:${activeTourKey}`;
        if (promptedKeysRef.current.has(sessionKey)) return;
        promptedKeysRef.current.add(sessionKey);

        const timer = window.setTimeout(() => {
            if (activeTourKeyRef.current !== activeTourKey) return;
            toast(def.title, {
                description:
                    def.subtitle || 'First time on this page? Take a quick guided walkthrough.',
                duration: 8000,
                actions: [
                    {
                        label: 'Start Tour',
                        onClick: () => startTour(),
                    },
                ],
                onDismiss: () => markCurrentSeen(activeTourKey),
            });
        }, 900);

        return () => window.clearTimeout(timer);
    }, [activeTourKey, userId, isTourOpen, startTour, markCurrentSeen]);

    const contextValue = useMemo<TourContextValue>(
        () => ({
            activeTourKey,
            hasUnseenTour,
            isTourOpen,
            syncUserId,
            registerPageTour,
            startTour,
            closeTour,
        }),
        [activeTourKey, hasUnseenTour, isTourOpen, syncUserId, registerPageTour, startTour, closeTour]
    );

    return (
        <TourContext.Provider value={contextValue}>
            {children}

            {activeDefinition && visibleSteps.length > 0 && (
                <InteractiveTour
                    steps={visibleSteps}
                    isOpen={isTourOpen}
                    onClose={closeTour}
                    tourTitle={activeDefinition.title}
                    onStepChange={handleStepChange}
                />
            )}
        </TourContext.Provider>
    );
}

export function useTourContext(): TourContextValue {
    const ctx = useContext(TourContext);
    if (!ctx) {
        throw new Error('useTourContext must be used within a <TourProvider>.');
    }
    return ctx;
}

/**
 * Registers a centralized page tour with the nearest TourProvider.
 * Handlers are stored via ref so inline closures inside pages remain safe and leak-free.
 */
export function usePageTour(tourKey: TourKey, handlers?: RegisteredTourHandlers): void {
    const { registerPageTour } = useTourContext();
    const latestHandlersRef = useRef<RegisteredTourHandlers | undefined>(handlers);
    latestHandlersRef.current = handlers;

    useEffect(() => {
        return registerPageTour(tourKey, {
            onStepChange: (stepId, stepIndex) =>
                latestHandlersRef.current?.onStepChange?.(stepId, stepIndex),
            onTourClose: () => latestHandlersRef.current?.onTourClose?.(),
            filterStep: (step) =>
                latestHandlersRef.current?.filterStep
                    ? latestHandlersRef.current.filterStep(step)
                    : true,
        });
    }, [registerPageTour, tourKey]);
}
