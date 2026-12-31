import { Link, router, usePage } from '@inertiajs/react';
import { PropsWithChildren, useState, useEffect } from 'react';
import {
    RiShieldCheckLine,
    RiLogoutBoxRLine,
    RiMenuLine,
    RiCloseLine,
    RiUserFollowLine,
    RiDashboardLine,
    RiMegaphoneLine,
    RiArrowRightSLine,
    RiDeleteBinLine,
    RiCalendarCheckLine,
    RiMessage3Line,
} from '@remixicon/react';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { ThemeToggle } from '@/Components/ThemeToggle';
import PageTourButton from '@/Components/PageTourButton';
import ApplicationLogo from '@/Components/ApplicationLogo';
import EmployeeAvatar from '@/Components/EmployeeAvatar';
import { formatEthPhone } from '@/lib/utils';
import { Toaster, toast } from '@/Components/board/toast';
import { PageProps } from '@/types';

interface Props { title?: string; subtitle?: string; }

export default function PortalLayout({ title, subtitle, children }: PropsWithChildren<Props>) {
    const { auth, flash } = usePage<PageProps>().props;
    const user = auth.user;
    const displayPhone = formatEthPhone(user?.phone) || user?.phone || user?.email;
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
        if (typeof window !== 'undefined') return localStorage.getItem('hrms_portal_sidebar_collapsed') === 'true';
        return false;
    });

    useEffect(() => {
        if (flash?.success) {
            const isDeletion = typeof flash.success === 'string' && /delet|remov/i.test(flash.success);
            if (isDeletion) {
                toast(flash.success, {
                    status: 'error',
                    icon: RiDeleteBinLine,
                });
            } else {
                toast.success(flash.success);
            }
        }
        if (flash?.error) toast.error(flash.error);
        if (flash?.warning) toast(flash.warning, { status: 'information' });
        if (flash?.info) toast.info(flash.info);
    }, [flash]);

    const toggleSidebar = () => {
        if (typeof window !== 'undefined' && window.innerWidth < 1024) setSidebarOpen(!sidebarOpen);
        else setSidebarCollapsed((prev) => { const next = !prev; if (typeof window !== 'undefined') localStorage.setItem('hrms_portal_sidebar_collapsed', String(next)); return next; });
    };

    const isCurrent = (name: string) => { try { return route().current(name); } catch { return false; } };
    const navItems = [
        {
            id: 'portal',
            name: 'My Self-Service',
            href: route('portal.profile'),
            routeName: 'portal.profile',
            icon: RiUserFollowLine,
            activeBg: 'bg-sky-600',
            squircle: 'bg-sky-600 text-white',
        },
        {
            id: 'leave',
            name: 'Request Leave',
            href: route('portal.leave.index'),
            routeName: 'portal.leave.*',
            icon: RiCalendarCheckLine,
            activeBg: 'bg-emerald-600',
            squircle: 'bg-emerald-600 text-white',
        },
        ...(user.can_approve_leave
            ? [
                  {
                      id: 'leave-requests',
                      name: 'Leave Requests',
                      href: route('portal.leave-requests.index'),
                      routeName: 'portal.leave-requests.*',
                      icon: RiCalendarCheckLine,
                      activeBg: 'bg-[#0066cc]',
                      squircle: 'bg-[#0066cc] text-white',
                      badge: user.pending_leave_approvals_count,
                  },
              ]
            : []),
        {
            id: 'announcements',
            name: 'Announcements',
            href: route('announcements.index'),
            routeName: 'announcements.*',
            icon: RiMegaphoneLine,
            activeBg: 'bg-amber-500',
            squircle: 'bg-amber-500 text-white',
        },
        {
            id: 'chat',
            name: 'Department Chat',
            href: route('chat.index'),
            routeName: 'chat.*',
            icon: RiMessage3Line,
            activeBg: 'bg-[#0066cc]',
            squircle: 'bg-[#0066cc] text-white',
        },
        ...(user.role !== 'Employee'
            ? [
                  {
                      id: 'dashboard',
                      name: 'HR Admin Console',
                      href: route('dashboard'),
                      routeName: 'dashboard',
                      icon: RiDashboardLine,
                      activeBg: 'bg-[#0066cc]',
                      squircle: 'bg-[#0066cc] text-white',
                  },
              ]
            : []),
    ];

    return (
        <div className="min-h-screen bg-background text-foreground font-sans flex flex-col">
            <header className="bg-[#1d1d1f] text-white px-3 sm:px-4 py-2 text-[11px] sm:text-xs flex flex-wrap justify-between items-center gap-x-3 gap-y-1 border-b border-black/20">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <span className="inline-flex items-center gap-1.5 font-medium text-white/90 truncate"><RiShieldCheckLine className="w-3.5 h-3.5 shrink-0 text-[#2997ff]" /> <span className="truncate">El-Hadar Engineering PLC</span></span>
                    <span className="hidden md:inline text-white/30">|</span>
                    <span className="hidden md:inline text-white/70">Employee Self-Service (ESS) Portal</span>
                </div>
                <span className="text-white/60 hidden sm:inline truncate max-w-[220px]">Active Session: {user.name}</span>
            </header>

            <div className="flex flex-1">
                {/* Desktop macOS System Settings Sidebar for Employee */}
                <aside
                    className={`hidden lg:flex flex-col bg-muted/20 dark:bg-sidebar border-r border-border shrink-0 transition-all duration-300 select-none ${
                        sidebarCollapsed ? 'w-20' : 'w-72'
                    }`}
                >
                    <div
                        className={`border-b border-border/70 flex items-center transition-all ${
                            sidebarCollapsed ? 'p-3.5 justify-center' : 'p-4 justify-between'
                        }`}
                    >
                        <Link href={route('portal.profile')} className="flex items-center gap-2.5 group overflow-hidden">
                            <ApplicationLogo className="w-8 h-8 shrink-0" />
                            {!sidebarCollapsed && (
                                <div className="overflow-hidden min-w-0">
                                    <h2 className="text-sm font-bold text-foreground tracking-tight leading-tight truncate">
                                        El-Hadar Engineering
                                    </h2>
                                    <p className="text-[11px] font-medium text-primary mt-0.5 truncate">
                                        Employee Self-Service
                                    </p>
                                </div>
                            )}
                        </Link>
                    </div>

                    <nav className="flex-1 p-3 space-y-4 overflow-y-auto no-scrollbar">
                        <div className="space-y-1.5">
                            {!sidebarCollapsed && (
                                <div className="px-2.5 pb-0.5 pt-1 text-[13px] font-semibold text-foreground/80 dark:text-muted-foreground tracking-tight select-none">
                                    Self-Service Portal
                                </div>
                            )}

                            <div
                                className={`bg-card/85 dark:bg-card backdrop-blur-md rounded-2xl border border-border/70 divide-y divide-border/50 overflow-hidden shadow-xs ${
                                    sidebarCollapsed ? 'p-1' : 'p-0.5'
                                }`}
                            >
                                {navItems.map((item) => {
                                    const active = isCurrent(item.routeName);
                                    const Icon = item.icon;

                                    return (
                                        <Link
                                            key={item.id}
                                            href={item.href}
                                            title={sidebarCollapsed ? item.name : undefined}
                                            className={`group flex items-center transition-all duration-150 ${
                                                sidebarCollapsed
                                                    ? 'justify-center w-11 h-10 mx-auto rounded-xl my-0.5'
                                                    : 'px-2.5 py-2 rounded-xl'
                                            } ${
                                                active
                                                    ? `${item.activeBg} !text-white font-semibold shadow-xs`
                                                    : 'hover:bg-black/5 dark:hover:bg-white/5 text-foreground'
                                            }`}
                                        >
                                            <div
                                                className={`relative w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-xs transition-transform group-hover:scale-105 ${
                                                    active
                                                        ? 'bg-white/20 text-white ring-1 ring-white/30'
                                                        : item.squircle
                                                }`}
                                            >
                                                <Icon className="w-4 h-4 text-white" />
                                                {sidebarCollapsed && typeof item.badge === 'number' && item.badge > 0 && (
                                                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#0066cc] ring-2 ring-background" />
                                                )}
                                            </div>

                                            {!sidebarCollapsed && (
                                                <div className="flex-1 flex items-center justify-between min-w-0 ml-2.5">
                                                    <span className={`text-[13px] truncate ${active ? '!text-white font-semibold' : 'text-foreground'}`}>
                                                        {item.name}
                                                    </span>
                                                    <div className="flex items-center gap-1.5 shrink-0">
                                                        {typeof item.badge === 'number' && item.badge > 0 && (
                                                            <span
                                                                className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full leading-none shadow-xs ${
                                                                    active
                                                                        ? 'bg-white text-[#0066cc]'
                                                                        : 'bg-[#0066cc] text-white'
                                                                }`}
                                                            >
                                                                {item.badge}
                                                            </span>
                                                        )}
                                                        <RiArrowRightSLine
                                                            className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                                                                active
                                                                    ? '!text-white'
                                                                    : 'text-muted-foreground/40'
                                                            }`}
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    </nav>

                    <div className="p-3 border-t border-border/70 bg-card/50">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 overflow-hidden">
                                <EmployeeAvatar name={user.name} src={(user as any).profile_photo_url} size="sm" />
                                {!sidebarCollapsed && (
                                    <div className="overflow-hidden min-w-0">
                                        <p className="text-xs font-semibold text-foreground truncate">{user.name}</p>
                                        <p className="text-[11px] text-muted-foreground truncate">{displayPhone}</p>
                                    </div>
                                )}
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="small"
                                iconOnly
                                leadingIcon={RiLogoutBoxRLine}
                                onClick={() => router.post(route('logout'))}
                                aria-label="Sign Out"
                                title="Sign Out"
                                className="rounded-lg text-muted-foreground hover:text-destructive"
                            />
                        </div>
                    </div>
                </aside>

                {sidebarOpen && (
                    <div className="fixed inset-0 z-50 lg:hidden flex">
                        <div className="fixed inset-0 bg-black/20 backdrop-blur-[2px]" onClick={() => setSidebarOpen(false)} />
                        <div className="relative flex flex-col w-[280px] max-w-xs bg-background/95 backdrop-blur-xl h-full shadow-apple z-10 border-r border-border p-4">
                            <div className="pb-4 border-b border-border flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                    <ApplicationLogo className="w-8 h-8 shrink-0" />
                                    <div>
                                        <h2 className="text-sm font-semibold text-foreground leading-tight">El-Hadar Engineering</h2>
                                        <p className="text-[10px] font-medium text-primary">Employee Self-Service</p>
                                    </div>
                                </div>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="small"
                                    iconOnly
                                    leadingIcon={RiCloseLine}
                                    onClick={() => setSidebarOpen(false)}
                                    aria-label="Close menu"
                                    className="rounded-lg"
                                />
                            </div>
                            <nav className="flex-1 mt-4 space-y-1 overflow-y-auto">
                                <div className="px-2 text-xs font-semibold text-foreground/80 dark:text-muted-foreground tracking-tight pb-1">Self-Service Portal</div>
                                {navItems.map((item) => {
                                    const active = isCurrent(item.routeName);
                                    const Icon = item.icon;
                                    return (
                                        <Link
                                            key={item.id}
                                            href={item.href}
                                            onClick={() => setSidebarOpen(false)}
                                            className={`flex items-center justify-between px-3 py-2 text-xs font-medium rounded-xl ${
                                                active
                                                    ? `${item.activeBg} !text-white font-semibold shadow-xs`
                                                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2.5">
                                                <Icon className={`w-4 h-4 ${active ? '!text-white' : ''}`} />
                                                <span className={active ? '!text-white font-semibold' : ''}>{item.name}</span>
                                            </div>
                                            {typeof item.badge === 'number' && item.badge > 0 && (
                                                <span
                                                    className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full leading-none shadow-xs ${
                                                        active
                                                            ? 'bg-white text-[#0066cc]'
                                                            : 'bg-[#0066cc] text-white'
                                                    }`}
                                                >
                                                    {item.badge}
                                                </span>
                                            )}
                                        </Link>
                                    );
                                })}
                            </nav>
                            <div className="pt-4 border-t border-border">
                                <div className="flex items-center gap-2.5 mb-3">
                                    <EmployeeAvatar name={user.name} src={(user as any).profile_photo_url} size="sm" />
                                    <div className="overflow-hidden">
                                        <p className="text-sm font-semibold text-foreground truncate leading-none">{user.name}</p>
                                        <p className="text-xs text-muted-foreground truncate mt-0.5">{displayPhone}</p>
                                    </div>
                                </div>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="small"
                                    leadingIcon={RiLogoutBoxRLine}
                                    onClick={() => router.post(route('logout'))}
                                    className="w-full rounded-xl text-destructive"
                                >
                                    Sign Out
                                </Button>
                            </div>
                        </div>
                    </div>
                )}

                <div className="flex-1 flex flex-col min-w-0">
                    <header className="min-h-14 bg-background/80 backdrop-blur-xl border-b border-border/70 flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-8 py-2 shrink-0 sticky top-0 z-20">
                        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                            <Button
                                type="button"
                                variant="ghost"
                                size="medium"
                                iconOnly
                                leadingIcon={RiMenuLine}
                                onClick={toggleSidebar}
                                aria-label="Toggle navigation menu"
                                className="-ml-1 shrink-0 rounded-xl sm:-ml-2"
                            />
                            <Link href={route('portal.profile')} className={`${!sidebarCollapsed ? 'lg:hidden' : ''} flex items-center gap-2 min-w-0`}><ApplicationLogo className="w-8 h-8 shrink-0" /><div className="min-w-0"><span className="font-semibold text-foreground text-sm block leading-none truncate">El-Hadar Engineering</span><span className="text-[10px] font-medium text-primary block mt-0.5 truncate">Employee Portal</span></div></Link>
                        </div>
                        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                            <ThemeToggle className="mr-0.5" />
                            <PageTourButton userId={user?.id} />
                            {user.role !== 'Employee' && (
                                <Button
                                    size="small"
                                    variant="secondary"
                                    leadingIcon={RiDashboardLine}
                                    onClick={() => router.visit(route('dashboard'))}
                                    className="rounded-full"
                                >
                                    <span className="hidden md:inline">HR Admin Console</span>
                                </Button>
                            )}
                            <span className="text-xs text-muted-foreground hidden lg:inline truncate max-w-[180px]">Signed in as <strong className="text-foreground font-semibold">{user.name}</strong></span>
                            <Button
                                type="button"
                                variant="secondary"
                                size="small"
                                leadingIcon={RiLogoutBoxRLine}
                                onClick={() => router.post(route('logout'))}
                                className="rounded-full"
                            >
                                <span className="hidden sm:inline">Sign Out</span>
                            </Button>
                        </div>
                    </header>

                    {title && (
                        <div className="bg-card border-b border-border px-4 sm:px-6 py-6 sm:py-8"><div className="max-w-7xl mx-auto min-w-0"><h2 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.02em] text-foreground break-words leading-[1.1]">{title}</h2></div></div>
                    )}
                    <main className="flex-1 px-3 py-6 lg:px-6 lg:py-8 max-w-7xl mx-auto w-full">{children}</main>
                    <footer className="bg-card/50 border-t border-border py-4 px-4 sm:px-6 lg:px-8 text-xs text-muted-foreground flex flex-col sm:flex-row justify-between items-center gap-2 text-center sm:text-left"><div className="min-w-0">&copy; {new Date().getFullYear()} El-Hadar Engineering PLC. All rights reserved.</div><span className="font-medium text-muted-foreground">Employee Self-Service (ESS) Portal</span></footer>
                </div>
            </div>

            <Toaster position="top-right" />
        </div>
    );
}


