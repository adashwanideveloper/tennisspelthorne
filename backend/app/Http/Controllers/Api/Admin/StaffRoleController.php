<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\Section;
use App\Models\StaffRole;
use App\Support\ApiError;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** What the users of the Admin Panel can see and change. */
class StaffRoleController
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => [
            'roles' => StaffRole::withCount('users')->orderByDesc('is_full')->orderBy('name')->get()->map($this->row(...)),
            'sections' => array_map(fn (Section $section) => ['key' => $section->value, ...$section->facts()], Section::cases()),
        ]]);
    }

    public function store(Request $request): JsonResponse
    {
        $role = StaffRole::create($this->validated($request));

        return response()->json(['data' => $this->row($role->loadCount('users'))], 201);
    }

    /** Takes effect at once, also for people who are logged in. */
    public function update(Request $request, StaffRole $staffRole): JsonResponse
    {
        $this->refuseFull($staffRole);
        $staffRole->update($this->validated($request, $staffRole));

        return response()->json(['data' => $this->row($staffRole->loadCount('users'))]);
    }

    public function destroy(StaffRole $staffRole): JsonResponse
    {
        $this->refuseFull($staffRole);
        if ($staffRole->users()->exists()) {
            throw new ApiError('in_use', 'Somebody still has this role. Give them another role first.', 409);
        }
        $staffRole->delete();

        return response()->json(['message' => 'Role deleted.']);
    }

    private function refuseFull(StaffRole $role): void
    {
        if ($role->is_full) {
            throw new ApiError('full_role', 'This role always has access to everything.', 409);
        }
    }

    private function row(StaffRole $role): array
    {
        return [...$role->only('id', 'name', 'is_full', 'users_count'), 'access' => (object) $role->access()];
    }

    private function validated(Request $request, ?StaffRole $role = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:60', Rule::unique('staff_roles')->ignore($role?->id)],
            'access' => ['required', 'array:'.implode(',', array_column(Section::cases(), 'value'))],
            'access.*' => ['nullable', Rule::in([StaffRole::SEE, StaffRole::CHANGE])],
        ], ['name.unique' => 'There is already a role with this name.', 'access.*' => 'Please choose what this role can see.']);

        $access = array_filter($data['access']);
        foreach ($access as $section => $level) {
            if (Section::from($section)->facts()[$level] === null) {
                throw ValidationException::withMessages(['access' => 'This is not possible for '.Section::from($section)->facts()['label'].'.']);
            }
        }

        return ['name' => $data['name'], 'permissions' => $access];
    }
}
