import { FormEventHandler } from 'react';
import { Head, useForm } from '@inertiajs/react';
import GuestLayout from '@/Layouts/GuestLayout';
import { Input } from '@/Components/boardui/components/base/input/input';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { RiShieldCheckLine } from '@remixicon/react';

export default function ConfirmPassword() {
    const { data, setData, post, processing, errors, reset } = useForm({ password: '' });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('password.confirm'), { onFinish: () => reset('password') });
    };

    return (
        <GuestLayout>
            <Head title="Confirm Password" />
            <div className="mb-5">
                <div className="flex items-center gap-2 mb-1.5">
                    <RiShieldCheckLine className="w-4 h-4 text-primary" aria-hidden />
                    <h2 className="text-title-3-semibold tracking-tight text-text-primary">Confirm password</h2>
                </div>
                <p className="text-sm text-text-secondary leading-relaxed">This is a secure area. Please confirm your password before continuing.</p>
            </div>
            <form onSubmit={submit} className="space-y-4" aria-busy={processing}>
                <Input
                    id="password"
                    label="Password"
                    isRequired
                    type="password"
                    name="password"
                    value={data.password}
                    autoComplete="current-password"
                    autoFocus
                    isInvalid={Boolean(errors.password)}
                    errorMessage={errors.password}
                    onChange={(value) => setData('password', value)}
                />
                <Button
                    type="submit"
                    disabled={processing}
                    className="w-full justify-center rounded-full"
                >
                    {processing ? 'Confirming...' : 'Confirm'}
                </Button>
            </form>
        </GuestLayout>
    );
}
