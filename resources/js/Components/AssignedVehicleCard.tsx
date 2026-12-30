import React from 'react';
import {
    RiCarLine,
    RiMapPinLine,
    RiShieldCheckLine,
    RiToolsLine,
} from '@remixicon/react';

interface AssignedVehicleCardProps {
    plateNumber?: string | null;
    position?: string | null;
    departmentName?: string | null;
    workPlace?: string | null;
    contractType?: string | null;
}

interface VehicleVisualConfig {
    imageSrc: string;
    unitClass: string;
    categoryLabel: string;
}

function resolveVehicleVisual(
    position?: string | null,
    departmentName?: string | null
): VehicleVisualConfig {
    const context = `${position ?? ''} ${departmentName ?? ''}`.toLowerCase();

    if (
        /\b(excavator|loader|grader|dozer|roller|crane|mixer|dump\s*truck|plant|machinery|heavy|equipment\s*operator)\b/.test(
            context
        )
    ) {
        return {
            imageSrc: '/images/illustrations/fleet-excavator.png',
            unitClass: 'Heavy Machinery',
            categoryLabel: 'P&ED Equipment Fleet',
        };
    }

    if (
        /\b(van|shuttle|bus|minibus|general\s*service|courier|logistics\s*driver)\b/.test(
            context
        )
    ) {
        return {
            imageSrc: '/images/illustrations/fleet-van.png',
            unitClass: 'Service & Shuttle',
            categoryLabel: 'Operations Crew Fleet',
        };
    }

    return {
        imageSrc: '/images/illustrations/fleet-pickup.png',
        unitClass: '4×4 Field Pickup',
        categoryLabel: 'Mobilization Fleet',
    };
}

/**
 * Compact vehicle mobilization card with transparent 3D fleet cutout
 * designed for both light and dark surfaces.
 */
export default function AssignedVehicleCard({
    plateNumber,
    position,
    departmentName,
    workPlace,
    contractType,
}: AssignedVehicleCardProps) {
    const hasVehicle = Boolean(plateNumber && plateNumber.trim().length > 0);
    const visual = resolveVehicleVisual(position, departmentName);

    return (
        <div className="mt-4 rounded-xl border border-border/70 bg-muted/25 dark:bg-muted/20 p-4 sm:p-5 transition-colors hover:border-primary/35 overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                {/* Left: Plate Identity & Mobilization Specs */}
                <div className="md:col-span-7 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                <RiCarLine className="w-3.5 h-3.5 text-primary" />
                                {visual.categoryLabel}
                            </span>
                            <div className="mt-1 flex items-center gap-2.5 flex-wrap">
                                <span
                                    className={`font-mono text-lg sm:text-xl font-bold tracking-tight ${
                                        hasVehicle
                                            ? 'text-primary'
                                            : 'text-muted-foreground'
                                    }`}
                                >
                                    {hasVehicle ? plateNumber : 'None on file'}
                                </span>
                                <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                                        hasVehicle
                                            ? 'bg-primary/10 text-primary border-primary/25'
                                            : 'bg-muted text-muted-foreground border-border'
                                    }`}
                                >
                                    <RiShieldCheckLine className="w-3 h-3" />
                                    {hasVehicle ? 'Assigned Unit' : 'Unassigned'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                        <div className="rounded-lg bg-card border border-border/60 px-3 py-2">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">
                                Unit Class
                            </span>
                            <span className="text-xs font-semibold text-foreground mt-0.5 flex items-center gap-1 truncate">
                                <RiToolsLine className="w-3 h-3 text-primary shrink-0" />
                                <span className="truncate">{visual.unitClass}</span>
                            </span>
                        </div>
                        <div className="rounded-lg bg-card border border-border/60 px-3 py-2">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">
                                Station
                            </span>
                            <span className="text-xs font-semibold text-foreground mt-0.5 flex items-center gap-1 truncate">
                                <RiMapPinLine className="w-3 h-3 text-primary shrink-0" />
                                <span className="truncate">{workPlace || 'Head Office'}</span>
                            </span>
                        </div>
                        <div className="rounded-lg bg-card border border-border/60 px-3 py-2 col-span-2 sm:col-span-1">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">
                                Assignment
                            </span>
                            <span className="text-xs font-semibold text-foreground mt-0.5 block truncate">
                                {contractType || 'Active'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Right: Transparent 3D Fleet Render */}
                <div className="md:col-span-5 flex items-center justify-center md:justify-end">
                    <img
                        src={visual.imageSrc}
                        alt={
                            hasVehicle
                                ? `${visual.unitClass} (${plateNumber})`
                                : visual.unitClass
                        }
                        loading="lazy"
                        className={`h-28 sm:h-32 w-auto object-contain select-none transition-transform duration-300 hover:scale-[1.03] drop-shadow-[0_10px_18px_rgba(15,23,42,0.14)] dark:drop-shadow-[0_12px_22px_rgba(0,0,0,0.5)] ${
                            hasVehicle ? 'opacity-100' : 'opacity-45 grayscale-[35%]'
                        }`}
                    />
                </div>
            </div>
        </div>
    );
}
