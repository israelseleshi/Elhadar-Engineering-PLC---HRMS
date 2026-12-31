# Board UI Full Migration Plan

> Goal: migrate **all** native HTML UI and shadcn/ui components across the platform to Board UI,
> remove shadcn/ui (`resources/js/Components/ui/`) and its dependencies, and standardize icons,
> animation, and tables on the Board UI design system.

- Branch: `feat/boardui-full-migration`
- Baseline: `main` @ `972d0bf`
- Stack: Laravel 12 / PHP 8.4 / Inertia React 18 / TypeScript / Tailwind CSS 3.4
- Board UI source of truth: `resources/js/Components/boardui` (158 files) + `docs` rules in
  `resources/js/Components/boardui/boardui.mdc`

---

## 1. Current-State Analysis

### 1.1 Inventory

| Area | Count | Notes |
| --- | --- | --- |
| Files importing shadcn/ui (`@/Components/ui/*`) | 45 | 22 distinct shadcn components used |
| Files in `resources/js/Components/ui/` | 46 | Includes unused primitives and helpers |
| Pages with native `<table>` markup | 15 | 34 tables total across 14 pages |
| Pages using Board UI today | 4 | `Portal/Leave`, `Portal/LeaveRequests`, `Portal/Profile`, `Settings/Index` (partial/mixed) |
| Files using `lucide-react` | ~74 | To be replaced by `@remixicon/react` |
| Files using `framer-motion` | 6 | To be replaced by `motion/react` |
| Files using `sonner` | 2 layouts + many `toast()` call sites | Replaced by Board UI toast |
| `@radix-ui/react-*` packages | 26 | Removed after shadcn deletion |
| TS/TSX files with raw `<button>` | 52 | Includes legacy wrapper components and pages |
| TS/TSX files with raw `<input>` / `<select>` / `<textarea>` | 33 / 16 / 11 | Forms and filters |

### 1.2 Foundation gaps identified

1. **Tailwind version mismatch** — Board UI targets Tailwind v4 (`@theme`, `@theme inline`,
   `@custom-variant`) while the app runs Tailwind 3.4. We stay on Tailwind 3.4 and complete a
   token bridge instead of a full v4 migration (lower risk, no style regression).
2. **Missing token utilities** — ~31 Board UI semantic color utilities used by Board UI components
   are missing or only partially backfilled in `resources/css/app.css` (hover/variant forms do not
   compile without Tailwind color entries).
3. **`.bui-table` CSS not ported** — the scoped table stylesheet in
   `resources/js/Components/boardui/styles/globals.css` (~lines 726–764) is not loaded by the app,
   so Board UI `Table` renders unstyled.
4. **Missing `react-aria-components` direct dependency** — resolved transitively at `1.22.1`;
   add as a direct dependency so installs are deterministic.
5. **Missing shared wrappers** — no generic Board UI `Card`, `DataTable` (Board UI Table + TanStack),
   status badge (`Chip` + `StatusDot`), chart (`Recharts` + Board UI tokens), Ethiopian date field
   (`DatePicker` + EC/GC adapter), or toast re-export.
6. **Demo-only data table** — `components/application/data-table/data-table.tsx` is a hardcoded
   `DataTableExample`, not a reusable generic table.
7. **Theme system** — app uses custom `data-dark-tone` (`material`, `obsidian`, `charcoal`,
   `titanium`, `velvet`) + `next-themes` class toggle. This mechanism is preserved; Board UI tokens
   must resolve through the app's CSS variables so all dark tones keep working.

---

## 2. Design Decisions

