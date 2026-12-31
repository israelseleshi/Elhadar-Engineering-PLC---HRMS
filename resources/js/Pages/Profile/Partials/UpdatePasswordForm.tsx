import { useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Input } from '@/Components/boardui/components/base/input/input';

export default function UpdatePasswordForm({ className = '' }: { className?: string }) {
    const { data, setData, errors, put, reset, processing, recentlySuccessful } = useForm({ current_password: '', password: '', password_confirmation: '' });

    const updatePassword: FormEventHandler = (e) => {
        e.preventDefault();
        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errors) => {
                if (errors.password) {
                    reset('password', 'password_confirmation');
                    document.getElementById('password')?.focus();
                }
                if (errors.current_password) {
                    reset('current_password');
                    document.getElementById('current_password')?.focus();
                }
            },
        });
    };

    return (
        <section className={className}>
            <header>
                <h2 className="text-title-3-semibold tracking-tight text-text-primary">Update password</h2>
                <p className="mt-1 text-sm text-text-secondary">Use a long, random password to keep your account secure.</p>
            </header>
            <form onSubmit={updatePassword} className="mt-6 space-y-5">
                <Input
                    id="current_password"
                    label="Current password"
                    isRequired
                    type="password"
                    value={data.current_password}
                    autoComplete="current-password"
                    isInvalid={Boolean(errors.current_password)}
                    errorMessage={errors.current_password}
                    onChange={(value) => setData('current_password', value)}
                />
                <Input
                    id="password"
                    label="New password"
                    isRequired
                    type="password"
                    value={data.password}
                    autoComplete="new-password"
                    isInvalid={Boolean(errors.password)}
                    errorMessage={errors.password}
                    onChange={(value) => setData('password', value)}
                />
                <Input
                    id="password_confirmation"
                    label="Confirm password"
                    isRequired
                    type="password"
                    value={data.password_confirmation}
                    autoComplete="new-password"
                    isInvalid={Boolean(errors.password_confirmation)}
                    errorMessage={errors.password_confirmation}
                    onChange={(value) => setData('password_confirmation', value)}
                />
                <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-3 sm:gap-4">
                    <Button type="submit" disabled={processing} className="w-full rounded-full sm:w-auto">
                        Save
                    </Button>
                    {recentlySuccessful && <p className="text-sm text-text-secondary">Saved.</p>}
                </div>
            </form>
        </section>
    );
}
