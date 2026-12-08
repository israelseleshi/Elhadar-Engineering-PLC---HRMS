import React, { useEffect, useMemo } from 'react';
import { useForm } from '@inertiajs/react';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/Components/ui/dialog';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Checkbox } from '@/Components/ui/checkbox';
import { Badge } from '@/Components/ui/badge';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/Components/ui/select';
import { gcToEc, ecToGc, formatEthiopianDisplay } from '@/lib/ethiopianDate';
import { RotateCcw, UserCheck, Calendar, ShieldCheck, Banknote } from 'lucide-react';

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

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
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
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl bg-card border-border text-card-foreground p-6 max-h-[90vh] overflow-y-auto rounded-2xl">
                <DialogHeader>
                    <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                        <UserCheck className="w-4 h-4 text-primary" />
                        <span>Reinstate / Rehire Separated Employee</span>
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground">
                        Restore an exited employee onto active payroll &amp; chat while preserving immutable separation &amp; payout records.
                    </DialogDescription>
                </DialogHeader>

                {/* Prior Separation Snapshot */}
                <div className="p-3.5 rounded-xl bg-muted/40 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-foreground">{employee.full_name}</span>
                            <Badge variant="outline" className="font-mono text-[11px]">
                                {employee.file_no}
                            </Badge>
                        </div>
                        <p className="text-muted-foreground mt-0.5">
                            {separation
                                ? `Prior Exit: ${separation.separation_type.replace(/_/g, ' ')} on ${separation.effective_date}`
                                : `Status: ${employee.status} (${employee.department_name || 'Operations'})`}
                        </p>
                    </div>
                    {separation && totalSettlement > 0 && (
                        <Badge variant={separation.severance_paid ? 'secondary' : 'outline'} className="shrink-0">
                            {separation.severance_paid ? 'Prior Settlement Disbursed' : 'Prior Settlement Unpaid'}
                        </Badge>
                    )}
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Mode Switcher */}
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-muted/50 border border-border">
                        <button
                            type="button"
                            onClick={() => setData('mode', 'rehire')}
                            className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                data.mode === 'rehire'
                                    ? 'bg-card text-primary shadow-xs border border-border'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>New Rehire Stint</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setData('mode', 'rescind')}
                            className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                data.mode === 'rescind'
                                    ? 'bg-card text-primary shadow-xs border border-border'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Rescind Mistaken Separation</span>
                        </button>
                    </div>

                    {data.mode === 'rescind' ? (
                        <div className="p-4 rounded-xl bg-amber-500/[0.08] border border-amber-500/25 text-xs space-y-1.5">
                            <p className="font-semibold text-foreground flex items-center gap-1.5">
                                <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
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
                                    <Label className="text-xs font-bold text-foreground mb-1 block">
                                        Rehire Status <span className="text-destructive">*</span>
                                    </Label>
                                    <Select
                                        value={data.status}
                                        onValueChange={(val) =>
                                            setData((prev) => ({
                                                ...prev,
                                                status: val as 'Probation' | 'Permanent' | 'Contract',
                                                contract_type: val === 'Contract' ? 'Contract' : prev.contract_type,
                                            }))
                                        }
                                    >
                                        <SelectTrigger className="h-10 rounded-xl bg-background text-xs">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Probation">Probation (60 Working Days)</SelectItem>
                                            <SelectItem value="Permanent">Permanent (Direct Confirm)</SelectItem>
                                            <SelectItem value="Contract">Fixed-Term Contract</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    {errors.status && <p className="text-[11px] text-destructive mt-1">{errors.status}</p>}
                                </div>

                                <div>
                                    <Label className="text-xs font-bold text-foreground mb-1 flex items-center gap-1">
                                        <Calendar className="w-3 h-3 text-primary" />
                                        <span>Rehire Date (G.C.)</span>
                                        <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        type="date"
                                        required
                                        value={data.rehire_date}
                                        onChange={(e) => handleGcDateChange(e.target.value)}
                                        className="h-10 rounded-xl bg-background text-xs"
                                    />
                                    {errors.rehire_date && <p className="text-[11px] text-destructive mt-1">{errors.rehire_date}</p>}
                                </div>

                                <div>
                                    <Label className="text-xs font-bold text-foreground mb-1 block">
                                        Rehire Date (E.C.)
                                    </Label>
                                    <Input
                                        value={data.rehire_date_ec}
                                        onChange={(e) => handleEcDateChange(e.target.value)}
                                        placeholder="DD/MM/YYYY"
                                        className="h-10 rounded-xl bg-background text-xs font-mono"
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
                                    <Label className="text-xs font-bold text-foreground mb-1 block">
                                        Department <span className="text-destructive">*</span>
                                    </Label>
                                    <Select
                                        value={data.department_id}
                                        onValueChange={(val) => setData('department_id', val)}
                                    >
                                        <SelectTrigger className="h-10 rounded-xl bg-background text-xs">
                                            <SelectValue placeholder="Select department" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {departments.map((dept) => (
                                                <SelectItem key={dept.id} value={String(dept.id)}>
                                                    {dept.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {errors.department_id && <p className="text-[11px] text-destructive mt-1">{errors.department_id}</p>}
                                </div>

                                <div>
                                    <Label className="text-xs font-bold text-foreground mb-1 block">
                                        Position / Job Title <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        required
                                        value={data.position}
                                        onChange={(e) => setData('position', e.target.value)}
                                        placeholder="e.g. Site Engineer"
                                        className="h-10 rounded-xl bg-background text-xs"
                                    />
                                    {errors.position && <p className="text-[11px] text-destructive mt-1">{errors.position}</p>}
                                </div>

                                <div>
                                    <Label className="text-xs font-bold text-foreground mb-1 block">
                                        Workplace / Station <span className="text-destructive">*</span>
                                    </Label>
                                    <Select
                                        value={data.work_place}
                                        onValueChange={(val) => setData('work_place', val)}
                                    >
                                        <SelectTrigger className="h-10 rounded-xl bg-background text-xs">
                                            <SelectValue placeholder="Select workplace" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {workplaces.map((wp) => (
                                                <SelectItem key={wp.value} value={wp.value}>
                                                    {wp.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <Label className="text-xs font-bold text-foreground mb-1 block">Tier</Label>
                                        <Select
                                            value={data.employment_type}
                                            onValueChange={(val) =>
                                                setData('employment_type', val as 'Non-Managerial' | 'Managerial')
                                            }
                                        >
                                            <SelectTrigger className="h-10 rounded-xl bg-background text-xs">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Non-Managerial">Non-Managerial</SelectItem>
                                                <SelectItem value="Managerial">Managerial</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div>
                                        <Label className="text-xs font-bold text-foreground mb-1 block">Contract</Label>
                                        <Select
                                            value={data.contract_type}
                                            onValueChange={(val) =>
                                                setData('contract_type', val as 'Permanent' | 'Contract' | 'Daily')
                                            }
                                        >
                                            <SelectTrigger className="h-10 rounded-xl bg-background text-xs">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Permanent">Permanent</SelectItem>
                                                <SelectItem value="Contract">Contract</SelectItem>
                                                <SelectItem value="Daily">Daily</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            </div>

                            {data.status === 'Contract' && (
                                <div>
                                    <Label className="text-xs font-bold text-foreground mb-1 block">
                                        Contract Expiration Date <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        type="date"
                                        required
                                        value={data.contract_end_date}
                                        onChange={(e) => setData('contract_end_date', e.target.value)}
                                        className="h-10 rounded-xl bg-background text-xs"
                                    />
                                    {errors.contract_end_date && (
                                        <p className="text-[11px] text-destructive mt-1">{errors.contract_end_date}</p>
                                    )}
                                </div>
                            )}

                            {/* Optional Salary Revision */}
                            <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-3">
                                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-foreground">
                                    <Checkbox
                                        checked={data.update_salary}
                                        onCheckedChange={(checked) => setData('update_salary', checked === true)}
                                    />
                                    <Banknote className="w-3.5 h-3.5 text-primary" />
                                    <span>Assign new salary milestone upon rehire (archives previous salary)</span>
                                </label>

                                {data.update_salary && (
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                                        <div className="col-span-2">
                                            <Label className="text-[11px] font-semibold">Basic Salary (ETB) *</Label>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                required={data.update_salary}
                                                value={data.basic_salary}
                                                onChange={(e) => setData('basic_salary', e.target.value)}
                                                className="h-9 rounded-lg text-xs mt-1"
                                            />
                                            {basicNum > 0 && (
                                                <p className="text-[10px] text-muted-foreground mt-1">
                                                    POESSA: {pensionEmp.toFixed(2)} (7%) / {pensionComp.toFixed(2)} (11%)
                                                </p>
                                            )}
                                            {errors.basic_salary && (
                                                <p className="text-[11px] text-destructive mt-1">{errors.basic_salary}</p>
                                            )}
                                        </div>
                                        <div>
                                            <Label className="text-[11px] font-semibold">Transport</Label>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                value={data.transport_allowance}
                                                onChange={(e) => setData('transport_allowance', e.target.value)}
                                                className="h-9 rounded-lg text-xs mt-1"
                                            />
                                        </div>
                                        <div>
                                            <Label className="text-[11px] font-semibold">Housing</Label>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                value={data.house_allowance}
                                                onChange={(e) => setData('house_allowance', e.target.value)}
                                                className="h-9 rounded-lg text-xs mt-1"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Statutory Policy Options */}
                            <div className="space-y-2 pt-1 text-xs">
                                <label className="flex items-start gap-2 cursor-pointer">
                                    <Checkbox
                                        checked={data.reset_leave_balance}
                                        onCheckedChange={(checked) => setData('reset_leave_balance', checked === true)}
                                        className="mt-0.5"
                                    />
                                    <span className="text-foreground">
                                        Reset current-year annual leave balance from rehire date
                                        <span className="block text-[11px] text-muted-foreground">
                                            Recommended when unused leave was already paid out under Art. 80(2).
                                        </span>
                                    </span>
                                </label>

                                <label className="flex items-start gap-2 cursor-pointer">
                                    <Checkbox
                                        checked={data.bridge_prior_tenure}
                                        onCheckedChange={(checked) => setData('bridge_prior_tenure', checked === true)}
                                        className="mt-0.5"
                                    />
                                    <span className="text-foreground">
                                        Bridge continuous seniority to original employment date
                                        <span className="block text-[11px] text-muted-foreground">
                                            Unchecked starts a fresh seniority &amp; severance clock from the rehire date.
                                        </span>
                                    </span>
                                </label>
                            </div>
                        </>
                    )}

                    {/* Common Options: User Account + Reason */}
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-foreground">
                        <Checkbox
                            checked={data.reactivate_user}
                            onCheckedChange={(checked) => setData('reactivate_user', checked === true)}
                        />
                        <span>Re-enable employee portal login &amp; auto-enroll department chat channels</span>
                    </label>

                    <div>
                        <Label className="text-xs font-bold text-foreground mb-1 block">
                            Reinstatement Reason / Reference Memo <span className="text-destructive">*</span>
                        </Label>
                        <Textarea
                            required
                            rows={2}
                            value={data.reason}
                            onChange={(e) => setData('reason', e.target.value)}
                            placeholder="Enter recall letter number, project assignment approval, or reversal explanation..."
                            className="rounded-xl bg-background text-xs"
                        />
                        {errors.reason && <p className="text-[11px] text-destructive mt-1">{errors.reason}</p>}
                    </div>

                    <DialogFooter className="border-t border-border/60 pt-3 gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            className="text-xs rounded-full"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold rounded-full gap-1.5"
                        >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>
                                {processing
                                    ? 'Processing...'
                                    : data.mode === 'rescind'
                                    ? 'Confirm Separation Reversal'
                                    : 'Confirm Rehire & Reinstate'}
                            </span>
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
