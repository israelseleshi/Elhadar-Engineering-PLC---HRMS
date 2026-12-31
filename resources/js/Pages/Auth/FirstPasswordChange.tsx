import GuestLayout from '@/Layouts/GuestLayout';
import { Input } from '@/Components/boardui/components/base/input/input';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { RiLockLine, RiAlertLine } from '@remixicon/react';

export default function FirstPasswordChange({
    status,
}: {
    status?: string;
}) {
    const {
        data,
        setData,
        put,
        processing,
        errors,
        recentlySuccessful,
    } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        put(route('password.first-change.update'), {
            onSuccess: () => {},
            onError: (serverErrors) => {
                if (serverErrors.current_password) {
                    setData('current_password', '');
                }
            },
        });
    };

    return (
        <GuestLayout>
            <Head title="Change Your Password - Elhadar Engineering HRMS" />

            <div className="mb-5">
                <div className="flex items-start sm:items-center gap-2 mb-2">
                    <RiAlertLine className="w-4 h-4 text-primary shrink-0 mt-0.5 sm:mt-0" aria-hidden />
                    <h2 className="text-title-3-semibold text-text-primary tracking-tight">
                        Change Your Password
                    </h2>
                </div>
                <p className="text-xs text-text-secondary mt-1 font-light">
                    This is your first login. Please set a new password to secure your account.
                </p>
            </div>

            {status && (
                <div className="mb-4 text-xs font-semibold text-primary bg-primary/10 border border-primary/30 rounded-xl p-3">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4" aria-busy={processing}>
                <Input
                    id="current_password"
                    label="Current Password"
                    isRequired
                    type="password"
                    name="current_password"
                    value={data.current_password}
                    placeholder="Enter your temporary password"
                    autoComplete="current-password"
                    isInvalid={Boolean(errors.current_password)}
                    errorMessage={errors.current_password}
                    onChange={(value) => setData('current_password', value)}
                />

                <Input
                    id="password"
                    label="New Password"
                    isRequired
                    type="password"
                    name="password"
                    value={data.password}
                    placeholder="Enter your new password"
                    autoComplete="new-password"
                    isInvalid={Boolean(errors.password)}
                    errorMessage={errors.password}
                    onChange={(value) => setData('password', value)}
                />

                <Input
                    id="password_confirmation"
                    label="Confirm New Password"
                    isRequired
                    type="password"
                    name="password_confirmation"
                    value={data.password_confirmation}
                    placeholder="Confirm your new password"
                    autoComplete="new-password"
                    isInvalid={Boolean(errors.password_confirmation)}
                    errorMessage={errors.password_confirmation}
                    onChange={(value) => setData('password_confirmation', value)}
                />

                <div className="pt-2">
                    <Button
                        type="submit"
                        leadingIcon={RiLockLine}
                        disabled={processing}
                        className="w-full justify-center rounded-xl"
                    >
                        {processing ? 'Updating...' : 'Change Password'}
                    </Button>
                </div>

                {recentlySuccessful && (
                    <div className="mt-4 text-center text-xs font-medium text-primary">
                        Password changed successfully. Redirecting to your profile...
                    </div>
                )}
            </form>
        </GuestLayout>
    );
}
