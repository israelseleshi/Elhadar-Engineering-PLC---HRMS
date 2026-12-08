import type { PageTourDefinition } from './types';

export type AdminTourKey =
    | 'import.index'
    | 'settings.index'
    | 'audit.index'
    | 'profile.edit';

export const ADMIN_TOURS: Record<AdminTourKey, PageTourDefinition> = {
    'import.index': {
        key: 'import.index',
        title: 'Bulk Excel Import & Roster Export Guide',
        subtitle: 'Download the canonical template, run a dry-run diff simulation, commit safely, or export rosters.',
        autoPromptOnFirstVisit: true,
        steps: [
            {
                id: 'import-template',
                target: '[data-tour="import-template-btn"]',
                badge: 'Step 1 • Template',
                title: 'Download Canonical Master Template',
                content:
                    'Start by downloading the official formatted .xlsx spreadsheet template so column headers, E.C./G.C. date conventions, and department mappings match validation rules cleanly.',
                placement: 'bottom',
            },
            {
                id: 'import-engine',
                target: '[data-tour="import-engine-card"]',
                badge: 'Step 2 • Dry-Run',
                title: 'Upload Workbook & Run Dry-Run Simulation',
                content:
                    'Select or drop your `.xlsx`, `.xls`, or `.csv` workbook (up to 10 MB) and run a non-destructive dry-run simulation before anything is written to the database.',
                placement: 'top',
                tip: 'Nothing is committed until you inspect the diff breakdown and click Commit Ingestion.',
            },
            {
                id: 'import-preview',
                target: '[data-tour="import-preview-panel"]',
                badge: 'Step 3 • Diff & Commit',
                title: 'Review New Inserts, Updates & Validation Warnings',
                content:
                    'Inspect exact row counts across New Personnel, Existing Profile Updates, and Validation Warnings, then click Commit Ingestion once verified.',
                placement: 'top',
            },
            {
                id: 'import-exports',
                target: '[data-tour="import-export-center"]',
                badge: 'Roster Exports',
                title: 'One-Click Filtered Excel Exports',
                content:
                    'Download live formatted Excel workbooks for the Complete Staff Master, Permanent Personnel only, Regional Project Sites, or Addis Ababa Head Office anytime.',
                placement: 'left',
            },
        ],
    },

    'settings.index': {
        key: 'settings.index',
        title: 'System & Statutory Settings Tour',
        subtitle: 'Switch seamlessly between Workplaces & Sites, Departments, and Proclamation 1156/2019 Statutory Rules.',
        autoPromptOnFirstVisit: true,
        steps: [
            {
                id: 'settings-tabs',
                target: '[data-tour="settings-tabs"]',
                badge: 'Configuration Hub',
                title: 'Three Core Configuration Domains',
                content:
                    'Switch between Workplaces & Sites, Organizational Departments, and Statutory Labor Rules. The tour visits each tab automatically so you can inspect every control.',
                placement: 'bottom',
            },
            {
                id: 'settings-workplaces',
                target: '[data-tour="settings-workplaces-panel"]',
                badge: 'Workplaces & Sites',
                title: 'Manage Head Office & Project Stations',
                content:
                    'Search and filter company sites, create new project stations, edit names/codes, or inspect staff counts assigned per workplace.',
                placement: 'top',
            },
            {
                id: 'settings-departments',
                target: '[data-tour="settings-departments-panel"]',
                badge: 'Departments',
                title: 'Departments & Linked Chat Channels',
                content:
                    'Maintain company departments, department codes, linked #channel slugs in Department Chat, and active headcount summaries.',
                placement: 'top',
            },
            {
                id: 'settings-statutory',
                target: '[data-tour="settings-statutory-panel"]',
                badge: 'Proclamation 1156/2019',
                title: 'Calibrate Statutory Leave, Probation & Payroll Rules',
                content:
                    'Adjust labor proclamation defaults (probation window, annual leave accrual, workweek, pension rates). Modified values flag immediately, can be reset before saving, and log an audit record on Save Rules.',
                placement: 'top',
                tip: 'Changing statutory rules takes effect across leave calculations and triggers an immutable security audit entry.',
            },
        ],
    },

    'audit.index': {
        key: 'audit.index',
        title: 'Immutable Security Audit Log Tour',
        subtitle: 'Filter operator activity, trace target models & IPs, and inspect before/after JSON diffs.',
        autoPromptOnFirstVisit: false,
        steps: [
            {
                id: 'audit-kpis',
                target: '[data-tour="audit-kpis"]',
                badge: 'Security Telemetry',
                title: 'Audit Volume & Operator Activity Metrics',
                content:
                    'Monitor total append-only ledger records, events logged today, master record modifications, and unique administrative operators.',
                placement: 'bottom',
            },
            {
                id: 'audit-filters',
                target: '[data-tour="audit-filters"]',
                badge: 'Forensic Filters',
                title: 'Filter by Operator, IP Address, Action & Date Range',
                content:
                    'Search by user name, IP address, or target entity, narrow down to a specific audit action type, and scope results with From/To calendar filters.',
                placement: 'bottom',
            },
            {
                id: 'audit-table',
                target: '[data-tour="audit-table"]',
                badge: 'Append-Only Ledger',
                title: 'Chronological Event & Model Trail',
                content:
                    'Every sensitive operation records exact timestamp, action classification badge, responsible operator, target model/ID, and originating IP address.',
                placement: 'top',
            },
            {
                id: 'audit-inspect',
                target: '[data-tour="audit-inspect-btn"]',
                badge: 'State Diff Viewer',
                title: 'Inspect Prior State vs. New State Field Diffs',
                content:
                    'Click Inspect on any row to open the structured comparison modal showing Prior State vs. New State values for every altered field.',
                placement: 'left',
            },
        ],
    },

    'profile.edit': {
        key: 'profile.edit',
        title: 'Account & Security Settings Tour',
        subtitle: 'Keep your login identity updated, rotate passwords, and manage account access.',
        autoPromptOnFirstVisit: false,
        steps: [
            {
                id: 'profile-info',
                target: '[data-tour="profile-info-card"]',
                badge: 'Account Identity',
                title: 'Profile Name & Verified Email Address',
                content:
                    'Update your account display name and login email address. Changing your email triggers verification if email verification is enforced.',
                placement: 'bottom',
            },
            {
                id: 'profile-password',
                target: '[data-tour="profile-password-card"]',
                badge: 'Credentials',
                title: 'Update Account Password',
                content:
                    'Rotate your password anytime by confirming your current password and saving a strong replacement.',
                placement: 'top',
            },
            {
                id: 'profile-delete',
                target: '[data-tour="profile-delete-card"]',
                badge: 'Danger Zone',
                title: 'Permanent Account Deletion',
                content:
                    'Permanently delete this user account after password confirmation. Exercise caution — deleted credentials cannot be recovered.',
                placement: 'top',
            },
        ],
    },
};
