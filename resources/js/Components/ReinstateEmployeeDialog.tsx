import React, { useEffect, useMemo } from 'react';
import { useForm } from '@inertiajs/react';
import { toast } from '@/Components/board/toast';
import {
    Modal,
    ModalBody,
    ModalFooter,
    ModalHeader,
} from '@/Components/boardui/components/base/modal/modal';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Input } from '@/Components/boardui/components/base/input/input';
import { Textarea } from '@/Components/boardui/components/base/textarea/textarea';
import { Checkbox } from '@/Components/boardui/components/base/checkbox/checkbox';
import { Chip } from '@/Components/boardui/components/base/badges/chip';
import { Select, SelectItem } from '@/Components/boardui/components/base/select/select';
import {
    SegmentedControl,
    SegmentedControlItem,
} from '@/Components/boardui/components/base/segmented-control/segmented-control';
import { gcToEc, ecToGc, formatEthiopianDisplay } from '@/lib/ethiopianDate';
import {
    RiRestartLine,
    RiUserFollowLine,
    RiShieldCheckLine,
    RiMoneyDollarBoxLine,
} from '@remixicon/react';

export interface ReinstateTargetEmployee {
    id: number;
    file_no: string;
    full_name: string;
    status: string;
    department_id?: number | null;
    department_name?: string | null;
    position?: string | null;
    work_place?: string | null;
    employment_type?: string | null;
    contract_type?: string | null;
    current_basic_salary?: number | null;
}

export interface ReinstateSeparationSummary {
    id?: number;
    separation_type: string;
    effective_date: string;
    reason?: string | null;
    severance_amount?: number;
    leave_payout_amount?: number;
    severance_paid?: boolean;
}

export interface DepartmentOption {
    id: number;
    name: string;
}

export interface WorkplaceOption {
    value: string;
    label: string;
    type?: string;
}

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    employee: ReinstateTargetEmployee | null;
    separation?: ReinstateSeparationSummary | null;
    departments: DepartmentOption[];
    workplaces: WorkplaceOption[];
}

