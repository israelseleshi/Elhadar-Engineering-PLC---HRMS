import GuestLayout from '@/Layouts/GuestLayout';
import { Button, ButtonLink } from '@/Components/boardui/components/base/buttons/button';
import { Input } from '@/Components/boardui/components/base/input/input';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { RiArrowLeftLine } from '@remixicon/react';

export default function ForgotPassword({ status }: { status?: string }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('password.email'));
    };

    return (
        <GuestLayout>
            <Head title="Forgot Password" />

            <div className="mb-4 text-sm text-text-secondary">
                Forgot your password? No problem. Just let us know your email
                address and we will email you a password reset link that will
                allow you to choose a new one.
            </div>

            {status && (
                <div className="mb-4 text-sm font-semibold text-primary bg-primary/10 border border-primary/30 rounded-xl p-3">
                    {status}
                </div>
            )}

            <form onSubmit={submit} aria-busy={processing}>
                <Input
                    id="email"
                    label="Email Address"
                    isRequired
                    type="email"
                    name="email"
                    value={data.email}
                    autoComplete="email"
                    autoFocus
                    isInvalid={Boolean(errors.email)}
                    errorMessage={errors.email}
                    onChange={(value) => setData('email', value)}
                />

                <div className="mt-4 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
                    <ButtonLink
                        href={route('login')}
                        variant="ghost"
                        size="small"
                        leadingIcon={RiArrowLeftLine}
                        className="justify-center sm:justify-start"
                    >
                        Back to Sign In
                    </ButtonLink>

                    <Button
                        type="submit"
                        disabled={processing}
                        className="w-full rounded-full sm:w-auto"
                    >
                        Email Password Reset Link
                    </Button>
                </div>
            </form>
        </GuestLayout>
    );
}
