import type { PageTourDefinition } from './types';

export type PortalTourKey =
    | 'portal.leave'
    | 'portal.leave-requests'
    | 'chat'
    | 'organization.structure'
    | 'announcements.show';

export const PORTAL_TOURS: Record<PortalTourKey, PageTourDefinition> = {
    'portal.leave': {
        key: 'portal.leave',
        title: 'Leave Self-Service Guide',
        subtitle: 'Track statutory leave balances, submit E.C./G.C. requests, and manage pending filings.',
        autoPromptOnFirstVisit: true,
        steps: [
            {
                id: 'leave-balances',
                target: '[data-tour="leave-balance-cards"]',
                badge: 'Art. 77 Balances',
                title: 'Real-Time Leave Entitlement & Balances',
                content:
                    'Monitor your remaining Annual Leave Balance under Ethiopian Labour Proclamation 1156/2019 (16 working days in year 1 plus 1 day per 2 additional years), approved days taken, and requests awaiting HR review.',
                placement: 'bottom',
                tip: 'Your balance is only deducted once a pending application receives official approval.',
            },
            {
                id: 'leave-routing',
                target: '[data-tour="leave-routing-section"]',
                badge: 'Routing & Relief',
                title: 'Classification, Approver & Relief Officer',
                content:
                    'Select the statutory leave classification, pick the supervisor or manager authorizing your absence, and assign an active relief colleague who will cover your duties while you are away.',
                placement: 'bottom',
                tip: 'Type a name, job title, or department inside the approver or relief dropdown to locate colleagues quickly.',
            },
            {
                id: 'leave-schedule',
                target: '[data-tour="leave-schedule-section"]',
                badge: 'Dual E.C. / G.C.',
                title: 'Dual Calendar Dates, Working Days & Evidence',
                content:
                    'Choose start and end dates in either Gregorian (G.C.) or Ethiopian (E.C.) calendar format — working days calculate automatically — then add an emergency contact number, reason, and supporting document if required.',
                placement: 'top',
                tip: 'For sick, maternity, paternity, or bereavement leave, attaching supporting medical or civil proof speeds up HR clearance.',
            },
            {
                id: 'leave-submit',
                target: '[data-tour="leave-submit-bar"]',
                badge: 'Submit',
                title: 'Submit to Approval Workflow',
                content:
                    'Once all fields are verified, submit your application to route notifications directly to your designated approver and log the filing in your official leave ledger.',
                placement: 'top',
            },
            {
                id: 'leave-history',
                target: '[data-tour="leave-history-ledger"]',
                badge: 'Status & Cancel',
                title: 'Track Decisions & Withdraw Pending Requests',
                content:
                    'Switch to Leave History & Status anytime to inspect approval statuses, manager remarks, days deducted, or cancel a request while it is still Pending.',
                placement: 'top',
                tip: 'Approved or rejected applications remain permanently archived for payroll and HR audit compliance.',
            },
        ],
    },

    'portal.leave-requests': {
        key: 'portal.leave-requests',
        title: 'Manager Leave Approvals Guide',
        subtitle: 'Review subordinate applications, check operational relief, and log statutory decisions.',
        autoPromptOnFirstVisit: true,
        steps: [
            {
                id: 'requests-kpis',
                target: '[data-tour="manager-leave-kpis"]',
                badge: 'Authority Scope',
                title: 'Scoped Approval Queue & YTD Telemetry',
                content:
                    'Track pending applications waiting on your review alongside year-to-date approvals and rejections within your authorized departmental scope.',
                placement: 'bottom',
                tip: 'Counts reflect only employees reporting under your supervisory scope.',
            },
            {
                id: 'requests-tabs',
                target: '[data-tour="manager-leave-tabs"]',
                badge: 'Queue vs Ledger',
                title: 'Switch Between Active Queue & Decision History',
                content:
                    'Stay on Pending Review to action incoming requests, or switch to Decision History to audit past approvals, balance deductions, and rejection notes.',
                placement: 'bottom',
            },
            {
                id: 'requests-card',
                target: '[data-tour="manager-leave-queue"]',
                badge: 'Review Brief',
                title: 'Absence Schedule, Relief & Balance Sufficiency',
                content:
                    'Each pending card summarizes dual G.C./E.C. dates, requested working days, designated handover colleague, available Art. 77 balance sufficiency, and any attached supporting documents.',
                placement: 'top',
                tip: 'If a request exceeds remaining annual days, a clear warning badge appears before you approve.',
            },
            {
                id: 'requests-actions',
                target: '[data-tour="manager-leave-actions"]',
                badge: 'Action Controls',
                title: 'Approve (With Statutory Deduction) or Reject',
                content:
                    'Approve lets you confirm annual balance deduction or mark leave as Excused/Special with zero balance impact; Reject requires clear operational justification for the employee record.',
                placement: 'top',
            },
            {
                id: 'requests-history',
                target: '[data-tour="manager-leave-history"]',
                badge: 'Audit Trail',
                title: 'Inspect Completed Decision Records',
                content:
                    'Click any historical review row to open the full official decision dialog showing reviewer identity, timestamp, balance deduction breakdown, and remarks.',
                placement: 'top',
            },
        ],
    },

    chat: {
        key: 'chat',
        title: 'Department Chat & Vault Tour',
        subtitle: 'Navigate department channels, start private 1-on-1 DMs, track read receipts, and browse shared engineering files.',
        autoPromptOnFirstVisit: true,
        steps: [
            {
                id: 'chat-search',
                target: '[data-tour="chat-sidebar-search"]',
                badge: 'Directory DM',
                title: 'Search Channels or Start a 1-on-1 Colleague DM',
                content:
                    'Filter existing channels or type any colleague’s name, position, or department to look up directory staff and launch a confidential 1-on-1 conversation.',
                placement: 'right',
                tip: 'Colleagues you have not messaged yet appear under "Colleagues (Start Chat)" while typing.',
            },
            {
                id: 'chat-workspaces',
                target: '[data-tour="chat-workspace-list"]',
                badge: 'Channels & Status',
                title: 'Workspaces, Direct Threads & Online Presence',
                content:
                    'Switch cleanly between All-Company broadcasts, department workspaces, and active direct messages. Pulsing badges highlight unread items and green dots show colleagues online now.',
                placement: 'right',
            },
            {
                id: 'chat-pinned',
                target: '[data-tour="chat-pinned-bar"]',
                badge: 'Pinned Notice',
                title: 'Pinned Channel Directives',
                content:
                    'Important guidelines or announcements pinned by managers, HR, or teammates stay anchored right below the channel header for quick team reference.',
                placement: 'bottom',
            },
            {
                id: 'chat-stream',
                target: '[data-tour="chat-message-stream"]',
                badge: 'Interactive Thread',
                title: 'Replies, Emoji Reactions, Pinning & Read Receipts',
                content:
                    'Hover over any message to Reply inline, drop a quick emoji reaction, or Pin it. On your own outgoing messages, click the checkmark indicators to view detailed colleague read receipts.',
                placement: 'left',
                tip: 'Double blue checkmarks show a message has been opened; click them anytime to inspect who has read it.',
            },
            {
                id: 'chat-composer',
                target: '[data-tour="chat-composer"]',
                badge: 'Composer & Files',
                title: 'Compose Messages & Share Engineering Files',
                content:
                    'Press Enter to send (Shift+Enter for a new line), and use the paperclip button to attach PDFs, spreadsheets, images, ZIP archives, or AutoCAD (.dwg / .dxf) drawings.',
                placement: 'top',
            },
            {
                id: 'chat-vault',
                target: '[data-tour="chat-vault-drawer"]',
                badge: 'Permanent Vault',
                title: 'Shared Files, Media & Room Directory Drawer',
                content:
                    'Browse every document and image ever shared in this workspace or 1-on-1 thread — organized under Files, Media, and Staff/Profile tabs with instant search and download.',
                placement: 'left',
                tip: 'Click any member in the Staff tab to jump straight into a private DM or inspect their profile card.',
            },
        ],
    },

    'organization.structure': {
        key: 'organization.structure',
        title: 'Enterprise Organogram Tour',
        subtitle: 'Explore leadership wings, filter departments and active personnel, and open live employee dossiers.',
        autoPromptOnFirstVisit: false,
        steps: [
            {
                id: 'org-filters',
                target: '[data-tour="org-toolbar-filters"]',
                badge: 'Search & Wings',
                title: 'Search Personnel & Filter Enterprise Wings',
                content:
                    'Search across employee names, positions, departments, or wing titles, and toggle between All Wings, Strategic Support, and Operating Officer branches.',
                placement: 'bottom',
                tip: 'Matching staff and units highlight inside the tree automatically as you type.',
            },
            {
                id: 'org-controls',
                target: '[data-tour="org-toolbar-controls"]',
                badge: 'Canvas Controls',
                title: 'Roster Density, Tree Expansion & Zoom',
                content:
                    'Switch between Compact Scroll and Full Tree Roster views, expand or collapse all sub-units, reveal staff rosters across divisions, or adjust zoom (25%–130%) and Fullscreen mode.',
                placement: 'bottom',
                tip: 'You can also pinch on trackpads/touchscreens or hold Ctrl + Scroll to zoom smoothly.',
            },
            {
                id: 'org-apex',
                target: '[data-tour="org-apex-node"]',
                badge: 'Hierarchy Tree',
                title: 'Executive Apex & Interactive Branches',
                content:
                    'Start from the Chief Executive Officer apex and trace reporting lines downward through Wings, Directorates, and Divisions. Click any card or division staff badge to inspect personnel.',
                placement: 'bottom',
            },
            {
                id: 'org-drawer',
                target: '[data-tour="org-profile-drawer"]',
                badge: 'Staff Dossier',
                title: 'Slide-Over Employee Profile Drawer',
                content:
                    'Clicking any executive, manager, or division staff member opens their live profile drawer with employment status badge, department, workplace, and role context.',
                placement: 'left',
                tip: 'Press Esc or click outside the drawer at any time to return to the organogram canvas.',
            },
        ],
    },

    'announcements.show': {
        key: 'announcements.show',
        title: 'Official Circular Reading Guide',
        subtitle: 'Switch bilingual view, download stamped circulars, confirm receipt, and react.',
        autoPromptOnFirstVisit: false,
        steps: [
            {
                id: 'circular-header',
                target: '[data-tour="circular-header"]',
                badge: 'Directive Brief',
                title: 'Severity, Category & Bilingual Switcher',
                content:
                    'Check whether a circular is marked Critical or Important, review its publishing date and issuing authority, and switch between English and አማርኛ when bilingual text is provided.',
                placement: 'bottom',
            },
            {
                id: 'circular-body',
                target: '[data-tour="circular-body"]',
                badge: 'Full Directive',
                title: 'Policy Text & Official Circular Attachments',
                content:
                    'Read the complete company directive carefully. When HR has attached a stamped PDF or official memo, it appears directly beneath the body text for instant download.',
                placement: 'top',
            },
            {
                id: 'circular-acknowledge',
                target: '[data-tour="circular-acknowledge"]',
                badge: 'Compliance Sign-Off',
                title: 'Formal Employee Receipt Acknowledgment',
                content:
                    'Mandatory circulars require a formal digital acknowledgment. Click "I Acknowledge & Confirm Receipt" after reading to record your verified compliance receipt with HR.',
                placement: 'top',
                tip: 'Once acknowledged, the box turns green and records your receipt permanently.',
            },
            {
                id: 'circular-reactions',
                target: '[data-tour="circular-reactions"]',
                badge: 'Team Feedback',
                title: 'Quick Emoji Reactions',
                content:
                    'When reactions are enabled on an announcement, tap any reaction pill to acknowledge or celebrate updates with colleagues in real time.',
                placement: 'top',
            },
        ],
    },
};
