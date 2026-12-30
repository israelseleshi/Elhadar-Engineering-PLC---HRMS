import { FormEventHandler } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import GuestLayout from '@/Layouts/GuestLayout';
import { Input } from '@/Components/boardui/components/base/input/input';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { RiKey2Line } from '@remixicon/react';

export default function ResetPassword({ token, email }: { token: string; email: string }) {
    const { data, setData, post, processing, errors, reset } = useForm({ token, email, password: '', password_confirmation: '' });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('password.store'), { onFinish: () => reset('password', 'password_confirmation') });
    };

    return (
        <GuestLayout>
            <Head title="Reset Password" />
            <div className="mb-5">
                <div className="flex items-center gap-2 mb-1.5">
                    <RiKey2Line className="w-4 h-4 text-primary" aria-hidden />
                    <h2 className="text-title-3-semibold tracking-tight text-text-primary">Reset password</h2>
                </div>
                <p className="text-sm text-text-secondary leading-relaxed">Choose a strong new password for your account.</p>
            </div>
            <form onSubmit={submit} className="space-y-4" aria-busy={processing}>
                <Input
                    id="email"
                    label="Email"
                    isRequired
                    type="email"
                    name="email"
                    value={data.email}
                    autoComplete="username"
                    isInvalid={Boolean(errors.email)}
                    errorMessage={errors.email}
                    onChange={(value) => setData('email', value)}
                />
                <Input
                    id="password"
                    label="New password"
                    isRequired
                    type="password"
                    name="password"
                    value={data.password}
                    autoComplete="new-password"
                    autoFocus
                    isInvalid={Boolean(errors.password)}
                    errorMessage={errors.password}
                    onChange={(value) => setData('password', value)}
                />
                <Input
                    id="password_confirmation"
                    label="Confirm new password"
                    isRequired
                    type="password"
                    name="password_confirmation"
                    value={data.password_confirmation}
                    autoComplete="new-password"
                    isInvalid={Boolean(errors.password_confirmation)}
                    errorMessage={errors.password_confirmation}
                    onChange={(value) => setData('password_confirmation', value)}
                />
                <Button
                    type="submit"
                    disabled={processing}
                    className="w-full justify-center rounded-full"
                >
                    {processing ? 'Resetting...' : 'Reset password'}
                </Button>
                <div className="text-center">
                    <Link href={route('login')} className="text-xs text-primary hover:underline">
                        Back to sign in
                    </Link>
                </div>
            </form>
        </GuestLayout>
    );
}
