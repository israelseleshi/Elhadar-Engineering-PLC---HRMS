import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { RiMoonLine, RiSunLine } from '@remixicon/react';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { cx } from '@/Components/boardui/utils/cx';

export interface ThemeToggleProps {
    className?: string;
    appearance?: 'light' | 'dark';
    /** Retained for backwards compatibility; Board UI buttons use their own motion tokens. */
    variant?: 'circle' | 'circle-blur' | 'gif' | 'polygon' | 'diamond' | 'square' | 'triangle' | 'hexagon';
    /** Retained for backwards compatibility. */
    duration?: number;
    /** Retained for backwards compatibility. */
    fromCenter?: boolean;
}

export function ThemeToggle({ className, appearance = 'light' }: ThemeToggleProps) {
    const { theme, setTheme, resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const onDark = appearance === 'dark';

    if (!mounted) {
        return (
            <div
                className={cx(
                    'inline-flex h-9 w-9 items-center justify-center rounded-full border p-0 shadow-sm backdrop-blur-xl',
                    onDark
                        ? 'border-white/20 bg-white/10 text-white'
                        : 'border-border/70 bg-background/80 text-muted-foreground',
                    className,
                )}
                aria-hidden
            >
                <div className="h-4 w-4 animate-pulse rounded-full bg-muted-foreground/30" />
            </div>
        );
    }

    const currentTheme = (resolvedTheme === 'dark' || theme === 'dark' ? 'dark' : 'light') as 'light' | 'dark';
    const nextLabel = `Switch to ${currentTheme === 'dark' ? 'light' : 'dark'} mode`;

    return (
        <Button
            type="button"
            variant="ghost"
            size="medium"
            iconOnly
            leadingIcon={currentTheme === 'dark' ? RiSunLine : RiMoonLine}
            onClick={() => setTheme(currentTheme === 'dark' ? 'light' : 'dark')}
            aria-label={nextLabel}
            title={nextLabel}
            className={cx(
                'size-9 rounded-full border p-0 shadow-sm backdrop-blur-xl active:scale-95',
                onDark
                    ? 'border-white/20 bg-white/10 text-white/90 hover:bg-white/20 hover:text-white'
                    : 'border-border/70 bg-background/80 text-muted-foreground hover:bg-accent hover:text-foreground',
                className,
            )}
        />
    );
}

export default ThemeToggle;