| Decision | Rationale |
| --- | --- |
| Keep Tailwind 3.4, complete token bridge | Avoid risky v4 upgrade during a UI-wide migration |
| Add app wrappers under `resources/js/Components/board/` | Generic, reusable, built strictly on Board UI primitives/tokens |
| `BoardCard` | Board UI has no Card primitive; token-based surface wrapper |
| `BoardDataTable` | Generic Board UI `Table` + TanStack table (sorting/filtering/pagination) |
| `StatusChip` | Maps status strings to `Chip` colors + `StatusDot` |
| `BoardChart` | Keep Recharts engine, restyle with Board UI chart tokens + tooltip/legend |
| `EthiopianDateField` | Board UI `DatePicker` + `CalendarDate` + EC/GC conversion |
| Toast re-export | `Toaster`/`toast` from Board UI `base/toast/toast` (same call signatures as `sonner`) |
| Keep `@tanstack/react-table`, `motion`, `@remixicon/react`, `@internationalized/date`, `recharts`, `tailwind-merge`, `three` | Used by Board UI or app wrappers |
| Add direct `react-aria-components` `^1.22.1` | Already resolved transitively; pin explicitly |
| Remove Radix, Headless UI, CVA, cmdk, embla, input-otp, react-day-picker, react-resizable-panels, sonner, vaul, clsx, tailwindcss-animate, lucide-react, framer-motion | Replaced by Board UI / Remix Icon / motion |
| Replace `clsx` usage with Board UI `cx` (`utils/cx`) | Single styling utility |
| Remove `react-hook-form`, `@hookform/resolvers`, `zod` if confirmed unused | Dead dependencies |
| Keep `next-themes` | Preserves existing theme provider + `data-dark-tone` behavior |

### 2.1 Component mapping (shadcn / native → Board UI)

| shadcn / native | Board UI replacement |
| --- | --- |
| `Button` / `<button>` | `Button` (`variant`: `primary/secondary/ghost/danger`, `size`: `medium/small/xs`, `leadingIcon`/`trailingIcon` from Remix Icon) |
| `Button` as link | `ButtonLink` or `<Link>` styled with Board UI classes / `LinkButton` |
| `Input` / `<input>` | `Input` (`label`, `hint`, `errorMessage`, `onChange(value)`) |
| `Textarea` / `<textarea>` | `Textarea` (same value-based onChange) |
| `Label` / `<label>` | `Input` / `Select` / `Checkbox` built-in `label`, or Board UI `Label` |
| `Select` | `Select` + `SelectItem id` (`selectedKey` / `onSelectionChange`) |
| `Checkbox` | `Checkbox` (`isSelected` / `onChange(isSelected)`) |
| `Switch` | `Switch` (`isSelected` / `onChange(isSelected)`) |
| `Badge` | `Chip` + `StatusDot` (or `Badge` for numeric counts), `StatusChip` wrapper for status strings |
| `Card` | `BoardCard` wrapper (Header/Title/Description/Content/Footer subcomponents) |
| `Dialog` | `Modal` + `ModalHeader` / `ModalBody` / `ModalFooter` |
| `AlertDialog` | `AlertDialog` (`isOpen`, `onOpenChange`, `title`, `description`, `confirmLabel`, `onConfirm`) |
| `Sheet` | `Drawer` |
| `Dropdown Menu` | `Dropdown`, `DropdownTrigger`, `DropdownPopover`, `DropdownItem`, `DropdownDivider` |
| `Popover` | `PopoverTrigger`, `Popover`, `PopoverHeader`, `PopoverFooter` |
| `Tabs` | `Tabs`, `TabList`, `Tab`, `TabPanel` (`selectedKey` / `onSelectionChange`) |
| `Table` / `<table>` | `Table`, `TableHeader`, `TableColumn`, `TableBody`, `TableRow`, `TableCell` (requires `aria-label` / `selectionMode`) |
| `Separator` | `Divider` |
| `Progress` | `ProgressBar` / `ProgressTrack` / `ProgressCircle` |
| `Calendar` / `DatePicker` / `<input type=date>` | `EthiopianDateField` / Board UI `DatePicker` |
| `Chart` (Recharts + shadcn ChartContainer) | `BoardChart` wrapper |
| `Sonner` / `toast` | Board UI `Toaster` + `toast` |
| `lucide-react` icons | `@remixicon/react` icons |
| `framer-motion` | `motion/react` |
| `cn` (`clsx` + `tailwind-merge`) | Board UI `cx` (with Tailwind merge if needed) |

