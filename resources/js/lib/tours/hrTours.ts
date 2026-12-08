import type { PageTourDefinition } from './types';

export type HrTourKey =
    | 'employees.create'
    | 'employees.edit'
    | 'probation.index'
    | 'contracts.index'
    | 'separations.index'
    | 'promotions.index'
    | 'training.index';

export const HR_TOURS: Record<HrTourKey, PageTourDefinition> = {
    'employees.create': {
        key: 'employees.create',
        title: 'Employee Onboarding Wizard Guide',
        subtitle: 'Navigate the 5-step intake wizard, dual Ethiopian/Gregorian dates, and POESSA payroll engine.',
        autoPromptOnFirstVisit: false,
        steps: [
            {
                id: 'create-stepper',
                target: '[data-tour="create-stepper"]',
                badge: '5-Step Wizard',
                title: 'Guided 5-Section Onboarding Track',
                content:
                    'Walk sequentially through Personal Profile, Assignment & Role, Dual Calendar Dates, Compensation & Banking, and Final Pre-Flight Verification. Completed steps turn emerald and flag missing fields.',
                placement: 'bottom',
                tip: 'You can click completed steps in the pill track anytime to jump back and revise entries.',
            },
            {
                id: 'create-dates',
                target: '[data-tour="create-dates-ec"]',
                badge: 'Bidirectional E.C. / G.C.',
                title: 'Synchronized Ethiopian & Gregorian Dates',
                content:
                    'Select dates in the Gregorian calendar or enter DD/MM/YYYY Ethiopian Calendar dates directly — both convert automatically and feed the 60-year statutory retirement forecast.',
                placement: 'top',
                tip: 'Check the Retires badge on Birth Date to confirm statutory retirement year automatically.',
            },
            {
                id: 'create-salary',
                target: '[data-tour="create-salary-breakdown"]',
                badge: 'POESSA 1268/2022',
                title: 'Itemized Salary & Live Statutory Receipt',
                content:
                    'Enter basic wage alongside responsibility, project, position, hardship, transport, housing, food, mobile, fuel, and per diem allowances while inspecting real-time Gross Pay and 7% / 11% POESSA pension totals.',
                placement: 'top',
            },
            {
                id: 'create-review',
                target: '[data-tour="create-form-submit"]',
                badge: 'Pre-Flight Check',
                title: 'Verification Snapshot & Final Save',
                content:
                    'Step 5 renders a four-quadrant summary of every field with one-click Edit shortcuts back to any section before creating the permanent employee dossier.',
                placement: 'top',
            },
        ],
    },

    'employees.edit': {
        key: 'employees.edit',
        title: 'Employee Record Editor Guide',
        subtitle: 'Track unsaved changes cleanly, jump across 7 sections, synchronize dates, and manage salary milestones.',
        autoPromptOnFirstVisit: false,
        steps: [
            {
                id: 'edit-header',
                target: '[data-tour="edit-dirty-bar"]',
                badge: 'Change Tracking',
                title: 'Unsaved Changes Counter & Sticky Save Bar',
                content:
                    'The sticky top bar monitors modified fields in real time, warns before accidental tab navigation, lets you reset edits or preview the public dossier card, and commits changes anytime.',
                placement: 'bottom',
            },
            {
                id: 'edit-sections',
                target: '[data-tour="edit-section-nav"]',
                badge: '7 Sections',
                title: 'Quick Section Jump Navigation',
                content:
                    'Jump straight to Identity, Employment & Placement, Statutory Dates, Education, Experience & Performance, Banking & Tax, or Remarks without scrolling across the full dossier.',
                placement: 'bottom',
            },
            {
                id: 'edit-dates',
                target: '[data-tour="edit-dual-dates"]',
                badge: 'Dual E.C. / G.C.',
                title: 'Bidirectional Dates & Lifecycle Milestones',
                content:
                    'Update hiring date, birth date, probation target end, probation status, contract expiration, and permanent confirmation dates with instant Ethiopian/Gregorian conversion.',
                placement: 'top',
                tip: 'Editing an Ethiopian date in YYYY-MM-DD E.C. automatically updates the paired Gregorian date.',
            },
            {
                id: 'edit-compensation',
                target: '[data-tour="edit-compensation-ledger"]',
                badge: 'Wage Ledger',
                title: 'Compensation Breakdown & Increment History',
                content:
                    'Inspect active Basic Salary, Total Gross Wage, and 7% / 11% pension splits, review past wage adjustments, or launch Record Salary Increment to append a new dated milestone.',
                placement: 'top',
            },
        ],
    },

    'probation.index': {
        key: 'probation.index',
        title: 'Statutory Probation Pipeline Tour',
        subtitle: 'Monitor 60-working-day evaluation windows and confirm permanent appointments cleanly.',
        autoPromptOnFirstVisit: true,
        steps: [
            {
                id: 'probation-kpis',
                target: '[data-tour="probation-kpis"]',
                badge: '60-Day SLA',
                title: 'Probation Telemetry & Urgent Alerts',
                content:
                    'Track active probationary hires, cases entering the critical under-15-days window, and personnel already confirmed permanent under Proclamation 1156/2019.',
                placement: 'bottom',
            },
            {
                id: 'probation-filters',
                target: '[data-tour="probation-filters"]',
                badge: 'Pipeline Filters',
                title: 'Search & Lifecycle Status Filter',
                content:
                    'Search candidates by name or file number and switch smoothly between Under Review, Confirmed Permanent, and All Records views.',
                placement: 'bottom',
            },
            {
                id: 'probation-table',
                target: '[data-tour="probation-table"]',
                badge: 'Countdown Engine',
                title: 'E.C. Hire Dates & Working-Day Countdowns',
                content:
                    'Review each hire’s Ethiopian employment date, computed 60-day deadline, and color-coded Working Days Left badge flagging urgent or overdue evaluations.',
                placement: 'top',
            },
            {
                id: 'probation-confirm',
                target: '[data-tour="probation-confirm-btn"]',
                badge: 'Confirmation',
                title: 'Confirm Permanent Employment',
                content:
                    'Once a supervisor clears the probation review, click Confirm to record permanent status conversion, set the confirmation date, and update official HR records.',
                placement: 'left',
            },
        ],
    },

    'contracts.index': {
        key: 'contracts.index',
        title: 'Fixed-Term Contracts Pipeline Tour',
        subtitle: 'Filter expiring project contracts and execute audited term renewals.',
        autoPromptOnFirstVisit: true,
        steps: [
            {
                id: 'contracts-kpis',
                target: '[data-tour="contracts-kpis"]',
                badge: 'Term Telemetry',
                title: 'Fixed-Term Exposure Overview',
                content:
                    'Monitor total active contract staff, agreements expiring within 30 days, and already-expired project contracts requiring immediate HR renewal or closure.',
                placement: 'bottom',
            },
            {
                id: 'contracts-filters',
                target: '[data-tour="contracts-filters"]',
                badge: 'Urgency Filter',
                title: 'Filter by Expiration Urgency Window',
                content:
                    'Narrow the pipeline down to < 30 Days, < 15 Days, or Expired agreements alongside name and file number search.',
                placement: 'bottom',
            },
            {
                id: 'contracts-table',
                target: '[data-tour="contracts-table"]',
                badge: 'Site Contracts',
                title: 'Project Assignment & Remaining Days Ledger',
                content:
                    'Inspect assigned project or office workplace, contractual expiration date, Days Left countdown badges, and urgency statuses.',
                placement: 'top',
            },
            {
                id: 'contracts-renew',
                target: '[data-tour="contracts-renew-btn"]',
                badge: 'Renew Action',
                title: 'Launch Fixed-Term Contract Renewal Modal',
                content:
                    'Click Renew on any row to open the renewal modal, set the new contract end date, record optional renewal notes, and log the extension cleanly.',
                placement: 'left',
            },
        ],
    },

    'separations.index': {
        key: 'separations.index',
        title: 'Separations & Severance Ledger Tour',
        subtitle: 'Calculate statutory severance & unused leave payouts under Arts. 39–41 & Art. 80(2).',
        autoPromptOnFirstVisit: false,
        steps: [
            {
                id: 'separations-filters',
                target: '[data-tour="separations-filters"]',
                badge: 'Filter & View',
                title: 'Search, Exit Type Filter & View Switcher',
                content:
                    'Filter exits by separation category (Resignation, Layoff, Termination With/Without Cause, Retirement, Contract Expiry) and switch between Ledger Table and Card views.',
                placement: 'bottom',
            },
            {
                id: 'separations-calc',
                target: '[data-tour="separations-calculator-btn"]',
                badge: 'Severance Engine',
                title: 'Record Exit & Preview Statutory Severance',
                content:
                    'Open this action to select an active employee and effective date — the system calculates completed service years, 1st-year + subsequent-year severance (capped at 12 months), and unused annual leave cash payout live.',
                placement: 'bottom',
                tip: 'Resignations or with-cause terminations still evaluate any eligible unused annual leave payout under Art. 80(2).',
            },
            {
                id: 'separations-ledger',
                target: '[data-tour="separations-ledger"]',
                badge: 'Settlement Breakdown',
                title: 'Severance, Leave Cashout & Settlement Status',
                content:
                    'Audit completed service tenure, statutory severance subtotal, cash value of unused leave days, combined total settlement, and whether disbursement has been finalized.',
                placement: 'top',
            },
            {
                id: 'separations-disburse',
                target: '[data-tour="separations-disburse-btn"]',
                badge: 'Mark Paid',
                title: 'Disburse Accrued Settlement',
                content:
                    'For accrued unpaid settlements, click Disburse to confirm final finance payout and transition the row status from Unpaid / Accrued to Disbursed.',
                placement: 'left',
            },
        ],
    },

    'promotions.index': {
        key: 'promotions.index',
        title: 'Promotions & Salary Adjustments Tour',
        subtitle: 'Track role transitions, wage hikes, and Ethiopian effective dates across the company.',
        autoPromptOnFirstVisit: false,
        steps: [
            {
                id: 'promotions-filters',
                target: '[data-tour="promotions-filters"]',
                badge: 'Search & Layout',
                title: 'Search Career Milestones & Toggle View',
                content:
                    'Search promotions by employee name or title and switch between tabular ledger mode and card grid mode.',
                placement: 'bottom',
            },
            {
                id: 'promotions-record',
                target: '[data-tour="promotions-record-btn"]',
                badge: 'New Advancement',
                title: 'Record Career Promotion & Wage Scale Hike',
                content:
                    'Click Record Career Promotion to log an employee’s new job title, pay grade, new basic/gross salary, and Ethiopian Calendar effective date.',
                placement: 'bottom',
                tip: 'Recording a promotion updates active position and compensation history while preserving the prior role baseline.',
            },
            {
                id: 'promotions-ledger',
                target: '[data-tour="promotions-ledger"]',
                badge: 'Progression Audit',
                title: 'Position Transitions & Salary Delta Ledger',
                content:
                    'Compare previous vs. new positions side-by-side, inspect basic salary progression, and review computed ETB wage hike badges at a glance.',
                placement: 'top',
            },
        ],
    },

    'training.index': {
        key: 'training.index',
        title: 'Training & Certification Registry Tour',
        subtitle: 'Filter impact scores, inspect accredited certifications, and log new training records.',
        autoPromptOnFirstVisit: false,
        steps: [
            {
                id: 'training-filters',
                target: '[data-tour="training-filters"]',
                badge: 'Score Filter',
                title: 'Search Courses & Filter Impact Ratings',
                content:
                    'Search across course names, institutions, or staff, filter by Performance Impact Score (1–5), and toggle Table or Card presentation.',
                placement: 'bottom',
            },
            {
                id: 'training-log',
                target: '[data-tour="training-log-btn"]',
                badge: 'Log Certification',
                title: 'Log Accredited Training Record',
                content:
                    'Open the intake form to register external or internal vocational courses, institution names, completion dates, certificate numbers, and performance impact ratings.',
                placement: 'bottom',
            },
            {
                id: 'training-ledger',
                target: '[data-tour="training-ledger"]',
                badge: 'Skill Audit',
                title: 'Training Catalog & Impact Badges',
                content:
                    'Review completed courses, certificate serials, host institutions, and star-rated performance impact scores across departments.',
                placement: 'top',
            },
        ],
    },
};
