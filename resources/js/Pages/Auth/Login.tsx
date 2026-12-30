import GuestLayout from '@/Layouts/GuestLayout';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Input } from '@/Components/boardui/components/base/input/input';
import { Checkbox } from '@/Components/boardui/components/base/checkbox/checkbox';
import {
    SegmentedControl,
    SegmentedControlItem,
} from '@/Components/boardui/components/base/segmented-control/segmented-control';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler, useState } from 'react';
import {
    RiLockLine,
    RiArrowRightLine,
    RiPhoneLine,
    RiMailLine,
} from '@remixicon/react';

export default function Login({
    status,
    canResetPassword,
}: {
    status?: string;
    canResetPassword: boolean;
}) {
    const [authMethod, setAuthMethod] = useState<'phone' | 'email'>('phone');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [emailAddress, setEmailAddress] = useState('');

    const { data, setData, post, processing, errors, clearErrors } = useForm({
        login: '',
        password: '',
        remember: true as boolean,
    });

    const sanitizePhoneNumber = (raw: string): string => {
        let digits = raw.replace(/\D/g, '');

        if (digits.startsWith('251')) {
            digits = digits.slice(3);
        }

        digits = digits.replace(/^0+/, '');

        if (digits.length > 0 && !digits.startsWith('9')) {
            const nineIdx = digits.indexOf('9');
            if (nineIdx !== -1) {
                digits = digits.slice(nineIdx);
            } else {
                digits = '';
            }
        }

        return digits.slice(0, 9);
    };

    const handlePhoneChange = (value: string) => {
        const sanitized = sanitizePhoneNumber(value);
        setPhoneNumber(sanitized);
        setData('login', sanitized ? `+251${sanitized}` : '');
    };

    const handleEmailChange = (value: string) => {
        const val = value.trim();
        setEmailAddress(val);
        setData('login', val);
    };

    const switchMethod = (method: 'phone' | 'email') => {
        setAuthMethod(method);
        clearErrors();
        if (method === 'phone') {
            setData('login', phoneNumber ? `+251${phoneNumber}` : '');
        } else {
            setData('login', emailAddress);
        }
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        const finalLogin = authMethod === 'phone'
            ? (phoneNumber ? `+251${phoneNumber}` : '')
            : emailAddress;

        data.login = finalLogin;

        post(route('login'), {
            onFinish: () => {
                setData('password', '');
            },
        });
    };

    return (
        <GuestLayout>
            <Head title="Sign In - Elhadar Engineering HRMS" />

            <div className="mb-6">
                <h2 className="text-title-3-semibold text-text-primary tracking-tight">Sign in</h2>
                <p className="text-xs text-text-secondary mt-1 font-light">
                    Access your employee records, leave and payroll tools.
                </p>
            </div>

            {status && (
                <div className="mb-4 text-xs font-semibold text-primary bg-primary/10 border border-primary/30 rounded-xl p-3">
                    {status}
                </div>
            )}

            {/* Credential Type Selector Tabs */}
            <SegmentedControl
                aria-label="Credential type"
                selectedKeys={new Set([authMethod])}
                onSelectionChange={(keys) => {
                    const next = Array.from(keys)[0];
                    if (next === 'phone' || next === 'email') {
                        switchMethod(next);
                    }
                }}
                className="mb-5 grid w-full grid-cols-2"
            >
                <SegmentedControlItem id="phone" className="gap-1.5 py-2">
                    <RiPhoneLine className="w-3.5 h-3.5 shrink-0" aria-hidden />
                    <span className="truncate">Phone</span>
                    <span className="hidden sm:inline">number</span>
                </SegmentedControlItem>
                <SegmentedControlItem id="email" className="gap-1.5 py-2">
                    <RiMailLine className="w-3.5 h-3.5 shrink-0" aria-hidden />
                    <span className="truncate">Email</span>
                    <span className="hidden sm:inline">address</span>
                </SegmentedControlItem>
            </SegmentedControl>

            <form onSubmit={submit} className="space-y-4" aria-busy={processing}>
                {authMethod === 'phone' ? (
                    <Input
                        id="phone"
                        label="Mobile phone number"
                        isRequired
                        type="tel"
                        name="phone"
                        value={phoneNumber}
                        placeholder="9XXXXXXXX"
                        leadingAddon={
                            <span className="select-none text-sm font-medium text-muted-foreground">+251</span>
                        }
                        inputClassName="font-medium tracking-wider"
                        autoComplete="tel-national"
                        autoFocus
                        isInvalid={Boolean(errors.login)}
                        errorMessage={errors.login}
                        onChange={handlePhoneChange}
                    />
                ) : (
                    <Input
                        id="email"
                        label="Email address"
                        isRequired
                        type="email"
                        name="email"
                        value={emailAddress}
                        placeholder="Enter your email"
                        autoComplete="username"
                        autoFocus
                        isInvalid={Boolean(errors.login)}
                        errorMessage={errors.login}
                        onChange={handleEmailChange}
                    />
                )}

                <div>
                    <Input
                        id="password"
                        label="Password"
                        isRequired
                        type="password"
                        name="password"
                        value={data.password}
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        isInvalid={Boolean(errors.password)}
                        errorMessage={errors.password}
                        onChange={(value) => setData('password', value)}
                    />
                    {canResetPassword && (
                        <div className="mt-1.5 text-right">
                            <Link
                                href={route('password.request')}
                                className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                            >
                                Forgot password?
                            </Link>
                        </div>
                    )}
                </div>

                <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                    <Checkbox
                        isSelected={data.remember}
                        onChange={(checked) => setData('remember', checked)}
                    >
                        <span className="text-xs text-text-secondary">Keep me signed in</span>
                    </Checkbox>
                </div>

                <div className="pt-2">
                    <Button
                        type="submit"
                        leadingIcon={RiLockLine}
                        trailingIcon={processing ? undefined : RiArrowRightLine}
                        className="w-full justify-center rounded-xl"
                        disabled={processing}
                    >
                        {processing ? 'Signing in...' : 'Sign in'}
                    </Button>
                </div>
            </form>
        </GuestLayout>
    );
}