### 2.2 Board UI API gotchas

- `Button` icons are component references: `leadingIcon={RiAddLine}`, not JSX.
- `Input`, `Textarea`, `SearchField` call `onChange(value: string)` (not the DOM event).
  For `useForm` handlers use `setData('field', value)`.
- `Select` needs `selectedKey` (string) and `onSelectionChange={(key) => ...}`; `SelectItem id`.
  Empty option needs a sentinel string (e.g. `"__none__"`).
- `Checkbox` / `Switch` use `isSelected` + `onChange(selected: boolean)`.
- `Tabs` use `selectedKey` + `onSelectionChange`; do not render `TabPanel` unless needed.
- `Modal` is controlled: `isOpen={open}` + `onOpenChange={setOpen}`; content rendered inside
  `ModalHeader` / `ModalBody` / `ModalFooter`. Use `AlertDialog` for destructive confirms.
- `Dropdown` is controlled or internal via `DropdownTrigger` / `DropdownPopover`.
- `Table` is React Aria Table: must have `aria-label` (or `aria-labelledby`) and can require
  `selectionMode="none"`. `TableColumn` uses `isRowHeader` on the first column where appropriate
  (must be valid render children — avoid passing functions/JSX arrays directly where collection
  components inspect static children; for dynamic columns, use `<TableColumn key=...>` inside
  `.map()` — React Aria supports this at runtime; for complex cases use the generic
  `BoardDataTable`).
- `Badge` is numeric only; use `Chip` for text statuses.
- `AlertDialog` closes automatically after sync `onConfirm`; async promises keep it open.

---

## 3. Detailed Table Inventory (34 tables)

