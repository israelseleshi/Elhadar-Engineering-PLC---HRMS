import * as React from 'react';
import * as RechartsPrimitive from 'recharts';
import { cx } from '@/Components/boardui/utils/cx';

/**
 * Board UI chart primitives — keeps Recharts as the rendering engine while
 * adopting Board UI semantic tokens for surfaces, text, tooltips and legends.
 * API mirrors the previous shadcn chart helpers so existing dashboards migrate
 * by import swap.
 */

const THEMES = { light: '', dark: '.dark' } as const;

export type ChartConfig = {
    [k in string]: {
        label?: React.ReactNode;
        icon?: React.ComponentType;
    } & ({ color?: string; theme?: never } | { color?: never; theme: Record<keyof typeof THEMES, string> });
};

interface ChartContextProps {
    config: ChartConfig;
}

const ChartContext = React.createContext<ChartContextProps | null>(null);

export function useChart() {
    const context = React.useContext(ChartContext);
    if (!context) {
        throw new Error('useChart must be used within a <ChartContainer />');
    }
    return context;
}

export const ChartContainer = React.forwardRef<
    HTMLDivElement,
    React.ComponentProps<'div'> & {
        config: ChartConfig;
        children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>['children'];
    }
>(({ id, className, children, config, ...props }, ref) => {
    const uniqueId = React.useId();
    const chartId = `chart-${id || uniqueId.replace(/:/g, '')}`;

    return (
        <ChartContext.Provider value={{ config }}>
            <div
                data-chart={chartId}
                ref={ref}
                className={cx(
                    'flex aspect-video justify-center text-caption-1-regular',
                    '[&_.recharts-cartesian-axis-tick_text]:fill-text-tertiary',
                    "[&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border-table/60",
                    '[&_.recharts-curve.recharts-tooltip-cursor]:stroke-border-table',
                    "[&_.recharts-dot[stroke='#fff']]:stroke-transparent",
                    '[&_.recharts-layer]:outline-none [&_.recharts-surface]:outline-none',
                    "[&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border-table",
                    '[&_.recharts-radial-bar-background-sector]:fill-muted',
                    '[&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted/20',
                    "[&_.recharts-reference-line_[stroke='#ccc']]:stroke-border-table",
                    "[&_.recharts-sector[stroke='#fff']]:stroke-transparent",
                    '[&_.recharts-sector]:outline-none',
                    className,
                )}
                {...props}
            >
                <ChartStyle id={chartId} config={config} />
                <RechartsPrimitive.ResponsiveContainer>{children}</RechartsPrimitive.ResponsiveContainer>
            </div>
        </ChartContext.Provider>
    );
});
ChartContainer.displayName = 'BoardChartContainer';

export const ChartStyle = ({ id, config }: { id: string; config: ChartConfig }) => {
    const colorConfig = Object.entries(config).filter(([, item]) => item.theme || item.color);
    if (!colorConfig.length) return null;

    return (
        <style
            dangerouslySetInnerHTML={{
                __html: Object.entries(THEMES)
                    .map(
                        ([theme, prefix]) => `
${prefix} [data-chart=${id}] {
${colorConfig
    .map(([key, itemConfig]) => {
        const color = itemConfig.theme?.[theme as keyof typeof itemConfig.theme] || itemConfig.color;
        return color ? `  --color-${key}: ${color};` : null;
    })
    .filter(Boolean)
    .join('\n')}
}
`,
                    )
                    .join('\n'),
            }}
        />
    );
};

export const ChartTooltip = RechartsPrimitive.Tooltip;

export interface TooltipPayloadItem {
    name?: string;
    value?: unknown;
    dataKey?: string | number;
    color?: string;
    payload?: Record<string, unknown>;
    fill?: string;
}

export interface ChartTooltipContentProps extends React.ComponentProps<'div'> {
    active?: boolean;
    payload?: TooltipPayloadItem[];
    label?: string | number | null;
    hideLabel?: boolean;
    hideIndicator?: boolean;
    indicator?: 'line' | 'dot' | 'dashed';
    nameKey?: string;
    labelKey?: string;
    formatter?: (
        value: unknown,
        name: unknown,
        item: TooltipPayloadItem,
        index: number,
        payload: Record<string, unknown> | undefined,
    ) => React.ReactNode;
    labelFormatter?: (label: unknown, payload: TooltipPayloadItem[]) => React.ReactNode;
    labelClassName?: string;
    color?: string;
}