export default function ReinstateEmployeeDialog({
    open,
    onOpenChange,
    employee,
    separation,
    departments,
    workplaces,
}: Props) {
    const todayGc = useMemo(() => new Date().toISOString().split('T')[0], []);

    const computeEcFormatted = (gcDate: string) => {
        const ec = gcToEc(gcDate);
        if (!ec) return '';
        const [y, m, d] = ec.split('-');
        return `${d}/${m}/${y}`;
    };

    const { data, setData, post, processing, errors, reset, clearErrors, setError } = useForm({
        mode: 'rehire' as 'rehire' | 'rescind',
        reason: '',
        status: 'Probation' as 'Probation' | 'Permanent' | 'Contract',
        rehire_date: todayGc,
        rehire_date_ec: computeEcFormatted(todayGc),
        department_id: '',
        position: '',
        work_place: 'Head Office',
        employment_type: 'Non-Managerial' as 'Non-Managerial' | 'Managerial',
        contract_type: 'Permanent' as 'Permanent' | 'Contract' | 'Daily',
        contract_end_date: '',
        bridge_prior_tenure: false,
        reset_leave_balance: true,
        reactivate_user: true,
        update_salary: false,
        basic_salary: '',
        responsibility_allowance: '0',
        project_allowance: '0',
        position_allowance: '0',
        transport_allowance: '0',
        house_allowance: '0',
        mobile_allowance: '0',
    });

    useEffect(() => {
        if (!open || !employee) return;
        clearErrors();

        const defaultDept = employee.department_id
            ? String(employee.department_id)
            : departments[0]
            ? String(departments[0].id)
            : '';

        const defaultWorkplace =
            employee.work_place ||
            workplaces.find((w) => w.value)?.value ||
            'Head Office';

        const defaultEmpType =
            employee.employment_type === 'Managerial' ? 'Managerial' : 'Non-Managerial';
        const defaultContractType =
            employee.contract_type === 'Contract' || employee.contract_type === 'Daily'
                ? employee.contract_type
                : 'Permanent';

        setData({
            mode: 'rehire',
            reason: '',
            status: defaultContractType === 'Contract' ? 'Contract' : 'Probation',
            rehire_date: todayGc,
            rehire_date_ec: computeEcFormatted(todayGc),
            department_id: defaultDept,
            position: employee.position || '',
            work_place: defaultWorkplace,
            employment_type: defaultEmpType,
            contract_type: defaultContractType,
            contract_end_date: '',
            bridge_prior_tenure: false,
            reset_leave_balance: true,
            reactivate_user: true,
            update_salary: false,
            basic_salary:
                employee.current_basic_salary && Number(employee.current_basic_salary) > 0
                    ? String(employee.current_basic_salary)
                    : '',
            responsibility_allowance: '0',
            project_allowance: '0',
            position_allowance: '0',
            transport_allowance: '0',
            house_allowance: '0',
            mobile_allowance: '0',
        });
    }, [open, employee, departments, workplaces, todayGc]);

    const handleGcDateChange = (val: string) => {
        const formattedEc = computeEcFormatted(val);
        setData((prev) => ({
            ...prev,
            rehire_date: val,
            rehire_date_ec: formattedEc || prev.rehire_date_ec,
        }));
    };

    const handleEcDateChange = (val: string) => {
        const parts = val.split('/');
        let syncedGc = '';
        if (parts.length === 3 && parts[2].length === 4) {
            syncedGc = ecToGc(`${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`) || '';
        }
        setData((prev) => ({
            ...prev,
            rehire_date_ec: val,
            rehire_date: syncedGc || prev.rehire_date,
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!employee) return;

        clearErrors();
        const nextErrors: Record<string, string> = {};
        if (!data.rehire_date) {
            nextErrors.rehire_date = 'Rehire date is required.';
        }
        if (data.mode === 'rehire') {
            if (!data.department_id) {
                nextErrors.department_id = 'Department is required.';
            }
            if (!data.position.trim()) {
                nextErrors.position = 'Position / job title is required.';
            }
            if (!data.work_place) {
                nextErrors.work_place = 'Workplace is required.';
            }
            if (data.status === 'Contract' && !data.contract_end_date) {
                nextErrors.contract_end_date = 'Contract expiration date is required.';
            }
            if (data.update_salary && (!data.basic_salary || Number(data.basic_salary) <= 0)) {
                nextErrors.basic_salary = 'Basic salary is required.';
            }
        }
        if (!data.reason.trim()) {
            nextErrors.reason = 'Reinstatement reason is required.';
        }
        if (Object.keys(nextErrors).length > 0) {
            Object.entries(nextErrors).forEach(([field, message]) => {
                setError(field as keyof typeof data, message);
            });
            toast.error('Please review highlighted reinstatement fields.');
            return;
        }

        post(route('employees.reinstate', employee.id), {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
                reset();
                toast.success(
                    data.mode === 'rescind'
                        ? `Separation rescinded and ${employee.full_name} restored to active status.`
                        : `${employee.full_name} reinstated as ${data.status}.`
                );
            },
            onError: () => {
                toast.error('Please review highlighted reinstatement fields.');
            },
        });
    };

    if (!employee) return null;

    const totalSettlement =
        Number(separation?.severance_amount || 0) + Number(separation?.leave_payout_amount || 0);
    const basicNum = Number(data.basic_salary || 0);
    const pensionEmp = Math.round(basicNum * 0.07 * 100) / 100;
    const pensionComp = Math.round(basicNum * 0.11 * 100) / 100;

    return (
        <Modal
            isOpen={open}
            onOpenChange={onOpenChange}
            size="lg"
            aria-label="Reinstate / Rehire Separated Employee"
            className="max-h-[90vh]"
        >
            <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-4" noValidate>
                <ModalHeader
                    title="Reinstate / Rehire Separated Employee"
                    description="Restore an exited employee onto active payroll & chat while preserving immutable separation & payout records."
                    icon={RiUserFollowLine}
                />

                <ModalBody className="space-y-4">
                    {/* Prior Separation Snapshot */}
                    <div className="p-3.5 rounded-xl bg-muted/40 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-sm text-text-primary">{employee.full_name}</span>
                                <Chip variant="caption" color="gray" className="font-mono">
                                    {employee.file_no}
                                </Chip>
                            </div>
                            <p className="text-muted-foreground mt-0.5">
                                {separation
                                    ? `Prior Exit: ${separation.separation_type.replace(/_/g, ' ')} on ${separation.effective_date}`
                                    : `Status: ${employee.status} (${employee.department_name || 'Operations'})`}
                            </p>
                        </div>
                        {separation && totalSettlement > 0 && (
                            <Chip
                                variant="caption"
                                color={separation.severance_paid ? 'lime' : 'yellow'}
                                className="shrink-0"
                            >
                                {separation.severance_paid ? 'Prior Settlement Disbursed' : 'Prior Settlement Unpaid'}
                            </Chip>
                        )}
                    </div>

                    {/* Mode Switcher */}
                    <SegmentedControl
                        aria-label="Reinstatement mode"
                        selectedKeys={new Set([data.mode])}
                        onSelectionChange={(keys) => {
                            const next = Array.from(keys)[0];
                            if (next === 'rehire' || next === 'rescind') {
                                setData('mode', next);
                            }
                        }}
                        className="grid w-full grid-cols-2"
                    >
                        <SegmentedControlItem id="rehire" className="gap-1.5 py-2">
                            <RiUserFollowLine className="w-3.5 h-3.5" aria-hidden />
                            <span>New Rehire Stint</span>
                        </SegmentedControlItem>
                        <SegmentedControlItem id="rescind" className="gap-1.5 py-2">
                            <RiRestartLine className="w-3.5 h-3.5" aria-hidden />
                            <span>Rescind Mistaken Separation</span>
                        </SegmentedControlItem>
                    </SegmentedControl>

                    {data.mode === 'rescind' ? (
                        <div className="p-4 rounded-xl bg-status-yellow-background border border-status-yellow-text/25 text-xs space-y-1.5">
                            <p className="font-semibold text-text-primary flex items-center gap-1.5">
                                <RiShieldCheckLine className="w-4 h-4 text-status-yellow-text" />
                                <span>Administrative Reversal</span>
                            </p>
                            <p className="text-muted-foreground leading-relaxed">
                                Restores the employee to their prior active status, keeps original employment date &amp; seniority intact, and marks this separation record as <strong>Rescinded</strong> (excluded from active turnover liability while preserved in the audit log).
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Target Status & Dates */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <Select
                                        label="Rehire Status"
                                        isRequired
                                        selectedKey={data.status}
                                        onSelectionChange={(key) => {
                                            if (key == null) return;
                                            const val = String(key) as 'Probation' | 'Permanent' | 'Contract';
                                            setData((prev) => ({
                                                ...prev,
                                                status: val,
                                                contract_type: val === 'Contract' ? 'Contract' : prev.contract_type,
                                            }));
                                        }}
                                        triggerClassName="h-10"
                                    >
                                        <SelectItem id="Probation" textValue="Probation (60 Working Days)">
                                            Probation (60 Working Days)
                                        </SelectItem>
                                        <SelectItem id="Permanent" textValue="Permanent (Direct Confirm)">
                                            Permanent (Direct Confirm)
                                        </SelectItem>
                                        <SelectItem id="Contract" textValue="Fixed-Term Contract">
                                            Fixed-Term Contract
                                        </SelectItem>
                                    </Select>
                                    {errors.status && <p className="text-[11px] text-destructive mt-1">{errors.status}</p>}
                                </div>

                                <div>
                                    <Input
                                        label="Rehire Date (G.C.)"
                                        isRequired
                                        type="date"
                                        value={data.rehire_date}
                                        onChange={handleGcDateChange}
                                        fieldClassName="h-10"
                                    />
                                    {errors.rehire_date && <p className="text-[11px] text-destructive mt-1">{errors.rehire_date}</p>}
                                </div>

                                <div>
                                    <Input
                                        label="Rehire Date (E.C.)"
                                        value={data.rehire_date_ec}
                                        onChange={handleEcDateChange}
                                        placeholder="DD/MM/YYYY"
                                        fieldClassName="h-10"
                                        inputClassName="font-mono"
                                    />
                                    {data.rehire_date && (
                                        <p className="text-[10px] text-primary mt-0.5 truncate">
                                            {formatEthiopianDisplay(gcToEc(data.rehire_date))}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Placement */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <Select
                                        label="Department"
                                        isRequired
                                        selectedKey={data.department_id || null}
                                        onSelectionChange={(key) =>
                                            setData('department_id', key == null ? '' : String(key))
                                        }
                                        placeholder="Select department"
                                        triggerClassName="h-10"
                                    >
                                        {departments.map((dept) => (
                                            <SelectItem key={dept.id} id={String(dept.id)} textValue={dept.name}>
                                                {dept.name}
                                            </SelectItem>
                                        ))}
                                    </Select>
                                    {errors.department_id && <p className="text-[11px] text-destructive mt-1">{errors.department_id}</p>}
                                </div>

                                <div>
                                    <Input
                                        label="Position / Job Title"
                                        isRequired
                                        value={data.position}
                                        onChange={(val) => setData('position', val)}
                                        placeholder="e.g. Site Engineer"
                                        fieldClassName="h-10"
                                    />
                                    {errors.position && <p className="text-[11px] text-destructive mt-1">{errors.position}</p>}
                                </div>

                                <div>
                                    <Select
                                        label="Workplace / Station"
                                        isRequired
                                        selectedKey={data.work_place || null}
                                        onSelectionChange={(key) =>
                                            setData('work_place', key == null ? '' : String(key))
                                        }
                                        placeholder="Select workplace"
                                        triggerClassName="h-10"
                                    >
                                        {workplaces.map((wp) => (
                                            <SelectItem key={wp.value} id={wp.value} textValue={wp.label}>
                                                {wp.label}
                                            </SelectItem>
                                        ))}
                                    </Select>
                                    {errors.work_place && <p className="text-[11px] text-destructive mt-1">{errors.work_place}</p>}
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <Select
                                            label="Tier"
                                            selectedKey={data.employment_type}
                                            onSelectionChange={(key) => {
                                                if (key == null) return;
                                                setData(
                                                    'employment_type',
                                                    String(key) as 'Non-Managerial' | 'Managerial',
                                                );
                                            }}
                                            triggerClassName="h-10"
                                        >
                                            <SelectItem id="Non-Managerial" textValue="Non-Managerial">
                                                Non-Managerial
                                            </SelectItem>
                                            <SelectItem id="Managerial" textValue="Managerial">
                                                Managerial
                                            </SelectItem>
                                        </Select>
                                    </div>

                                    <div>
                                        <Select
                                            label="Contract"
                                            selectedKey={data.contract_type}
                                            onSelectionChange={(key) => {
                                                if (key == null) return;
                                                setData(
                                                    'contract_type',
                                                    String(key) as 'Permanent' | 'Contract' | 'Daily',
                                                );
                                            }}
                                            triggerClassName="h-10"
                                        >
                                            <SelectItem id="Permanent" textValue="Permanent">
                                                Permanent
                                            </SelectItem>
                                            <SelectItem id="Contract" textValue="Contract">
                                                Contract
                                            </SelectItem>
                                            <SelectItem id="Daily" textValue="Daily">
                                                Daily
                                            </SelectItem>
                                        </Select>
                                    </div>
                                </div>
                            </div>

                            {data.status === 'Contract' && (
                                <div>
                                    <Input
                                        label="Contract Expiration Date"
                                        isRequired
                                        type="date"
                                        value={data.contract_end_date}
                                        onChange={(val) => setData('contract_end_date', val)}
                                        fieldClassName="h-10"
                                    />
                                    {errors.contract_end_date && (
                                        <p className="text-[11px] text-destructive mt-1">{errors.contract_end_date}</p>
                                    )}
                                </div>
                            )}

                            {/* Optional Salary Revision */}
                            <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-3">
                                <Checkbox
                                    isSelected={data.update_salary}
                                    onChange={(checked) => setData('update_salary', checked)}
                                >
                                    <span className="inline-flex items-center gap-2">
                                        <RiMoneyDollarBoxLine className="w-3.5 h-3.5 text-primary" aria-hidden />
                                        <span>Assign new salary milestone upon rehire (archives previous salary)</span>
                                    </span>
                                </Checkbox>

                                {data.update_salary && (
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                                        <div className="col-span-2">
                                            <Input
                                                label="Basic Salary (ETB)"
                                                isRequired
                                                type="number"
                                                value={data.basic_salary}
                                                onChange={(val) => setData('basic_salary', val)}
                                                fieldClassName="h-9"
                                                hint={
                                                    basicNum > 0
                                                        ? `POESSA: ${pensionEmp.toFixed(2)} (7%) / ${pensionComp.toFixed(2)} (11%)`
                                                        : undefined
                                                }
                                            />
                                            {errors.basic_salary && (
                                                <p className="text-[11px] text-destructive mt-1">{errors.basic_salary}</p>
                                            )}
                                        </div>
                                        <div>
                                            <Input
                                                label="Transport"
                                                type="number"
                                                value={data.transport_allowance}
                                                onChange={(val) => setData('transport_allowance', val)}
                                                fieldClassName="h-9"
                                            />
                                        </div>
                                        <div>
                                            <Input
                                                label="Housing"
                                                type="number"
                                                value={data.house_allowance}
                                                onChange={(val) => setData('house_allowance', val)}
                                                fieldClassName="h-9"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Statutory Policy Options */}
                            <div className="space-y-2 pt-1 text-xs">
                                <Checkbox
                                    isSelected={data.reset_leave_balance}
                                    onChange={(checked) => setData('reset_leave_balance', checked)}
                                    className="items-start"
                                >
                                    <span className="text-text-primary">
                                        Reset current-year annual leave balance from rehire date
                                        <span className="block text-[11px] text-muted-foreground">
                                            Recommended when unused leave was already paid out under Art. 80(2).
                                        </span>
                                    </span>
                                </Checkbox>

                                <Checkbox
                                    isSelected={data.bridge_prior_tenure}
                                    onChange={(checked) => setData('bridge_prior_tenure', checked)}
                                    className="items-start"
                                >
                                    <span className="text-text-primary">
                                        Bridge continuous seniority to original employment date
                                        <span className="block text-[11px] text-muted-foreground">
                                            Unchecked starts a fresh seniority &amp; severance clock from the rehire date.
                                        </span>
                                    </span>
                                </Checkbox>
                            </div>
                        </>
                    )}

                    {/* Common Options: User Account + Reason */}
                    <Checkbox
                        isSelected={data.reactivate_user}
                        onChange={(checked) => setData('reactivate_user', checked)}
                    >
                        <span className="text-text-primary">
                            Re-enable employee portal login &amp; auto-enroll department chat channels
                        </span>
                    </Checkbox>

                    <div>
                        <Textarea
                            label="Reinstatement Reason / Reference Memo"
                            isRequired
                            rows={2}
                            value={data.reason}
                            onChange={(val) => setData('reason', val)}
                            placeholder="Enter recall letter number, project assignment approval, or reversal explanation..."
                        />
                        {errors.reason && <p className="text-[11px] text-destructive mt-1">{errors.reason}</p>}
                    </div>
                </ModalBody>

                <ModalFooter className="border-t border-border/60 pt-3">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={() => onOpenChange(false)}
                        className="rounded-full"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        disabled={processing}
                        leadingIcon={RiUserFollowLine}
                        className="rounded-full"
                    >
                        {processing
                            ? 'Processing...'
                            : data.mode === 'rescind'
                              ? 'Confirm Separation Reversal'
                              : 'Confirm Rehire & Reinstate'}
                    </Button>
                </ModalFooter>
            </form>
        </Modal>
    );
}
