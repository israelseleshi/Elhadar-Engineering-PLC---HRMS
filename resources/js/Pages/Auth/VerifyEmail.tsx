import { FormEventHandler } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import GuestLayout from '@/Layouts/GuestLayout';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { RiMailCheckLine } from '@remixicon/react';

export default function VerifyEmail({ status }: { status?: string }) {
    const { post, processing } = useForm({});

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('verification.send'));
    };

    return (
        <GuestLayout>
            <Head title="Email Verification" />
            <div className="mb-5">
                <div className="flex items-center gap-2 mb-1.5">
                    <RiMailCheckLine className="w-4 h-4 text-primary" aria-hidden />
                    <h2 className="text-title-3-semibold tracking-tight text-text-primary">Verify your email</h2>
                </div>
                <p className="text-sm text-text-secondary leading-relaxed">
                    Thanks for signing up. Please verify your email address by clicking the link we sent you. If you
                    didn’t receive it, we can send another.
                </p>
            </div>
            {status === 'verification-link-sent' && (
                <div className="mb-4 text-sm font-medium text-success bg-success/10 border border-success/30 rounded-xl p-3">
                    A new verification link has been sent to your email address.
                </div>
            )}
            <form onSubmit={submit} className="space-y-3" aria-busy={processing}>
                <Button
                    type="submit"
                    disabled={processing}
                    className="w-full justify-center rounded-full"
                >
                    {processing ? 'Sending...' : 'Resend verification email'}
                </Button>
                <div className="text-center">
                    <Button
                        type="button"
                        variant="ghost"
                        size="small"
                        onClick={() => router.post(route('logout'))}
                        className="text-xs text-text-secondary hover:text-text-primary"
                    >
                        Sign out
                    </Button>
                </div>
            </form>
        </GuestLayout>
    );
}
