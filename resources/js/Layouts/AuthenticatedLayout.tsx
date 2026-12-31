import { Link, router, usePage } from '@inertiajs/react';
import { PropsWithChildren, ReactNode, useState, useEffect } from 'react';
import {
    RiMenuLine,
    RiCloseLine,
    RiUserAddLine,
    RiMegaphoneLine,
    RiUserFollowLine,
    RiCalendarCheckLine,
    RiMessage3Line,
    RiOrganizationChart,
    RiLogoutBoxRLine,
    RiDeleteBinLine,
} from '@remixicon/react';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { ThemeToggle } from '@/Components/ThemeToggle';
import PageTourButton from '@/Components/PageTourButton';
import ApplicationLogo from '@/Components/ApplicationLogo';
import { formatEthPhone } from '@/lib/utils';
import { Toaster, toast } from '@/Components/board/toast';
import NotificationBell from '@/Components/NotificationBell';
import WebPushBanner from '@/Components/WebPushBanner';
import { PageProps } from '@/types';
import { getNavItems, NAV_CATEGORIES, NavCategoryConfig, NavItemConfig } from '@/Components/Navigation/navConfig';
import SystemSettingsSidebar from '@/Components/Navigation/SystemSettingsSidebar';
import EmployeeAvatar from '@/Components/EmployeeAvatar';

interface Props {
    header?: ReactNode;
    title?: string;
    subtitle?: string;
    fullHeight?: boolean;
    fullWidth?: boolean;
    backdrop?: ReactNode;
}