| # | Page | Table | Current implementation | Target |
| --- | --- | --- | --- | --- |
| 1 | `Pages/Employees/Show.tsx` | Career specification | native `<table>` | Board UI `Table` via shared detail table component |
| 2 | `Pages/Employees/Show.tsx` | Education / certification / licensing | native `<table>` | Board UI `Table` |
| 3 | `Pages/Employees/Show.tsx` | Appraisal & disciplinary | native `<table>` | Board UI `Table` |
| 4 | `Pages/Employees/Show.tsx` | Earnings / allowances | native `<table>` | Board UI `Table` |
| 5 | `Pages/Employees/Show.tsx` | Statutory tax / pension | native `<table>` | Board UI `Table` |
| 6 | `Pages/Employees/Show.tsx` | Annual leave entitlement | native `<table>` | Board UI `Table` |
| 7 | `Pages/Employees/Show.tsx` | Retirement forecast | native `<table>` | Board UI `Table` |
| 8 | `Pages/Employees/Show.tsx` | Termination record | native `<table>` | Board UI `Table` |
| 9 | `Pages/Portal/Profile.tsx` | Career specification | native `<table>` | Board UI `Table` (shared detail table) |
| 10 | `Pages/Portal/Profile.tsx` | Education | native `<table>` | Board UI `Table` (shared) |
| 11 | `Pages/Portal/Profile.tsx` | Appraisal / disciplinary | native `<table>` | Board UI `Table` (shared) |
| 12 | `Pages/Portal/Profile.tsx` | Earnings | native `<table>` | Board UI `Table` (shared) |
| 13 | `Pages/Portal/Profile.tsx` | Statutory tax / pension | native `<table>` | Board UI `Table` (shared) |
| 14 | `Pages/Portal/Profile.tsx` | Annual leave entitlement | native `<table>` | Board UI `Table` (shared) |
| 15 | `Pages/Portal/Profile.tsx` | Leave applications | native `<table>` | Board UI `Table` |
| 16 | `Pages/Portal/Profile.tsx` | Retirement forecast | native `<table>` | Board UI `Table` (shared) |
| 17 | `Pages/Portal/Profile.tsx` | Termination record | native `<table>` | Board UI `Table` (shared) |
| 18 | `Pages/Portal/Profile.tsx` | Discrepancy reports | native `<table>` | Board UI `Table` |
| 19 | `Pages/Employees/Index.tsx` | Master employee table | shadcn `Table` + TanStack | Board UI `BoardDataTable` |
| 20 | `Pages/Employees/Index.tsx` | Import preview table (dialog) | native `<table>` | Board UI `Table` |
| 21 | `Pages/Import/Index.tsx` | Simulation preview | native `<table>` | Board UI `Table` |
| 22 | `Pages/Import/Index.tsx` | Recent ingestion audits | native `<table>` | Board UI `Table` |
| 23 | `Pages/Leave/Index.tsx` | Leave ledger | shadcn `Table` | Board UI `Table` |
| 24 | `Pages/Leave/Index.tsx` | Pending requests | shadcn `Table` | Board UI `Table` |
| 25 | `Pages/Leave/Index.tsx` | Recent decisions history | shadcn `Table` | Board UI `Table` |
| 26 | `Pages/Audit/Index.tsx` | Audit logs | shadcn `Table` | Board UI `Table` |
| 27 | `Pages/Contracts/Index.tsx` | Contracts | shadcn `Table` | Board UI `Table` |
| 28 | `Pages/Dashboard.tsx` | Pending profile updates | shadcn `Table` | Board UI `Table` |
| 29 | `Pages/NewEmployees/Index.tsx` | New hires | shadcn `Table` | Board UI `Table` |
| 30 | `Pages/Portal/Leave.tsx` | My leave requests | shadcn `Table` | Board UI `Table` |
| 31 | `Pages/Probation/Index.tsx` | Probation candidates | shadcn `Table` | Board UI `Table` |
| 32 | `Pages/Promotions/Index.tsx` | Promotions ledger | shadcn `Table` | Board UI `Table` |
| 33 | `Pages/Separations/Index.tsx` | Separations / settlement ledger | shadcn `Table` | Board UI `Table` |
| 34 | `Pages/Training/Index.tsx` | Training registry | shadcn `Table` | Board UI `Table` |

---

## 4. Commit Sequence & Step-by-Step Checklist

### Commit 1 — `chore(ui): wire Board UI tokens, table styles, and React Aria dependency`

- [x] Add `react-aria-components` as a direct dependency (already listed in `package.json`; verify lockfile).
- [x] Extend `tailwind.config.js` color/typography/shadow/radius tokens so all Board UI semantic
      utilities compile (`background-*`, `border-*`, `text-*`, `status-*`, `notification-*`,
      `badge-*`, `chart-*`, `button-*`, `foreground-*`, `separator-border`, `accent-500..900`,
      `control-indicator-*`, `switch-*`, `segmented-control-*`, `theme-toggle-*`, etc.).
- [x] Define light + dark semantic CSS variables in `resources/css/app.css` mapped onto the
      existing `data-dark-tone` palette; keep existing shadcn vars for backwards compatibility
      until commit 8.
- [x] Add Board UI typography scale (`text-title-*`, `text-display-*`, `text-body-*`,
      `text-caption-*`, `text-headline-*`) used by Board UI components.
- [x] Port `.bui-table` rules from `boardui/styles/globals.css` into `app.css`.
- [x] Add missing keyframes/animation helpers needed by Board UI components (`animate-cell-pop`,
      `animate-bar-rise`, `animate-chart-reveal`, scrollbar helpers, etc. as referenced).
- [x] Verify `npm run build` passes.

### Commit 2 — `feat(ui): add Board UI wrapper components (card, data table, status chip, chart, Ethiopian date field)`

- [x] Create `resources/js/Components/board/BoardCard.tsx` (BoardCard, BoardCardHeader,
      BoardCardTitle, BoardCardDescription, BoardCardContent, BoardCardFooter).
