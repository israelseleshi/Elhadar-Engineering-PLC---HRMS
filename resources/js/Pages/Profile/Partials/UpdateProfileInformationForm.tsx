import { router, useForm, usePage } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Input } from '@/Components/boardui/components/base/input/input';

export default function UpdateProfileInformation({ mustVerifyEmail, status, className = '' }: { mustVerifyEmail: boolean; status?: string; className?: string }) {
    const user = usePage().props.auth.user;
    const { data, setData, patch, errors, processing, recentlySuccessful } = useForm({ name: user.name, email: user.email ?? '' });

    const submit: FormEventHandler = (e) => { e.preventDefault(); patch(route('profile.update')); };

    return (
        <section className={className}>
            <header>
                <h2 className="text-title-3-semibold tracking-tight text-text-primary">Profile information</h2>
                <p className="mt-1 text-sm text-text-secondary">Update your account name and email address.</p>
            </header>
            <form onSubmit={submit} className="mt-6 space-y-5">
                <Input
                    id="name"
                    label="Name"
                    isRequired
                    value={data.name}
                    autoComplete="name"
                    isInvalid={Boolean(errors.name)}
                    errorMessage={errors.name}
                    onChange={(value) => setData('name', value)}
                />
                <Input
                    id="email"
                    label="Email"
                    isRequired
                    type="email"
                    value={data.email}
                    autoComplete="username"
                    isInvalid={Boolean(errors.email)}
                    errorMessage={errors.email}
                    onChange={(value) => setData('email', value)}
                />
                {mustVerifyEmail && (user as any).email_verified_at === null && (
                    <div className="rounded-xl border border-border bg-muted p-3">
                        <p className="text-sm text-text-secondary">
                            Your email address is unverified.{' '}
                            <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                onClick={() => router.post(route('verification.send'))}
                                className="text-primary underline underline-offset-2"
                            >
                                Resend verification email
                            </Button>
                        </p>
                        {status === 'verification-link-sent' && (
                            <div className="mt-2 text-sm font-medium text-status-lime-text">
                                A new verification link has been sent.
                            </div>
                        )}
                    </div>
                )}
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
