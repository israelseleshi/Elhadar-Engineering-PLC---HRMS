<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\UploadEmployeePhotoRequest;
use App\Models\AuditLog;
use App\Models\Employee;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class EmployeePhotoController extends Controller
{
    /**
     * Upload and update an employee's avatar photo.
     */
    public function store(UploadEmployeePhotoRequest $request, Employee $employee): RedirectResponse
    {
        $oldPath = $employee->profile_photo_path;
        $path = $request->file('photo')->store('photos/employees', 'public');

        try {
            DB::transaction(function () use ($employee, $path, $oldPath, $request): void {
                $employee->update(['profile_photo_path' => $path]);

                AuditLog::create([
                    'user_id' => $request->user()?->id,
                    'action' => 'EMPLOYEE_PHOTO_UPDATE',
                    'auditable_type' => Employee::class,
                    'auditable_id' => $employee->id,
                    'old_values' => ['profile_photo_path' => $oldPath],
                    'new_values' => ['profile_photo_path' => $path],
                    'ip_address' => $request->ip(),
                    'user_agent' => $request->userAgent(),
                ]);
            });
        } catch (\Throwable $e) {
            Storage::disk('public')->delete($path);

            throw $e;
        }

        if ($oldPath && Storage::disk('public')->exists($oldPath)) {
            Storage::disk('public')->delete($oldPath);
        }

        return back()->with('success', "Profile photo for {$employee->full_name} updated successfully.");
    }

    /**
     * Remove an employee's avatar photo.
     */
    public function destroy(Request $request, Employee $employee): RedirectResponse
    {
        abort_unless($request->user()?->can('updatePhoto', $employee), 403, 'You do not have permission to modify this photo.');

        $oldPath = $employee->profile_photo_path;

        DB::transaction(function () use ($employee, $oldPath, $request): void {
            $employee->update(['profile_photo_path' => null]);

            AuditLog::create([
                'user_id' => $request->user()?->id,
                'action' => 'EMPLOYEE_PHOTO_REMOVE',
                'auditable_type' => Employee::class,
                'auditable_id' => $employee->id,
                'old_values' => ['profile_photo_path' => $oldPath],
                'new_values' => ['profile_photo_path' => null],
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);
        });

        if ($oldPath && Storage::disk('public')->exists($oldPath)) {
            Storage::disk('public')->delete($oldPath);
        }

        return back()->with('success', "Profile photo for {$employee->full_name} removed.");
    }
}