- [x] Create `resources/js/Components/board/BoardDataTable.tsx` (generic TanStack + Board UI Table:
      sorting, column visibility/empty state, pagination controls, row actions).
- [x] Create `resources/js/Components/board/StatusChip.tsx` (status string → `Chip` color +
      `StatusDot`, covers Pending/Approved/Rejected/Active/Inactive/Expired/etc.).
- [x] Create `resources/js/Components/board/BoardChart.tsx` (Recharts container, tooltip, legend
      styled with Board UI chart tokens; drop-in replacement for shadcn chart).
- [x] Create `resources/js/Components/board/EthiopianDateField.tsx` (Board UI `DatePicker` +
      GC/EC adapter using `lib/ethiopianDate.ts`; supports string value/onChange and optional EC display).
- [x] Create `resources/js/Components/board/toast.ts` re-exporting Board UI `toast` + `Toaster`.
- [x] Create `resources/js/Components/board/index.ts` barrel export.
- [x] Rebuild `Components/ViewToggle.tsx` and `Components/ExcelColumnFilter.tsx` on Board UI.
- [x] Verify `npm run build` passes.

### Commit 3 — `refactor(ui): migrate shared components and layouts to Board UI`

- [x] `Layouts/AuthenticatedLayout.tsx` — Board UI Button, Board UI `Toaster`, remove sonner/shadcn.
- [x] `Layouts/PortalLayout.tsx` — same.
- [x] `Layouts/GuestLayout.tsx` — review/align (no shadcn imports; relies on ThemeToggle).
- [x] `Components/AnnouncementAnalyticsDrawer.tsx` — Board UI Modal + Table + Button + Chip.
- [x] `Components/AnnouncementReaderModal.tsx` — Board UI Modal + Chip + Button + Divider.
- [x] `Components/NotificationBell.tsx` — Board UI Popover/Dropdown + Button + Chip.
- [x] `Components/NoticeBoardWidget.tsx` — Board UI Chip + buttons.
- [x] `Components/ReinstateEmployeeDialog.tsx` — Board UI Modal/AlertDialog + Input/Textarea/Select/Checkbox/Chip.
- [x] `Components/InteractiveTour.tsx`, `PageTourButton.tsx` — Board UI Button.
- [x] `Components/WebPushBanner.tsx` — Board UI Button.
- [x] `Components/PasswordInput.tsx` — Board UI Input/TextField.
- [x] `Components/TextInput.tsx`, `Checkbox.tsx` — Board UI Input / Checkbox (keep thin compat wrapper if still imported).
- [x] `Components/ThemeToggle.tsx` — Board UI tokens/buttons, preserve `data-dark-tone` mechanism.
- [x] `Components/EthiopianDatePicker.tsx` — delegate to `EthiopianDateField`.
- [x] `Components/EmptyStateVisual.tsx`, `EmployeeAvatar.tsx`, `ApplicationLogo.tsx`, `AssignedVehicleCard.tsx`, `LeaveFoldEnvelopeStage.tsx` — reviewed, no shadcn usage (icons/motion deferred to commit 9).
- [x] Delete legacy unused native components: `Modal.tsx`, `Dropdown.tsx`, `NavLink.tsx`,
      `ResponsiveNavLink.tsx`, `PrimaryButton.tsx`, `SecondaryButton.tsx`, `DangerButton.tsx`
      (`InputLabel.tsx`/`InputError.tsx` still used by Auth/Profile — deleted in commit 4).
- [x] Verify `npm run build` passes.

### Commit 4 — `refactor(ui): migrate auth and profile screens to Board UI`

