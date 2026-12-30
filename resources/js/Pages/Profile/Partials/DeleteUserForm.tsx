import { useForm } from '@inertiajs/react';
import { FormEventHandler, useState } from 'react';
import { Button } from '@/Components/boardui/components/base/buttons/button';
import { Input } from '@/Components/boardui/components/base/input/input';
import {
    Modal,
    ModalBody,
    ModalFooter,
    ModalHeader,
} from '@/Components/boardui/components/base/modal/modal';

export default function DeleteUserForm({ className = '' }: { className?: string }) {
    const [confirming, setConfirming] = useState(false);
    const { data, setData, delete: destroy, processing, reset, errors, clearErrors } = useForm({ password: '' });

    const close = () => {
        setConfirming(false);
        clearErrors();
        reset();
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: close,
            onError: () => document.getElementById('delete_password')?.focus(),
            onFinish: () => reset(),
        });
    };

    return (
        <section className={`space-y-5 ${className}`}>
            <header>
                <h2 className="text-title-3-semibold tracking-tight text-text-primary">Delete account</h2>
                <p className="mt-1 text-sm text-text-secondary">
                    Once deleted, your account and data are permanently removed. Download anything you need first.
                </p>
            </header>
            <Button variant="danger" className="rounded-full" onClick={() => setConfirming(true)}>
                Delete account
            </Button>
            <Modal
                isOpen={confirming}
                onOpenChange={(open) => {
                    if (!open) {
                        close();
                    }
                }}
                size="sm"
                aria-label="Delete your account?"
            >
                <form onSubmit={submit} className="flex flex-col gap-4">
                    <ModalHeader
                        title="Delete your account?"
                        description="This action is permanent. Enter your password to confirm."
                    />
                    <ModalBody>
                        <Input
                            id="delete_password"
                            label="Password"
                            isRequired
                            type="password"
                            name="password"
                            value={data.password}
                            autoComplete="current-password"
                            isInvalid={Boolean(errors.password)}
                            errorMessage={errors.password}
                            onChange={(value) => setData('password', value)}
                        />
                    </ModalBody>
                    <ModalFooter>
                        <Button type="button" variant="secondary" className="rounded-full" onClick={close}>
                            Cancel
                        </Button>
                        <Button type="submit" variant="danger" className="rounded-full" disabled={processing}>
                            {processing ? 'Deleting...' : 'Delete account'}
                        </Button>
                    </ModalFooter>
                </form>
            </Modal>
        </section>
    );
}