export default function AuthenticatedLayout({
    header,
    title,
    subtitle,
    fullHeight = false,
    fullWidth = false,
    backdrop,
    children,
}: PropsWithChildren<Props>) {
    const { auth, flash } = usePage<PageProps>().props;
    const user = auth.user;
    const displayPhone = formatEthPhone(user?.phone) || user?.phone || user?.email;

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('hrms_sidebar_collapsed') === 'true';
        }
        return false;
    });

    // Flash notifications handler: solid red + white text for deletions, single notification
    useEffect(() => {
        if (flash?.success) {
            const isDeletion =
                typeof flash.success === 'string' &&
                /delet|remov|destro/i.test(flash.success);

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
        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
            setSidebarOpen(!sidebarOpen);
        } else {
            setSidebarCollapsed((prev) => {
                const next = !prev;
                if (typeof window !== 'undefined') {
                    localStorage.setItem('hrms_sidebar_collapsed', String(next));
                }
                return next;
            });
        }
    };

    const isEmployee = user.role === 'Employee';
    const isCurrent = (name: string) => {
        try {
            return route().current(name);
        } catch {
            return false;
        }
    };

    const navItems = getNavItems().map((item) => {
        if (item.id === 'leave' || item.id === 'portal-leave-requests') {
            return { ...item, badge: user.pending_leave_approvals_count };
        }
        return item;
    });

    const employeeCategories: NavCategoryConfig[] = [
        {
            id: 'personal',
            label: 'Self-Service Portal',
            shortLabel: 'Portal',
            subtitle: 'Personal employee records & notice board',
        },
    ];

    const employeeNavItems: NavItemConfig[] = [
        {
            id: 'portal',
            name: 'My Self-Service',
            shortName: 'Self-Service',
            href: route('portal.profile'),
            routeName: 'portal.profile',
            icon: RiUserFollowLine,
            category: 'personal',
            description: 'Personal leave balances, salary slips & profile',
            activeBg: 'bg-sky-600',
            squircleColor: {
                bg: 'bg-sky-600 text-white',
                text: 'text-sky-600',
            },
        },
        {
            id: 'portal-leave',
            name: 'Request Leave',
            shortName: 'Leave Request',
            href: route('portal.leave.index'),
            routeName: 'portal.leave.*',
            icon: RiCalendarCheckLine,
            category: 'personal',
            description: 'Apply for annual, sick or statutory leave and track status',
            activeBg: 'bg-emerald-600',
            squircleColor: {
                bg: 'bg-emerald-600 text-white',
                text: 'text-emerald-600',
            },
        },
        ...(user.can_approve_leave
            ? [
                  {
                      id: 'portal-leave-requests',
                      name: 'Leave Requests',
                      shortName: 'Approvals',
                      href: route('portal.leave-requests.index'),
                      routeName: 'portal.leave-requests.*',
                      icon: RiCalendarCheckLine,
                      category: 'personal' as const,
                      description: 'Review and approve/reject staff leave applications',
                      activeBg: 'bg-[#0066cc]',
                      squircleColor: {
                          bg: 'bg-[#0066cc] text-white',
                          text: 'text-[#0066cc]',
                      },
                      badge: user.pending_leave_approvals_count,
                  },
              ]
            : []),
        {
            id: 'announcements',
            name: 'Announcements',
            shortName: 'Notice Board',
            href: route('announcements.index'),
            routeName: 'announcements.*',
            icon: RiMegaphoneLine,
            category: 'personal',
            description: 'Company notice board, circulars & directives',
            activeBg: 'bg-amber-500',
            squircleColor: {
                bg: 'bg-amber-500 text-white',
                text: 'text-amber-500',
            },
        },
        {
            id: 'chat',
            name: 'Department Chat',
            shortName: 'Team Chat',
            href: route('chat.index'),
            routeName: 'chat.*',
            icon: RiMessage3Line,
            category: 'personal',
            description: 'Intra-department workspace, secure file sharing & vault',
            activeBg: 'bg-[#0066cc]',
            squircleColor: {
                bg: 'bg-[#0066cc] text-white',
                text: 'text-[#0066cc]',
            },
        },
        {
            id: 'organization-structure',
            name: 'Organizational Structure',
            shortName: 'Org Structure',
            href: route('organization.structure'),
            routeName: 'organization.structure',
            icon: RiOrganizationChart,
            category: 'personal',
            description: 'Enterprise organogram & operational reporting hierarchy',
            activeBg: 'bg-[#0066cc]',
            squircleColor: {
                bg: 'bg-[#0066cc] text-white',
                text: 'text-[#0066cc]',
            },
        },
    ];

    const currentCategories = isEmployee ? employeeCategories : NAV_CATEGORIES;
    const currentNavItems = isEmployee ? employeeNavItems : navItems;

    return (
        <div className={`bg-background text-foreground font-sans flex flex-col ${fullHeight ? 'h-screen overflow-hidden' : 'min-h-screen'}`}>
            <div className={`flex flex-1 ${fullHeight ? 'min-h-0 overflow-hidden' : ''}`}>
                {/* Desktop macOS System Settings Sidebar for HR/Admin & Employee */}
                <SystemSettingsSidebar
                    user={user}
                    displayPhone={displayPhone}
                    isCurrent={isCurrent}
                    sidebarCollapsed={sidebarCollapsed}
                    items={currentNavItems}
                    categories={currentCategories}
                    brandHref={isEmployee ? route('portal.profile') : route('dashboard')}
                    brandSubtitle={isEmployee ? 'Employee Self-Service' : 'HR & Payroll Pro'}
                />

                {/* Main Content Viewport */}
                <div className={`relative flex-1 flex flex-col min-w-0 ${fullHeight ? 'h-full overflow-hidden' : ''}`}>
                    {backdrop}
                    {/* Header */}
                    <header className="h-16 bg-background/80 backdrop-blur-xl border-b border-border/50 flex items-center justify-between gap-3 px-3 sm:px-4 lg:px-8 shrink-0 sticky top-0 z-20">
                        <div className="flex items-center gap-3 sm:gap-4 min-w-0 h-full">
                            <Button
                                type="button"
                                variant="ghost"
                                size="medium"
                                iconOnly
                                leadingIcon={RiMenuLine}
                                onClick={toggleSidebar}
                                aria-label="Toggle navigation menu"
                                title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                                className="-ml-1 shrink-0 rounded-xl sm:-ml-2"
                            />

                            {/* Page Title */}
                            {title && (
                                <div className="flex flex-col justify-center min-w-0">
                                    <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight truncate leading-none">
                                        {title}
                                    </h1>
                                </div>
                            )}
                        </div>

                        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                            <NotificationBell />
                            <ThemeToggle className="mr-0.5" />
                            <PageTourButton userId={user?.id} />
                            {!isEmployee ? (
                                <Button
                                    size="small"
                                    leadingIcon={RiUserAddLine}
                                    onClick={() => router.visit(route('employees.create'))}
                                    className="hidden rounded-full md:inline-flex"
                                >
                                    Onboard Staff
                                </Button>
                            ) : (
                                <div className="flex items-center gap-2 sm:gap-3">
                                    <span className="text-xs text-muted-foreground hidden md:inline max-w-[160px] truncate">
                                        Welcome, {user.name}
                                    </span>
                                    <Button
                                        variant="secondary"
                                        size="small"
                                        leadingIcon={RiLogoutBoxRLine}
                                        onClick={() => router.post(route('logout'))}
                                        className="rounded-full"
                                    >
                                        <span className="hidden sm:inline">Sign Out</span>
                                    </Button>
                                </div>
                            )}
                        </div>
                    </header>

                    {/* Mobile Slideout Drawer */}
                    {sidebarOpen && (
                        <div className="lg:hidden fixed inset-0 z-50 flex">
                            <div
                                className="fixed inset-0 bg-foreground/20 backdrop-blur-[2px]"
                                onClick={() => setSidebarOpen(false)}
                            />
                            <div className="relative w-[300px] bg-background backdrop-blur-xl flex flex-col h-full border-r border-border z-10 p-4 shadow-apple">
                                <div className="flex items-center justify-between pb-4 border-b border-border">
                                    <Link
                                        href={isEmployee ? route('portal.profile') : route('dashboard')}
                                        className="flex items-center gap-2.5"
                                        onClick={() => setSidebarOpen(false)}
                                    >
                                        <ApplicationLogo className="w-8 h-8 shrink-0" />
                                        <div>
                                            <span className="font-semibold text-foreground text-sm block leading-tight">
                                                El-Hadar Engineering
                                            </span>
                                            <span className="text-[10px] font-medium text-primary block mt-0.5">
                                                {isEmployee ? 'Employee Self-Service' : 'HR & Payroll Pro'}
                                            </span>
                                        </div>
                                    </Link>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="small"
                                        iconOnly
                                        leadingIcon={RiCloseLine}
                                        onClick={() => setSidebarOpen(false)}
                                        aria-label="Close navigation menu"
                                        className="rounded-lg"
                                    />
                                </div>

                                <nav className="mt-4 space-y-4 flex-1 overflow-y-auto no-scrollbar">
                                    {currentCategories.map((cat) => {
                                        const catItems = currentNavItems.filter(
                                            (i) => i.category === cat.id
                                        );
                                        return (
                                            <div key={cat.id} className="space-y-1">
                                                <div className="px-2 text-xs font-semibold text-foreground/80 dark:text-muted-foreground tracking-tight">
                                                    {cat.label}
                                                </div>
                                                {catItems.map((item) => {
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
                                            </div>
                                        );
                                    })}
                                </nav>

                                <div className="pt-4 border-t border-border">
                                    <div className="flex items-center gap-2.5 mb-3">
                                        <EmployeeAvatar name={user.name} src={(user as any).profile_photo_url} size="sm" />
                                        <div className="overflow-hidden">
                                            <p className="text-sm font-semibold text-foreground truncate leading-none">
                                                {user.name}
                                            </p>
                                            <p className="text-xs text-muted-foreground truncate mt-0.5">
                                                {displayPhone}
                                            </p>
                                        </div>
                                    </div>
                                    <Button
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

                    {/* Slim Toolbar only if custom header element is provided */}
                    {header && (
                        <div className="bg-background border-b border-border px-4 sm:px-6 lg:px-8 py-3">
                            <div className="max-w-7xl mx-auto min-w-0">{header}</div>
                        </div>
                    )}

                    {/* Main Children */}
                    <main
                        className={
                            fullHeight
                                ? 'relative z-10 flex-1 min-h-0 overflow-hidden flex flex-col w-full px-2 sm:px-4 py-2'
                                : fullWidth
                                    ? 'relative z-10 flex-1 px-2 sm:px-3 py-3 w-full min-w-0'
                                    : 'relative z-10 flex-1 px-3 py-4 lg:px-6 lg:py-6 w-full max-w-7xl mx-auto'
                        }
                    >
                        {!fullHeight && <WebPushBanner />}
                        {children}
                    </main>

                    {/* Footer - omitted on fullHeight viewport apps like Chat */}
                    {!fullHeight && (
                        <footer className={`relative z-10 ${backdrop ? 'bg-background/70 backdrop-blur-md border-border/40' : 'bg-background/50 border-border'} border-t py-4 px-4 sm:px-6 lg:px-8 text-xs text-muted-foreground flex flex-col sm:flex-row justify-between items-center gap-2 text-center sm:text-left`}>
                            <div className="min-w-0">
                                &copy; {new Date().getFullYear()} El-Hadar Engineering PLC. All rights
                                reserved.
                            </div>
                            <div className="flex items-center gap-4">
                                <span className="font-medium text-muted-foreground">
                                    Employee Records, Leave &amp; Payroll Pro
                                </span>
                            </div>
                        </footer>
                    )}
                </div>
            </div>

            <Toaster position="top-right" />
        </div>
    );
}