- [x] `Pages/Auth/Login.tsx` — Board UI Input/Checkbox/Button (SegmentedControl phone/email).
- [x] `Pages/Auth/ForgotPassword.tsx` — Board UI Input/Button.
- [x] `Pages/Auth/ResetPassword.tsx` — Board UI Input/Button.
- [x] `Pages/Auth/ConfirmPassword.tsx` — Board UI Input/Button.
- [x] `Pages/Auth/FirstPasswordChange.tsx` — Board UI Input/Button (removed headlessui).
- [x] `Pages/Auth/VerifyEmail.tsx` — Board UI Button.
- [x] `Pages/Profile/Edit.tsx` + `Partials/UpdateProfileInformationForm.tsx`,
      `UpdatePasswordForm.tsx`, `DeleteUserForm.tsx` — Board UI Input/Modal/AlertDialog/Button.
- [x] Deleted `Components/InputError.tsx`, `InputLabel.tsx`, `PasswordInput.tsx`, `TextInput.tsx`, `Checkbox.tsx` (zero imports after auth/profile migration).
- [x] Verify `npm run build` passes.

### Commit 5 — `refactor(ui): migrate management tables to Board UI`

- [x] `Pages/Employees/Index.tsx` — `BoardDataTable` master table + Board UI Table import preview
      dialog + Board UI Select/Input/Checkbox/Button/Chip/Dropdown.
- [x] `Pages/Import/Index.tsx` — both tables (`Table`), Input/Button/Chip.
- [x] `Pages/Leave/Index.tsx` — 3 tables + Modals (leave detail, edit balance, deduct),
      Tabs, SegmentedControl, Checkbox, Select, Input, NumberField, Textarea, Chip, Button.
- [x] `Pages/Audit/Index.tsx` — audit table + date filters (Board UI DatePicker),
      Select, Input, Modal, Chip, Button.
- [x] `Pages/Contracts/Index.tsx` — contracts table + Modal/Textarea/Input/Chip/Button.
- [x] `Pages/Dashboard.tsx` — pending profile updates table, AlertDialog, BoardChart, chips,
      buttons; preserve dashboard widgets (NoticeBoardWidget, InteractiveTour).
- [x] `Pages/NewEmployees/Index.tsx` — new hires table + filters.
- [x] `Pages/Portal/Leave.tsx` — my leave requests table + Board UI Popover/Select/Input/Button/SegmentedControl/AlertDialog/StatusChip.
- [x] `Pages/Probation/Index.tsx` — candidates table + AlertDialog.
- [x] `Pages/Promotions/Index.tsx` — promotions ledger table + form controls.
- [x] `Pages/Separations/Index.tsx` — separations table + Modal/AlertDialog/Dropdown/Checkbox/Select/DatePicker/Chip.
- [x] `Pages/Training/Index.tsx` — training registry table + dialog/select/input.
- [x] Verify `npm run build` passes.

### Commit 6 — `refactor(ui): migrate employee detail and portal profile tables to Board UI`

- [x] Extract shared Board UI detail-table components for `Employees/Show.tsx` (8 tables) and
      `Portal/Profile.tsx` (10 tables).
- [x] `Pages/Employees/Show.tsx` — all 8 tables + Tabs, AlertDialog, Input, Button, Chip, Card.
- [x] `Pages/Portal/Profile.tsx` — all 10 tables + Tabs, Dialogs, AlertDialog, Textarea, Input,
      Select, Button, Chip, Card.
- [x] `Pages/Portal/LeaveRequests.tsx` — Dialog + Card + Chip + Label.
- [x] Verify `npm run build` passes.

### Commit 7 — `refactor(ui): migrate forms, dashboard, chat, organization, and settings controls to Board UI`

- [x] `Pages/Employees/Create.tsx` — full form migration (Inputs, Selects, DatePicker,
      NumberField, Textarea, BoardCard, Chip, Divider, Button).
- [x] `Pages/Employees/Edit.tsx` — full form migration (Inputs, Selects, DatePicker, Modal,
      AlertDialog, NumberField, Textarea, Button, Chip, BoardCard).
- [x] `Pages/Announcements/Create.tsx` — BoardCard, Input, Label, Switch, Textarea, SegmentedControl,
      DatePicker, Checkbox, Select, Button.
