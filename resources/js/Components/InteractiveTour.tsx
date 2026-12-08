import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/Components/ui/button';
import { 
    ChevronLeft, 
    ChevronRight, 
    X, 
    Check, 
    Compass,
    Lightbulb
} from 'lucide-react';

export interface TourStep {
    target: string; // CSS selector, e.g. '[data-tour="onboard-btn"]'
    title: string;
    content: string;
    badge?: string;
    placement?: 'top' | 'bottom' | 'left' | 'right' | 'auto';
    tip?: string;
}

interface InteractiveTourProps {
    steps: TourStep[];
    isOpen: boolean;
    onClose: () => void;
    tourTitle?: string;
    /** Lets the host page reveal content (e.g. switch tabs) before the step is measured. */
    onStepChange?: (stepIndex: number) => void;
}

interface TargetRect {
    top: number;
    left: number;
    width: number;
    height: number;
    bottom: number;
    right: number;
}

export default function InteractiveTour({
    steps,
    isOpen,
    onClose,
    tourTitle = 'Page tour',
    onStepChange,
}: InteractiveTourProps) {
    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
    const [popoverPos, setPopoverPos] = useState<{ top: number; left: number; placement: string }>({
        top: 0,
        left: 0,
        placement: 'bottom',
    });
    const [isTargetVisible, setIsTargetVisible] = useState(false);
    const popoverRef = useRef<HTMLDivElement>(null);

    const step = steps[currentStepIndex];

    // Reset step when opening
    useEffect(() => {
        if (isOpen) {
            setCurrentStepIndex(0);
        }
    }, [isOpen]);

    // Notify the host page so it can reveal the content for this step
    useEffect(() => {
        if (isOpen) {
            onStepChange?.(currentStepIndex);
        }
    }, [isOpen, currentStepIndex, onStepChange]);

    // Calculate position for current step's target
    const updateTargetPosition = useCallback(() => {
        if (!isOpen || !step) return;

        const el = document.querySelector(step.target);
        if (!el) {
            setIsTargetVisible(false);
            return;
        }

        const rect = el.getBoundingClientRect();
        const pad = 8;
        const paddedRect: TargetRect = {
            top: Math.max(0, rect.top - pad),
            left: Math.max(0, rect.left - pad),
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
            bottom: rect.bottom + pad,
            right: rect.right + pad,
        };

        setTargetRect(paddedRect);
        setIsTargetVisible(true);

        // Position popover
        const popoverEl = popoverRef.current;
        const popoverWidth = popoverEl ? popoverEl.offsetWidth : 360;
        const popoverHeight = popoverEl ? popoverEl.offsetHeight : 250;

        const spaceBelow = window.innerHeight - paddedRect.bottom;
        const spaceAbove = paddedRect.top;
        const spaceRight = window.innerWidth - paddedRect.right;
        const spaceLeft = paddedRect.left;
        const preferredPlacement = step.placement || 'auto';

        let placement = 'bottom';
        if (preferredPlacement === 'left') {
            placement = spaceLeft >= popoverWidth + 24 ? 'left' : spaceRight >= popoverWidth + 24 ? 'right' : spaceAbove > spaceBelow ? 'top' : 'bottom';
        } else if (preferredPlacement === 'right') {
            placement = spaceRight >= popoverWidth + 24 ? 'right' : spaceLeft >= popoverWidth + 24 ? 'left' : spaceAbove > spaceBelow ? 'top' : 'bottom';
        } else if (preferredPlacement === 'top') {
            placement = spaceAbove >= popoverHeight + 24 || spaceAbove > spaceBelow ? 'top' : 'bottom';
        } else if (preferredPlacement === 'bottom') {
            placement = spaceBelow >= popoverHeight + 24 || spaceBelow >= spaceAbove ? 'bottom' : 'top';
        } else if (spaceBelow < popoverHeight + 24 && spaceAbove > spaceBelow) {
            placement = 'top';
        }

        let calculatedTop = 0;
        let calculatedLeft = 0;

        if (placement === 'bottom') {
            calculatedTop = paddedRect.bottom + 14;
            calculatedLeft = paddedRect.left + (paddedRect.width / 2) - (popoverWidth / 2);
        } else if (placement === 'top') {
            calculatedTop = paddedRect.top - popoverHeight - 14;
            calculatedLeft = paddedRect.left + (paddedRect.width / 2) - (popoverWidth / 2);
        } else if (placement === 'left') {
            calculatedTop = paddedRect.top + (paddedRect.height / 2) - (popoverHeight / 2);
            calculatedLeft = paddedRect.left - popoverWidth - 14;
        } else if (placement === 'right') {
            calculatedTop = paddedRect.top + (paddedRect.height / 2) - (popoverHeight / 2);
            calculatedLeft = paddedRect.right + 14;
        }

        // Clamp to screen boundaries with 16px margin
        calculatedLeft = Math.max(16, Math.min(calculatedLeft, window.innerWidth - popoverWidth - 16));
        calculatedTop = Math.max(16, Math.min(calculatedTop, window.innerHeight - popoverHeight - 16));

        setPopoverPos({ top: calculatedTop, left: calculatedLeft, placement });
    }, [isOpen, step]);

    // Scroll element into view when step changes
    useEffect(() => {
        if (!isOpen || !step) return;

        let cancelled = false;
        let found = false;
        const timers: number[] = [];

        const centerFallbackPopover = () => {
            const popoverEl = popoverRef.current;
            const popoverWidth = popoverEl ? popoverEl.offsetWidth : 360;
            const popoverHeight = popoverEl ? popoverEl.offsetHeight : 250;
            setPopoverPos({
                top: Math.max(16, (window.innerHeight - popoverHeight) / 2),
                left: Math.max(16, (window.innerWidth - popoverWidth) / 2),
                placement: 'auto',
            });
        };

        const scrollToTarget = (): void => {
            if (cancelled) return;

            const el = document.querySelector(step.target);
            if (!el) {
                centerFallbackPopover();
                // Content can mount a frame or two later (e.g. a tour-driven tab switch).
                timers.push(window.setTimeout(scrollToTarget, 80));
                return;
            }

            found = true;
            el.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
                inline: 'nearest',
            });
            // Update immediately and after smooth scroll completes
            timers.push(window.setTimeout(updateTargetPosition, 100));
            timers.push(window.setTimeout(updateTargetPosition, 400));
        };

        scrollToTarget();

        const stopRetrying = window.setTimeout(() => {
            if (!found) {
                cancelled = true;
                setIsTargetVisible(false);
                centerFallbackPopover();
            }
        }, 1500);

        return () => {
            cancelled = true;
            window.clearTimeout(stopRetrying);
            timers.forEach((timer) => window.clearTimeout(timer));
        };
    }, [currentStepIndex, isOpen, step, updateTargetPosition]);

    // Listen to resize and scroll
    useEffect(() => {
        if (!isOpen) return;

        const handleScrollOrResize = () => {
            window.requestAnimationFrame(updateTargetPosition);
        };

        window.addEventListener('resize', handleScrollOrResize);
        window.addEventListener('scroll', handleScrollOrResize, true);

        return () => {
            window.removeEventListener('resize', handleScrollOrResize);
            window.removeEventListener('scroll', handleScrollOrResize, true);
        };
    }, [isOpen, updateTargetPosition]);

    // Keyboard navigation (Escape, ArrowRight, ArrowLeft)
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            } else if (e.key === 'ArrowRight') {
                if (currentStepIndex < steps.length - 1) {
                    setCurrentStepIndex((prev) => prev + 1);
                } else {
                    onClose();
                }
            } else if (e.key === 'ArrowLeft') {
                if (currentStepIndex > 0) {
                    setCurrentStepIndex((prev) => prev - 1);
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, currentStepIndex, steps.length, onClose]);

    if (!isOpen || !step) return null;

    const isFirstStep = currentStepIndex === 0;
    const isLastStep = currentStepIndex === steps.length - 1;
    const progressPercent = Math.round(((currentStepIndex + 1) / steps.length) * 100);

    return (
        <div className="fixed inset-0 z-[9990] overflow-hidden select-none font-['Inter_Tight',sans-serif]">
            {/* SVG Mask Spotlight Cutout */}
            <svg className="fixed inset-0 w-full h-full pointer-events-none z-[9991]">
                <defs>
                    <mask id="tour-spotlight-mask">
                        {/* White rectangle covers entire viewport (transparent cutout allows through) */}
                        <rect x="0" y="0" width="100%" height="100%" fill="white" />
                        {targetRect && isTargetVisible && (
                            /* Black rectangle cuts out transparent hole over target */
                            <rect
                                x={targetRect.left}
                                y={targetRect.top}
                                width={targetRect.width}
                                height={targetRect.height}
                                rx="6"
                                ry="6"
                                fill="black"
                            />
                        )}
                    </mask>
                </defs>
                {/* Darkened overlay using the mask */}
                <rect
                    x="0"
                    y="0"
                    width="100%"
                    height="100%"
                    fill="rgba(10, 20, 16, 0.68)"
                    mask="url(#tour-spotlight-mask)"
                    className="pointer-events-auto cursor-pointer"
                    onClick={onClose}
                />
            </svg>

            {/* Glowing Spotlight Ring around target */}
            {targetRect && isTargetVisible && (
                <>
                    <div
                        style={{
                            position: 'fixed',
                            left: targetRect.left,
                            top: targetRect.top,
                            width: targetRect.width,
                            height: targetRect.height,
                            borderRadius: '10px',
                        }}
                        className="pointer-events-none z-[9992] border-2 border-primary ring-4 ring-primary/25 shadow-[0_0_20px_rgba(37,99,235,0.35)] transition-all duration-300 ease-out"
                    />

                    {/* Animated Pulsing Beacon Marker */}
                    <div
                        style={{
                            position: 'fixed',
                            left: targetRect.left - 5,
                            top: targetRect.top - 5,
                        }}
                        className="pointer-events-none z-[9993] flex h-4 w-4"
                    >
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                        <span className="relative inline-flex rounded-full h-4 w-4 bg-primary border-2 border-background shadow-xs" />
                    </div>
                </>
            )}

            {/* Floating Popover Tooltip Card */}
            <div
                ref={popoverRef}
                style={{
                    position: 'fixed',
                    top: popoverPos.top,
                    left: popoverPos.left,
                    width: '360px',
                    maxWidth: 'calc(100vw - 32px)',
                }}
                className="z-[9995] bg-card text-card-foreground rounded-2xl border border-border shadow-2xl flex flex-col overflow-hidden transition-all duration-200 ease-out animate-in fade-in zoom-in-95"
            >
                {/* Top Progress Strip */}
                <div className="h-0.5 w-full bg-muted overflow-hidden">
                    <div
                        className="h-full bg-primary transition-all duration-300 ease-out"
                        style={{ width: `${progressPercent}%` }}
                    />
                </div>

                {/* Popover Header */}
                <div className="px-4 pt-3 pb-2.5 flex items-center justify-between border-b border-border/50">
                    <div className="flex items-center gap-2 min-w-0">
                        <div className="w-5 h-5 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <Compass className="w-3 h-3" />
                        </div>
                        <span className="text-xs font-medium text-muted-foreground truncate">
                            {tourTitle}
                        </span>
                    </div>

                    <button
                        onClick={onClose}
                        className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-muted transition-colors -mr-1"
                        title="Close tour (Esc)"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>

                {/* Popover Body */}
                <div className="p-4 space-y-2">
                    {step.badge && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                            {step.badge}
                        </span>
                    )}
                    <h3 className="text-sm font-semibold text-foreground tracking-tight leading-snug">
                        {step.title}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed font-normal">
                        {step.content}
                    </p>
                    {step.tip && (
                        <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-amber-500/[0.08] dark:bg-amber-400/[0.08] border border-amber-500/20 px-3 py-2 text-[11px] leading-relaxed text-foreground/90">
                            <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                            <span>{step.tip}</span>
                        </div>
                    )}
                </div>

                {/* Popover Footer with Actions */}
                <div className="px-4 py-3 bg-muted/30 border-t border-border/50 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-muted-foreground tabular-nums">
                            {currentStepIndex + 1} of {steps.length}
                        </span>
                        {steps.length > 1 && steps.length <= 8 && (
                            <div className="hidden sm:flex items-center gap-1" aria-hidden="true">
                                {steps.map((s, idx) => (
                                    <span
                                        key={`${s.target}-${idx}`}
                                        className={`h-1.5 rounded-full transition-all duration-200 ${
                                            idx === currentStepIndex
                                                ? 'w-3.5 bg-primary'
                                                : idx < currentStepIndex
                                                ? 'w-1.5 bg-primary/45'
                                                : 'w-1.5 bg-border'
                                        }`}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-1.5">
                        <button
                            onClick={onClose}
                            className="text-xs font-medium text-muted-foreground hover:text-foreground px-2 py-1 transition-colors mr-1"
                        >
                            Skip
                        </button>

                        {!isFirstStep && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentStepIndex((prev) => Math.max(0, prev - 1))}
                                className="h-7 px-2.5 text-xs font-medium rounded-lg border-border bg-card hover:bg-muted text-foreground"
                            >
                                <ChevronLeft className="w-3 h-3 mr-0.5" />
                                Back
                            </Button>
                        )}

                        {isLastStep ? (
                            <Button
                                size="sm"
                                onClick={onClose}
                                className="h-7 px-3 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg shadow-xs"
                            >
                                <Check className="w-3 h-3 mr-1" />
                                Done
                            </Button>
                        ) : (
                            <Button
                                size="sm"
                                onClick={() => setCurrentStepIndex((prev) => Math.min(steps.length - 1, prev + 1))}
                                className="h-7 px-3 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg shadow-xs"
                            >
                                Next
                                <ChevronRight className="w-3 h-3 ml-0.5" />
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

