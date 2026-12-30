import type { HTMLAttributes, Ref } from 'react';
import { cx } from '@/Components/boardui/utils/cx';

/**
 * Token-driven surface card built on Board UI semantic colors.
 * Board UI does not ship a Card primitive yet, so this is the single
 * app-level card surface used across all pages.
 */
export interface BoardCardProps extends HTMLAttributes<HTMLDivElement> {
    ref?: Ref<HTMLDivElement>;
}

export function BoardCard({ className, ref, ...props }: BoardCardProps) {
    return (
        <div
            ref={ref}
            className={cx(
                'rounded-2xl border border-border-table bg-background-primary-default text-text-primary shadow-card transition-colors',
                className,
            )}
            {...props}
        />
    );
}

export function BoardCardHeader({ className, ref, ...props }: BoardCardProps) {
    return (
        <div
            ref={ref}
            className={cx('flex flex-col space-y-1.5 border-b border-border-table/70 p-5', className)}
            {...props}
        />
    );
}

export interface BoardCardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
    ref?: Ref<HTMLHeadingElement>;
}

export function BoardCardTitle({ className, ref, ...props }: BoardCardTitleProps) {
    return (
        <h3
            ref={ref}
            className={cx('text-title-3-semibold leading-tight tracking-tight text-text-primary', className)}
            {...props}
        />
    );
}

export interface BoardCardDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
    ref?: Ref<HTMLParagraphElement>;
}

export function BoardCardDescription({ className, ref, ...props }: BoardCardDescriptionProps) {
    return <p ref={ref} className={cx('text-body-2-regular text-text-secondary', className)} {...props} />;
}

export function BoardCardContent({ className, ref, ...props }: BoardCardProps) {
    return <div ref={ref} className={cx('p-5 pt-0', className)} {...props} />;
}

export function BoardCardFooter({ className, ref, ...props }: BoardCardProps) {
    return <div ref={ref} className={cx('flex items-center p-5 pt-0', className)} {...props} />;
}