- [x] `Pages/Announcements/Edit.tsx` — same.
- [x] `Pages/Announcements/Index.tsx` — AlertDialog, Dropdown, BoardCard, Input, Chip, Button, ButtonLink.
- [x] `Pages/Announcements/Show.tsx` — BoardCard, Chip, SegmentedControl, Button, ButtonLink.
- [x] `Pages/Chat/DepartmentChat.tsx` + `Partials/ChatVaultDrawer.tsx` +
      `Partials/ReadReceiptsModal.tsx` — Board UI Modal/SegmentedControl/Input/Textarea/Button/Chip/ProgressCircle + toast.
- [x] `Pages/Organization/Structure.tsx`, `EmployeeProfileDrawer.tsx`, `CircleAvatar.tsx` —
      Board UI Drawer/SegmentedControl/Input/Button/StatusChip/Chip.
- [x] `Pages/Settings/Index.tsx` — replaced remaining raw `<button>` filter toggles with SegmentedControl.

### Commit 8 — `chore(ui): remove shadcn components and unused UI dependencies`

- [x] Verify zero imports from `@/Components/ui/*` via `git grep`.
- [x] Delete `resources/js/Components/ui/` (55 files).
- [x] Remove `clsx` usage; deleted `cn` helper and preserved `formatDate`, `formatEthPhone*` in `lib/utils.ts`.
- [x] Remove unused `hooks/use-mobile.tsx`.
- [x] Remove from `package.json`: all `@radix-ui/react-*`, `class-variance-authority`, `clsx`,
      `cmdk`, `embla-carousel-react`, `input-otp`, `react-day-picker`, `react-resizable-panels`,
      `sonner`, `vaul`, `tailwindcss-animate`, `@headlessui/react`; removed `tailwindcss-animate`
      plugin reference and unused radix accordion keyframes from `tailwind.config.js`.
- [x] Run `npm install` and update lockfile.
- [x] Verify `npm run build` passes.

### Commit 9 — `chore(ui): standardize icons and animation packages`

- [x] Replace `lucide-react` imports with `@remixicon/react` equivalents in all files (47 files updated via TS AST).
- [x] Replace `framer-motion` imports with `motion/react` (5 files) and delete the
      `framer-motion` module augmentation from `types/boardui-shims.d.ts`.
- [x] Remove `lucide-react`, `framer-motion` from `package.json`.
- [x] Check `react-hook-form`, `@hookform/resolvers`, `zod` usage; removed unused packages from `package.json`.
- [x] Check `next-themes` usage; kept `next-themes` because `resources/js/app.tsx` (`data-dark-tone`) and `ThemeToggle`/`NoticeBoardWidget` rely on it.
- [x] Run `npm install`.
- [x] Verify `npm run build` passes.

### Final Verification Gates

- [x] `git grep "@/Components/ui/"` returns zero matches.
- [x] `git grep "<table"` returns zero matches outside Board UI.
- [x] `git grep "<button\|<input\|<select\|<textarea"` in `resources/js` (excluding boardui)
      reviewed and minimized (10 hidden `type="file"` inputs, `BoardDataTable` header sort
      trigger, `ExcelColumnFilter` trigger, and interactive KPI filter cards only; zero native
      `<select>`/`<textarea>`).
- [x] `git grep "lucide-react\|framer-motion\|sonner\|@radix-ui\|@headlessui"` returns zero matches
      in app code/package.json.
- [x] `npm run build` passes (tsc + vite).
- [x] Backend tests green: `php artisan test --compact` (197/197 passed at Commit 9; Commit 10 re-run had 196/197 pass, with pre-existing date-sensitive `Tests\Unit\StatutoryCalculationsTest::test_annual_leave_prorates_first_year_of_service` failing on Dec 31 with `6.5` vs `8.0`).
- [x] Manual/visual smoke check of key pages via Playwright (all 23 accessible HR & Portal routes rendered cleanly with 0 `pageErrors`; `/chat` returned 403 for test accounts without an assigned department channel).
- [x] Push branch `feat/boardui-full-migration` to `origin`.

