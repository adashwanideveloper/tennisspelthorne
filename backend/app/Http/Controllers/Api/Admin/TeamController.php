<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\Role;
use App\Models\User;
use App\Rules\EmailAddress;
use App\Rules\PersonName;
use App\Services\Accounts;
use App\Support\ApiError;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

/** The users of the Admin Panel. Nobody can switch off, delete or demote themselves, so one Admin with full access always stays. */
class TeamController
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => $this->staff()->with('staffRole')->orderByDesc('is_active')->orderBy('first_name')->orderBy('id')->get()->map($this->row(...))]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = User::create([...$this->validated($request), 'role' => Role::Admin, 'email_verified_at' => now()]);

        return response()->json(['data' => $this->row($user)], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $user = $this->staff()->findOrFail($id);
        $data = $this->validated($request, $user);

        if ($user->is($request->user())) {
            if ((int) $data['staff_role_id'] !== $user->staff_role_id) {
                throw new ApiError('yourself', 'You cannot change your own role. Ask another Admin.', 409);
            }
            if (isset($data['password'])) {
                throw ValidationException::withMessages(['password' => 'Use "Change password" for your own login.']);
            }
        }

        $user->update($data);
        if (isset($data['password'])) {
            $user->tokens()->delete();
        }

        return response()->json(['data' => $this->row($user->refresh())]);
    }

    public function updateStatus(Request $request, int $id, Accounts $accounts): JsonResponse
    {
        $data = $request->validate(['is_active' => ['required', 'boolean']]);
        $user = $this->other($request, $id);
        $accounts->setActive($user, $data['is_active']);

        return response()->json(['data' => $this->row($user)]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $user = $this->other($request, $id);
        $user->tokens()->delete();
        $user->delete();

        return response()->json(['message' => 'User deleted.']);
    }

    private function staff()
    {
        return User::where('role', Role::Admin);
    }

    private function other(Request $request, int $id): User
    {
        $user = $this->staff()->findOrFail($id);
        if ($user->is($request->user())) {
            throw new ApiError('yourself', 'You cannot do this with your own login. Ask another Admin.', 409);
        }

        return $user;
    }

    private function row(User $user): array
    {
        return [
            ...$user->only('id', 'first_name', 'last_name', 'name', 'email', 'is_active', 'staff_role_id'),
            'role' => $user->staffRole?->name ?? 'No role',
            'is_full' => (bool) $user->staffRole?->is_full,
            'last_login_at' => $user->last_login_at?->toIso8601String(),
        ];
    }

    private function validated(Request $request, ?User $user = null): array
    {
        $request->merge(is_string($request->input('email')) ? ['email' => mb_strtolower(trim($request->input('email')))] : []);

        return array_filter($request->validate([
            'first_name' => ['required', 'string', 'max:80', new PersonName],
            'last_name' => ['required', 'string', 'max:80', new PersonName],
            'email' => ['required', 'string', 'max:255', new EmailAddress, Rule::unique('users')->ignore($user?->id)],
            'staff_role_id' => ['required', 'integer', Rule::exists('staff_roles', 'id')],
            'password' => [$user ? 'nullable' : 'required', 'string', Password::min(12), 'max:200'],
        ], ['email.unique' => 'This email address already has an account.', 'staff_role_id.*' => 'Please choose a role.']), fn ($value) => $value !== null);
    }
}
