import React from 'react';

interface EmptyStateVisualProps {
    src: string;
    alt: string;
    title?: string;
    description: string;
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

const SIZE_CLASSES: Record<NonNullable<EmptyStateVisualProps['size']>, string> = {
    sm: 'h-24 w-auto',
    md: 'h-28 sm:h-32 w-auto',
    lg: 'h-32 sm:h-36 w-auto',
};

/**
 * Centered transparent 3D studio illustration for empty states across light and dark themes.
 */
export default function EmptyStateVisual({
    src,
    alt,
    title,
    description,
    size = 'md',
    className = '',
}: EmptyStateVisualProps) {
    return (
        <div
            className={`flex flex-col items-center justify-center text-center px-4 ${className}`}
        >
            <img
                src={src}
                alt={alt}
                loading="lazy"
                className={`${SIZE_CLASSES[size]} object-contain mx-auto mb-3 select-none drop-shadow-[0_10px_18px_rgba(15,23,42,0.12)] dark:drop-shadow-[0_12px_22px_rgba(0,0,0,0.45)]`}
            />
            {title && (
                <h3 className="text-base font-semibold tracking-tight text-foreground">
                    {title}
                </h3>
            )}
            <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                {description}
            </p>
        </div>
    );
}
