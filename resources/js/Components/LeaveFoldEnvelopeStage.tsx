import { motion } from 'motion/react';
import {
    RiCheckboxCircleLine,
    RiPlaneLine,
    RiShieldCheckLine,
    RiSparkling2Line,
} from '@remixicon/react';

export type EnvelopeDispatchPhase = 'idle' | 'folding' | 'sealing' | 'flying';

export interface LeaveDispatchSnapshot {
    leaveType: string;
    days: string;
    recipient: string;
    dateRange: string;
    employeeName?: string;
}

interface LeaveFoldEnvelopeStageProps {
    phase: Exclude<EnvelopeDispatchPhase, 'idle'>;
    snapshot: LeaveDispatchSnapshot;
}

export default function LeaveFoldEnvelopeStage({ phase, snapshot }: LeaveFoldEnvelopeStageProps) {
    const isFolding = phase === 'folding';
    const isSealing = phase === 'sealing';
    const isFlying = phase === 'flying';

    const statusCopy = isFolding
        ? 'Folding Leave Application Sheet...'
        : isSealing
          ? 'Sealing Official HR Dispatch...'
          : 'Flying to Approval Queue...';

    const subCopy = isFolding
        ? 'Compressing statutory schedule, relief handover & documentation'
        : isSealing
          ? `Addressing dispatch packet to ${snapshot.recipient}`
          : 'Logging entry into your official Ethiopian Labour ledger';

    return (
        <div className="relative min-h-[470px] flex flex-col items-center justify-center px-6 py-12 overflow-hidden bg-gradient-to-b from-slate-50/90 via-blue-50/40 to-white dark:from-[#0a1224] dark:via-[#08152e] dark:to-[#070d1b] rounded-2xl border border-border/80">
            {/* Subtle Technical Dot Backdrop */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.35] dark:opacity-[0.18]"
                style={{
                    backgroundImage: 'radial-gradient(#0066cc 1px, transparent 1px)',
                    backgroundSize: '22px 22px',
                }}
            />

            {/* Ambient Cobalt Launch Glow */}
            <motion.div
                aria-hidden="true"
                animate={{
                    scale: isFlying ? [1, 1.35, 0.8] : [0.95, 1.08, 0.98],
                    opacity: isFlying ? [0.45, 0.7, 0] : [0.25, 0.45, 0.25],
                }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
                className="pointer-events-none absolute w-[420px] h-[240px] rounded-full bg-[#0066cc]/20 blur-3xl"
            />

            {/* Dashed Flight Trajectory Arc (Visible on Sealing -> Flying) */}
            <svg
                aria-hidden="true"
                viewBox="0 0 600 260"
                className="pointer-events-none absolute inset-0 w-full h-full max-w-2xl mx-auto"
                fill="none"
            >
                <motion.path
                    d="M 290 155 Q 420 115 565 18"
                    stroke="#0066cc"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray="7 8"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={
                        isFlying
                            ? { pathLength: 1, opacity: [0, 0.85, 0.25] }
                            : { pathLength: 0, opacity: 0 }
                    }
                    transition={{ duration: 0.65, ease: 'easeOut' }}
                />
            </svg>

            {/* 3D Perspective Envelope Stage */}
            <div className="relative z-10 w-full max-w-[390px]" style={{ perspective: '1400px' }}>
                <motion.div
                    initial={{ scale: 1.12, y: 26, rotateX: 16, opacity: 0.75 }}
                    animate={
                        isFolding
                            ? {
                                  scale: 1,
                                  y: 0,
                                  x: 0,
                                  rotateX: 8,
                                  rotateZ: 0,
                                  opacity: 1,
                              }
                            : isSealing
                              ? {
                                    scale: [1, 0.97, 1],
                                    y: [0, 4, 0],
                                    x: 0,
                                    rotateX: 4,
                                    rotateZ: -1.5,
                                    opacity: 1,
                                }
                              : {
                                    x: [0, -14, 380],
                                    y: [0, 14, -220],
                                    scale: [1, 0.94, 0.26],
                                    rotateX: [4, 18, 28],
                                    rotateZ: [-1.5, 4, -20],
                                    opacity: [1, 1, 0],
                                }
                    }
                    transition={
                        isFlying
                            ? {
                                  duration: 0.82,
                                  times: [0, 0.22, 1],
                                  ease: [0.22, 1, 0.36, 1],
                              }
                            : {
                                  duration: 0.48,
                                  ease: [0.16, 1, 0.3, 1],
                              }
                    }
                    style={{ transformStyle: 'preserve-3d' }}
                    className="relative w-full h-[238px]"
                >
                    {/* 1. Envelope Back Interior Cavity */}
                    <div
                        className="absolute inset-0 rounded-2xl border border-[#1b7ae6]/50 shadow-[0_24px_60px_rgba(0,102,204,0.28)] overflow-hidden"
                        style={{
                            background: 'linear-gradient(145deg, #0b3270 0%, #051b42 100%)',
                        }}
                    >
                        {/* Subtle Airmail Stripe Border */}
                        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-[#0066cc] to-amber-400 opacity-85" />
                    </div>

                    {/* 2. Folding Application Document Sheet Inside */}
                    <motion.div
                        initial={{ y: -56, scaleY: 1.05, opacity: 1 }}
                        animate={
                            isFolding
                                ? { y: 12, scaleY: 0.84, opacity: 0.96 }
                                : { y: 34, scaleY: 0.72, opacity: 0.88 }
                        }
                        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-x-4 top-3 h-[178px] rounded-xl bg-white dark:bg-slate-900 border border-blue-200/80 dark:border-slate-700 shadow-lg p-4 origin-bottom overflow-hidden"
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                            <div className="flex items-center gap-2">
                                <span className="inline-flex h-5 px-2 items-center rounded-full bg-[#0066cc]/10 text-[#0066cc] dark:text-sky-300 text-[10px] font-bold uppercase tracking-wider">
                                    {snapshot.leaveType} Leave
                                </span>
                                <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400">
                                    {snapshot.days} {Number(snapshot.days) === 1 ? 'Day' : 'Days'}
                                </span>
                            </div>
                            <span className="text-[10px] font-mono text-slate-400">DISPATCH MEMO</span>
                        </div>

                        <div className="mt-2.5 space-y-1.5">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                To: {snapshot.recipient}
                            </p>
                            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                                Schedule: {snapshot.dateRange}
                            </p>
                            <div className="pt-2 flex gap-1.5">
                                <span className="h-1.5 w-20 rounded-full bg-slate-200 dark:bg-slate-700" />
                                <span className="h-1.5 w-12 rounded-full bg-[#0066cc]/35" />
                            </div>
                        </div>
                    </motion.div>

                    {/* 3. Folding Left Wing */}
                    <motion.div
                        initial={{ rotateY: -105, opacity: 0.25 }}
                        animate={{ rotateY: 0, opacity: 1 }}
                        transition={{ duration: 0.38, ease: 'easeOut' }}
                        style={{
                            transformOrigin: 'left center',
                            clipPath: 'polygon(0 10%, 54% 55%, 0 100%)',
                            background: 'linear-gradient(135deg, #1b7ae6 0%, #0058b8 100%)',
                        }}
                        className="absolute inset-0 rounded-bl-2xl pointer-events-none"
                    />

                    {/* 4. Folding Right Wing */}
                    <motion.div
                        initial={{ rotateY: 105, opacity: 0.25 }}
                        animate={{ rotateY: 0, opacity: 1 }}
                        transition={{ duration: 0.38, ease: 'easeOut', delay: 0.04 }}
                        style={{
                            transformOrigin: 'right center',
                            clipPath: 'polygon(100% 10%, 46% 55%, 100% 100%)',
                            background: 'linear-gradient(225deg, #156cd6 0%, #072c6b 100%)',
                        }}
                        className="absolute inset-0 rounded-br-2xl pointer-events-none"
                    />

                    {/* 5. Bottom Pocket Flap Folding Up */}
                    <motion.div
                        initial={{ rotateX: 95, opacity: 0.3 }}
                        animate={{ rotateX: 0, opacity: 1 }}
                        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1], delay: 0.08 }}
                        style={{
                            transformOrigin: 'bottom center',
                            clipPath: 'polygon(0 100%, 50% 42%, 100% 100%)',
                            background:
                                'linear-gradient(180deg, rgba(56,189,248,0.45) 0%, #0066cc 36%, #072459 100%)',
                        }}
                        className="absolute inset-0 rounded-b-2xl border-b border-white/25 pointer-events-none"
                    />

                    {/* Front Address Plate (Shown cleanly on Envelope Front Pocket) */}
                    <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: isFolding ? 0 : 1, y: isFolding ? 8 : 0 }}
                        transition={{ duration: 0.25 }}
                        className="absolute inset-x-6 bottom-3.5 flex items-center justify-between text-[10px] text-blue-100/90 font-mono pointer-events-none"
                    >
                        <span className="truncate max-w-[175px]">FROM: {snapshot.employeeName || 'STAFF PORTAL'}</span>
                        <span className="uppercase tracking-wider text-sky-200 font-semibold">ELHADAR HRMS</span>
                    </motion.div>

                    {/* 6. Top Triangular Envelope Flap Closing Down in 3D */}
                    <motion.div
                        initial={{ rotateX: 165 }}
                        animate={{
                            rotateX: isFolding ? 165 : 0,
                        }}
                        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                        style={{
                            transformOrigin: 'top center',
                            transformStyle: 'preserve-3d',
                            clipPath: 'polygon(0 0, 100% 0, 50% 56%)',
                            background: 'linear-gradient(180deg, #2997ff 0%, #0066cc 75%, #073278 100%)',
                        }}
                        className="absolute inset-0 rounded-t-2xl border-t border-white/40 shadow-[0_10px_24px_rgba(3,17,43,0.32)] pointer-events-none"
                    />

                    {/* 7. Official Cobalt Dispatch Seal Stamp */}
                    <motion.div
                        initial={{ scale: 2.1, opacity: 0, rotate: -25 }}
                        animate={
                            isSealing || isFlying
                                ? { scale: 1, opacity: 1, rotate: 0 }
                                : { scale: 2.1, opacity: 0, rotate: -25 }
                        }
                        transition={{ type: 'spring', stiffness: 360, damping: 20, delay: 0.14 }}
                        className="absolute left-1/2 top-[51%] -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none"
                    >
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#38bdf8] via-[#0066cc] to-[#082459] ring-[3px] ring-white shadow-[0_10px_25px_rgba(0,102,204,0.55)] flex items-center justify-center text-white">
                            {isFlying ? (
                                <RiPlaneLine className="w-5 h-5 -rotate-12" />
                            ) : (
                                <RiShieldCheckLine className="w-5 h-5" />
                            )}
                        </div>
                    </motion.div>
                </motion.div>
            </div>

            {/* Live Stage Status Telemetry */}
            <motion.div
                key={phase}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="relative z-10 mt-7 text-center space-y-1.5"
            >
                <div className="inline-flex items-center gap-2 rounded-full bg-[#0066cc]/10 dark:bg-sky-500/15 border border-[#0066cc]/25 px-3.5 py-1 text-xs font-semibold text-[#0066cc] dark:text-sky-300">
                    {isFlying ? (
                        <RiCheckboxCircleLine className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                        <RiSparkling2Line className="w-3.5 h-3.5 animate-pulse" />
                    )}
                    <span>{statusCopy}</span>
                </div>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">{subCopy}</p>
            </motion.div>
        </div>
    );
}
