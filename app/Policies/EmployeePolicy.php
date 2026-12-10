<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Employee;
use App\Models\User;

class EmployeePolicy
{
    /**
     * HR admins, sysadmins and the employee who owns the record can change the photo.
     */
    public function updatePhoto(User $user, Employee $employee): bool
    {
        return in_array($user->role, ['HRAdmin', 'SysAdmin'], true)
            || (int) $user->id === (int) $employee->user_id;
    }
}