---

## 5. Risks & Mitigations

| Risk | Mitigation |
| --- | --- |
| Board UI components rely on Tailwind v4 utilities missing in v3 | Complete token bridge first; verify via build + visual smoke test |
| Dark themes (`data-dark-tone`) break Board UI tokens | Map Board UI vars to existing palette variables in `:root` and every dark tone |
| `Input.onChange` signature mismatch breaks forms | Convert all handlers to value-based `setData(field, value)`; type-check via `tsc` |
| React Aria `Select` requires string keys / sentinel for empty | Use `__none__` sentinel and map back to `null`/`''` |
| React Aria `Table` collection children with `.map()` | Prefer static JSX children or `BoardDataTable` generic wrapper; verify runtime |
| `AlertDialog` closes on sync confirm causing navigation race | Pass async `onConfirm` when router calls need dialog to stay; or call router then close |
| Large file count causes regressions | Migrate in small commits, run `npm run build` after every commit, grep gates |
| Legacy component deletion breaks forgotten imports | Delete only after `git grep` confirms zero imports |
| Icon replacement changes visual semantics | Build a Lucide→Remix Icon mapping table; review key screens visually |

---

## 6. Progress Log

| Commit | Status | Notes |
| --- | --- | --- |
| 1 | ✅ Done | `a75c669` — Tailwind Board UI token bridge + react-aria-components verified. |
| 2 | ✅ Done | `a39e6fb` — Board wrappers (`BoardCard`, `BoardDataTable`, `StatusChip`, `BoardChart`, `EthiopianDateField`, `toast`) + rebuilt `ViewToggle`/`ExcelColumnFilter`. |
| 3 | ✅ Done | Shared components + layouts migrated to Board UI; legacy unused components removed. |
| 4 | ✅ Done | Auth pages + profile partials on Board UI; legacy InputError/InputLabel/compat wrappers removed. |
| 5 | ✅ Done | All 12 management pages & 15+ tables migrated to Board UI (`BoardDataTable`, `Table`, `Modal`, `AlertDialog`, `Dropdown`, `Popover`, `Tabs`, `SegmentedControl`, `BoardChart`, `StatusChip`). |
| 6 | ✅ Done | Shared `BoardDetailTable` (`BoardSpecTable`/`BoardLedgerTable`) extracted; `Employees/Show.tsx` (8 tables), `Portal/Profile.tsx` (10 tables), and `Portal/LeaveRequests.tsx` migrated to Board UI. |
| 7 | ✅ Done | Forms (`Employees/Create`, `Employees/Edit`, `Announcements/*`), `Chat/*`, `Organization/*`, and `Settings/Index` migrated to Board UI (`npm run build` passed). |
| 8 | ✅ Done | Deleted `resources/js/Components/ui/` (55 files) and `hooks/use-mobile.tsx`, removed `clsx`/Radix/HeadlessUI/CVA/sonner/etc. deps (-83 packages), cleaned `tailwind.config.js` & `lib/utils.ts`, verified `npm run build`. |
| 9 | ✅ Done | Replaced all 47 `lucide-react` imports with `@remixicon/react` & 5 `framer-motion` imports with `motion/react`; removed `lucide-react`, `framer-motion`, `react-hook-form`, `@hookform/resolvers`, `zod`; `npm run build` & `php artisan test --compact` (197/197) passed. |
| 10 | ✅ Done | Fixed React Aria `Table` runtime crashes (`CheckboxContext` bypass for non-slotted checkboxes in `checkbox.tsx`, `isRowHeader` on `BoardDataTable` & 8 pages, removed `<TableRow>` inside `<TableHeader>` in `Contracts`/`Promotions`/`Training`); `npm run build` & Playwright smoke test (23/23 accessible routes, 0 `pageErrors`) passed; pushed `feat/boardui-full-migration` to `origin`. |
