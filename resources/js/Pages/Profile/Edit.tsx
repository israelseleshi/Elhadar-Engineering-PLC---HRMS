import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePageTour } from '@/Components/TourProvider';
import { BoardCard } from '@/Components/board';
import { PageProps } from '@/types';
import { Head } from '@inertiajs/react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

export default function Edit({ mustVerifyEmail, status }: PageProps<{ mustVerifyEmail: boolean; status?: string }>) {
    usePageTour('profile.edit');

    return (
        <AuthenticatedLayout title="Profile" subtitle="Manage your account information and password.">
            <Head title="Profile" />
            <div className="space-y-6">
                <BoardCard data-tour="profile-info-card" className="p-5 sm:p-6 lg:p-8">
                    <UpdateProfileInformationForm mustVerifyEmail={mustVerifyEmail} status={status} className="max-w-xl w-full" />
                </BoardCard>
                <BoardCard data-tour="profile-password-card" className="p-5 sm:p-6 lg:p-8">
                    <UpdatePasswordForm className="max-w-xl w-full" />
                </BoardCard>
                <BoardCard data-tour="profile-delete-card" className="p-5 sm:p-6 lg:p-8">
                    <DeleteUserForm className="max-w-xl w-full" />
                </BoardCard>
            </div>
        </AuthenticatedLayout>
    );
}
