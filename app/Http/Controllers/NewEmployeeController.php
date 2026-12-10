<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\Department;
use App\Models\Employee;
use App\Models\SystemSetting;
use App\Models\Workplace;
use App\Support\TableFilter;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NewEmployeeController extends Controller
{
    /**
     * Display the roster of employees hired since the configured fiscal cutoff.
     */
    public function index(Request $request): Response
    {
        $cutoff = (string) SystemSetting::get('new_hire_cutoff_date', '2026-07-08');

        $query = Employee::active()
            ->with(['department', 'currentSalary'])
            ->where('employment_date', '>=', $cutoff);

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                    ->orWhere('file_no', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('position', 'like', "%{$search}%")
                    ->orWhere('tin_no', 'like', "%{$search}%");
            });
        }

        if ($departmentIds = TableFilter::values($request, 'department_id')) {
            $query->whereIn('department_id', $departmentIds);
        }

        $positions = Employee::active()
            ->where('employment_date', '>=', $cutoff)
            ->whereNotNull('position')
            ->where('position', '!=', '')
            ->distinct()
            ->orderBy('position')
            ->pluck('position');

        if ($positions = TableFilter::values($request, 'position')) {
            $query->whereIn('position', $positions);
        }

        if ($workPlaces = TableFilter::values($request, 'work_place')) {
            $query->where(function ($q) use ($workPlaces) {
                $hasHeadOffice = in_array('Head Office', $workPlaces, true) || in_array('H.O', $workPlaces, true);
                $hasProject = in_array('Project', $workPlaces, true);
                $regularPlaces = array_diff($workPlaces, ['Head Office', 'H.O', 'Project']);

                if ($hasHeadOffice) {
                    $q->orWhereIn('work_place', ['Head Office', 'H.O']);
                }
                if ($hasProject) {
                    $q->orWhereNotIn('work_place', ['Head Office', 'H.O']);
                }
                if ($regularPlaces !== []) {
                    $q->orWhereIn('work_place', $regularPlaces);
                }
            });
        }

        $statuses = array_values(array_diff(TableFilter::values($request, 'status'), ['Separated']));
        if ($statuses !== []) {
            $query->whereIn('status', $statuses);
        }

        TableFilter::applySort($query, $request, [
            'file_no' => 'file_no',
            'full_name' => 'full_name',
            'department_id' => 'department_id',
            'position' => 'position',
            'work_place' => 'work_place',
            'employment_date_ec' => 'employment_date_ec',
            'employment_date' => 'employment_date',
            'status' => 'status',
        ], 'employment_date', 'desc');

        $newHires = $query->orderBy('file_no')
            ->paginate(15)
            ->withQueryString();

        $newHires->getCollection()->transform(function (Employee $employee) {
            $employee->setAttribute('days_since_joining', (int) Carbon::parse($employee->employment_date)
                ->startOfDay()
                ->diffInDays(Carbon::now()->startOfDay()));

            return $employee;
        });

        $scoped = Employee::active()->where('employment_date', '>=', $cutoff);

        $stats = [
            'total_new_hires' => (clone $scoped)->count(),
            'probation_count' => (clone $scoped)->where('status', 'Probation')->count(),
            'permanent_count' => (clone $scoped)->where('status', 'Permanent')->count(),
            'contract_count' => (clone $scoped)->where('status', 'Contract')->count(),
            'separated_count' => 0,
            'head_office_count' => (clone $scoped)->whereIn('work_place', ['Head Office', 'H.O'])->count(),
            'project_count' => (clone $scoped)->whereNotIn('work_place', ['Head Office', 'H.O'])->count(),
            'joined_this_month' => (clone $scoped)->whereBetween('employment_date', [now()->startOfMonth(), now()->endOfMonth()])->count(),
            'departments_represented' => (clone $scoped)->distinct()->count('department_id'),
        ];

        $departments = Department::orderBy('name')->get(['id', 'name']);

        $workplaces = Workplace::allDistinctNames();

        return Inertia::render('NewEmployees/Index', [
            'newHires' => $newHires,
            'filters' => $request->only(['search', 'department_id', 'position', 'work_place', 'status', 'sort_by', 'sort_direction']),
            'stats' => $stats,
            'departments' => $departments,
            'workplaces' => $workplaces,
            'positions' => $positions,
            'cutoff' => $cutoff,
        ]);
    }
}
