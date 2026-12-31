import {
    RiExternalLinkLine,
    RiMapPinLine,
    RiBriefcaseLine,
    RiBuilding2Line,
} from '@remixicon/react';
import { OrgEmployee } from './employeeOrgMapping';
import { CircleAvatar } from './CircleAvatar';
import { Button, ButtonLink } from '@/Components/boardui/components/base/buttons/button';
import {
    Drawer,
    DrawerBody,
    DrawerFooter,
    DrawerHeader,
} from '@/Components/boardui/components/base/drawer/drawer';
import { StatusChip } from '@/Components/board/StatusChip';

interface EmployeeProfileDrawerProps {
    employee: OrgEmployee | null;
    onClose: () => void;
}

export function EmployeeProfileDrawer({ employee, onClose }: EmployeeProfileDrawerProps) {
    return (
        <Drawer
            placement="end"
            size="sm"
            isOpen={employee !== null}
            onOpenChange={(open) => !open && onClose()}
            aria-label="Employee Profile"
        >
            <DrawerHeader title="Employee Profile" />
            {employee && (
                <>
                    <DrawerBody data-tour="org-profile-drawer" className="flex flex-col items-center text-center">
                        {/* Large Avatar */}
                        <div className="relative mb-4">
                            <CircleAvatar
                                name={employee.name}
                                photoUrl={employee.photo_url}
                                size="xl"
                                showStatusDot
                                status={employee.status}
                            />
                        </div>

                        {/* Name & Title */}
                        <h3 className="text-base font-bold text-foreground tracking-tight">
                            {employee.name}
                        </h3>
                        <p className="text-xs font-medium text-[#0066cc] dark:text-[#2997ff] mt-0.5">
                            {employee.position || 'Employee'}
                        </p>

                        {/* Status Badge */}
                        <div className="mt-2.5">
                            <StatusChip status={employee.status} label={`${employee.status} Staff`} />
                        </div>

                        {/* Details Grid */}
                        <div className="w-full mt-6 space-y-2.5 text-left text-xs">
                            <div className="p-3 rounded-lg bg-muted/40 border border-border">
                                <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1.5 mb-1">
                                    <RiBuilding2Line className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                                    Department
                                </div>
                                <div className="font-semibold text-foreground">
                                    {employee.department || 'Not Assigned'}
                                </div>
                            </div>

                            <div className="p-3 rounded-lg bg-muted/40 border border-border">
                                <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1.5 mb-1">
                                    <RiMapPinLine className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                                    Work Location / Site
                                </div>
                                <div className="font-semibold text-foreground">
                                    {employee.workplace || 'Head Office'}
                                </div>
                            </div>

                            <div className="p-3 rounded-lg bg-muted/40 border border-border">
                                <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1.5 mb-1">
                                    <RiBriefcaseLine className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                                    Employee ID
                                </div>
                                <div className="font-mono font-medium text-foreground">
                                    EMP-{String(employee.id).padStart(4, '0')}
                                </div>
                            </div>
                        </div>
                    </DrawerBody>

                    <DrawerFooter className="flex flex-col gap-2">
                        <ButtonLink
                            href={`/employees/${employee.id}`}
                            variant="primary"
                            size="medium"
                            trailingIcon={RiExternalLinkLine}
                            className="w-full"
                        >
                            Open Full Staff Profile
                        </ButtonLink>
                        <Button
                            type="button"
                            variant="ghost"
                            size="small"
                            onClick={onClose}
                            className="w-full"
                        >
                            Close
                        </Button>
                    </DrawerFooter>
                </>
            )}
        </Drawer>
    );
}