export const ChartTooltipContent = React.forwardRef<HTMLDivElement, ChartTooltipContentProps>(
    (
        {
            active,
            payload,
            className,
            indicator = 'dot',
            hideLabel = false,
            hideIndicator = false,
            label,
            labelFormatter,
            labelClassName,
            formatter,
            color,
            nameKey,
            labelKey,
        },
        ref,
    ) => {
        const { config } = useChart();

        const tooltipLabel = React.useMemo(() => {
            if (hideLabel || !payload?.length) return null;
            const [item] = payload;
            const key = `${labelKey || item?.dataKey || item?.name || 'value'}`;
            const itemConfig = getPayloadConfigFromPayload(config, item, key);
            const value =
                !labelKey && typeof label === 'string'
                    ? config[label]?.label || label
                    : itemConfig?.label;

            if (labelFormatter) {
                return (
                    <div className={cx('text-body-2-medium text-text-primary', labelClassName)}>
                        {labelFormatter(value, payload)}
                    </div>
                );
            }
            if (!value) return null;
            return <div className={cx('text-body-2-medium text-text-primary', labelClassName)}>{value}</div>;
        }, [label, labelFormatter, payload, hideLabel, labelClassName, config, labelKey]);

        if (!active || !payload?.length) return null;

        const nestLabel = payload.length === 1 && indicator !== 'dot';

        return (
            <div
                ref={ref}
                className={cx(
                    'grid min-w-[9rem] items-start gap-1.5 rounded-xl border border-border-button-default bg-background-primary-default px-3 py-2 text-caption-1-regular text-text-primary shadow-dropdown',
                    className,
                )}
            >
                {!nestLabel ? tooltipLabel : null}
                <div className="grid gap-1.5">
                    {payload.map((item, index) => {
                        const key = `${nameKey || item.name || item.dataKey || 'value'}`;
                        const itemConfig = getPayloadConfigFromPayload(config, item, key);
                        const indicatorColor = color || item.payload?.fill || item.color;

                        return (
                            <div
                                key={item.dataKey ?? index}
                                className={cx(
                                    'flex w-full flex-wrap items-stretch gap-2 [&>svg]:size-2.5 [&>svg]:text-text-tertiary',
                                    indicator === 'dot' && 'items-center',
                                )}
                            >
                                {formatter && item?.value !== undefined && item.name ? (
                                    formatter(item.value, item.name, item, index, item.payload)
                                ) : (
                                    <>
                                        {itemConfig?.icon ? (
                                            <itemConfig.icon />
                                        ) : (
                                            !hideIndicator && (
                                                <div
                                                    className={cx(
                                                        'shrink-0 rounded-[2px] border-[var(--color-border)] bg-[var(--color-bg)]',
                                                        indicator === 'dot' && 'size-2.5',
                                                        indicator === 'line' && 'w-1',
                                                        indicator === 'dashed' && 'w-0 border-[1.5px] border-dashed bg-transparent',
                                                        nestLabel && indicator === 'dashed' && 'my-0.5',
                                                    )}
                                                    style={
                                                        {
                                                            '--color-bg': indicatorColor,
                                                            '--color-border': indicatorColor,
                                                        } as React.CSSProperties
                                                    }
                                                />
                                            )
                                        )}
                                        <div
                                            className={cx(
                                                'flex flex-1 justify-between leading-none',
                                                nestLabel ? 'items-end' : 'items-center',
                                            )}
                                        >
                                            <div className="grid gap-1.5">
                                                {nestLabel ? tooltipLabel : null}
                                                <span className="text-text-secondary">
                                                    {itemConfig?.label || item.name}
                                                </span>
                                            </div>
                                            {item.value !== undefined && (
                                                <span className="ml-2 font-mono font-medium tabular-nums text-text-primary">
                                                    {typeof item.value === 'number'
                                                        ? item.value.toLocaleString()
                                                        : String(item.value)}
                                                </span>
                                            )}
                                        </div>
                                    </>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    },
);
ChartTooltipContent.displayName = 'BoardChartTooltip';

export const ChartLegend = RechartsPrimitive.Legend;

export interface ChartLegendContentProps extends React.ComponentProps<'div'> {
    payload?: Array<{ value?: string; dataKey?: string | number; color?: string }>;
    verticalAlign?: 'top' | 'bottom' | 'middle';
    hideIcon?: boolean;
    nameKey?: string;
}

export const ChartLegendContent = React.forwardRef<HTMLDivElement, ChartLegendContentProps>(
    ({ className, hideIcon = false, payload, verticalAlign = 'bottom', nameKey }, ref) => {
        const { config } = useChart();
        if (!payload?.length) return null;

        return (
            <div
                ref={ref}
                className={cx(
                    'flex items-center justify-center gap-4',
                    verticalAlign === 'top' ? 'pb-3' : 'pt-3',
                    className,
                )}
            >
                {payload.map((item) => {
                    const key = `${nameKey || item.dataKey || 'value'}`;
                    const itemConfig = getPayloadConfigFromPayload(config, item, key);
                    return (
                        <div key={item.value} className="flex items-center gap-1.5 text-caption-1-regular text-text-secondary">
                            {itemConfig?.icon && !hideIcon ? (
                                <itemConfig.icon />
                            ) : (
                                <div
                                    className="size-2 shrink-0 rounded-[2px]"
                                    style={{ backgroundColor: item.color }}
                                />
                            )}
                            {itemConfig?.label}
                        </div>
                    );
                })}
            </div>
        );
    },
);
ChartLegendContent.displayName = 'BoardChartLegend';

function getPayloadConfigFromPayload(config: ChartConfig, payload: unknown, key: string) {
    if (typeof payload !== 'object' || payload === null) return undefined;
    const payloadPayload =
        'payload' in payload && typeof payload.payload === 'object' && payload.payload !== null
            ? (payload.payload as Record<string, unknown>)
            : undefined;

    let configLabelKey: string = key;
    if (key in payload && typeof (payload as Record<string, unknown>)[key] === 'string') {
        configLabelKey = (payload as Record<string, string>)[key];
    } else if (payloadPayload && key in payloadPayload && typeof payloadPayload[key] === 'string') {
        configLabelKey = payloadPayload[key] as string;
    }

    return configLabelKey in config ? config[configLabelKey] : config[key];
}
