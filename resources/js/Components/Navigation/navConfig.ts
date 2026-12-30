import type { RemixiconComponentType } from '@remixicon/react';
import {
    RiDashboardLine,
    RiMegaphoneLine,
    RiUserAddLine,
    RiGroupLine,
    RiCalendar2Line,
    RiLineChartLine,
    RiGraduationCapLine,
    RiUserUnfollowLine,
    RiEqualizerLine,
    RiPulseLine,
    RiUserFollowLine,
    RiCalendarCheckLine,
    RiMessage3Line,
    RiOrganizationChart,
} from '@remixicon/react';

export type NavCategoryId = 'overview' | 'workforce' | 'governance' | 'personal';

export interface NavItemConfig {
    id: string;
    name: string;
    shortName: string;
    href: string;
    routeName: string;
    icon: RemixiconComponentType;
    category: NavCategoryId;
    description: string;
    activeBg: string;
    squircleColor: {
        bg: string;
        text: string;
    };
    badge?: number;
}

export interface NavCategoryConfig {
    id: NavCategoryId;
    label: string;
    shortLabel: string;
    subtitle: string;
}

export const NAV_CATEGORIES: NavCategoryConfig[] = [
    {
        id: 'overview',
        label: 'Overview & Comms',
        shortLabel: 'Overview',
        subtitle: 'Executive pulse & company circulars',
    },
    {
        id: 'workforce',
        label: 'Workforce & Talent',
        shortLabel: 'Workforce',
        subtitle: 'End-to-end employee lifecycle',
    },
    {
        id: 'governance',
        label: 'Governance & Audit',
        shortLabel: 'Governance',
        subtitle: 'Statutory compliance & forensic logs',
    },
    {
        id: 'personal',
        label: 'Personal Workspace',
        shortLabel: 'My Space',
        subtitle: 'Self-service for administrator',
    },
];

export const getNavItems = (): NavItemConfig[] => {
    return [
        // Category 1: Executive Overview & Comms
        {
            id: 'dashboard',
            name: 'Dashboard',
            shortName: 'Dashboard',
            href: route('dashboard'),
            routeName: 'dashboard',
            icon: RiDashboardLine,
            category: 'overview',
            description: 'Workforce KPIs, headcount & turnover pulse',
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
            category: 'overview',
            description: 'Complete enterprise organogram & operational reporting lines',
            activeBg: 'bg-[#0066cc]',
            squircleColor: {
                bg: 'bg-[#0066cc] text-white',
                text: 'text-[#0066cc]',
            },
        },
        {
            id: 'announcements',
            name: 'Announcements',
            shortName: 'Notice Board',
            href: route('announcements.index'),
            routeName: 'announcements.*',
            icon: RiMegaphoneLine,
            category: 'overview',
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
            category: 'overview',
            description: 'Intra-department workspace, secure file sharing & vault',
            activeBg: 'bg-[#0066cc]',
            squircleColor: {
                bg: 'bg-[#0066cc] text-white',
                text: 'text-[#0066cc]',
            },
        },

        // Category 2: Workforce Lifecycle
        {
            id: 'employees',
            name: 'Staff Directory',
            shortName: 'Directory',
            href: route('employees.index'),
            routeName: 'employees.*',
            icon: RiGroupLine,
            category: 'workforce',
            description: 'Active personnel directory & master files',
            activeBg: 'bg-[#0071e3]',
            squircleColor: {
                bg: 'bg-[#0071e3] text-white',
                text: 'text-[#0071e3]',
            },
        },
        {
            id: 'new-employees',
            name: 'New Employees',
            shortName: 'Onboarding',
            href: route('new-employees.index'),
            routeName: 'new-employees.*',
            icon: RiUserAddLine,
            category: 'workforce',
            description: 'New recruits & pending documentation onboarding',
            activeBg: 'bg-emerald-600',
            squircleColor: {
                bg: 'bg-emerald-600 text-white',
                text: 'text-emerald-600',
            },
        },
        {
            id: 'separations',
            name: 'Separated Employees',
            shortName: 'Separated',
            href: route('separations.index'),
            routeName: 'separations.*',
            icon: RiUserUnfollowLine,
            category: 'workforce',
            description: 'Resignations, clearances & offboarding workflow',
            activeBg: 'bg-rose-500',
            squircleColor: {
                bg: 'bg-rose-500 text-white',
                text: 'text-rose-500',
            },
        },
        {
            id: 'leave',
            name: 'Leave Ledger',
            shortName: 'Leave',
            href: route('leave.index'),
            routeName: 'leave.*',
            icon: RiCalendar2Line,
            category: 'workforce',
            description: 'Annual, sick & maternity leave approvals',
            activeBg: 'bg-teal-600',
            squircleColor: {
                bg: 'bg-teal-600 text-white',
                text: 'text-teal-600',
            },
        },
        {
            id: 'promotions',
            name: 'Promotions Ledger',
            shortName: 'Promotions',
            href: route('promotions.index'),
            routeName: 'promotions.*',
            icon: RiLineChartLine,
            category: 'workforce',
            description: 'Career progression, step increments & grade changes',
            activeBg: 'bg-indigo-600',
            squircleColor: {
                bg: 'bg-indigo-600 text-white',
                text: 'text-indigo-600',
            },
        },
        {
            id: 'training',
            name: 'Training Registry',
            shortName: 'Training',
            href: route('training.index'),
            routeName: 'training.*',
            icon: RiGraduationCapLine,
            category: 'workforce',
            description: 'Professional development & competency certifications',
            activeBg: 'bg-purple-600',
            squircleColor: {
                bg: 'bg-purple-600 text-white',
                text: 'text-purple-600',
            },
        },

        // Category 3: System Governance & Compliance
        {
            id: 'settings',
            name: 'Settings',
            shortName: 'Settings',
            href: route('settings.index'),
            routeName: 'settings.*',
            icon: RiEqualizerLine,
            category: 'governance',
            description: 'Departments, workplaces & statutory labor rules',
            activeBg: 'bg-slate-700',
            squircleColor: {
                bg: 'bg-slate-700 dark:bg-slate-600 text-white',
                text: 'text-slate-700 dark:text-slate-300',
            },
        },
        {
            id: 'audit',
            name: 'Security Audit Log',
            shortName: 'Audit Trail',
            href: route('audit.index'),
            routeName: 'audit.*',
            icon: RiPulseLine,
            category: 'governance',
            description: 'Forensic tamper-evident security audit trail',
            activeBg: 'bg-violet-600',
            squircleColor: {
                bg: 'bg-violet-600 text-white',
                text: 'text-violet-600',
            },
        },

        // Category 4: Personal Workspace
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
            description: 'Submit personal leave request & track approval status',
            activeBg: 'bg-emerald-600',
            squircleColor: {
                bg: 'bg-emerald-600 text-white',
                text: 'text-emerald-600',
            },
        },
        {
            id: 'portal-leave-requests',
            name: 'Leave Requests',
            shortName: 'Approvals',
            href: route('portal.leave-requests.index'),
            routeName: 'portal.leave-requests.*',
            icon: RiCalendarCheckLine,
            category: 'personal',
            description: 'Review and approve/reject staff leave applications',
            activeBg: 'bg-[#0066cc]',
            squircleColor: {
                bg: 'bg-[#0066cc] text-white',
                text: 'text-[#0066cc]',
            },
        },
    ];
};
