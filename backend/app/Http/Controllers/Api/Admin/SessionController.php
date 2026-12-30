<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

/** Login for the Admin Panel. Parents, players and coaches cannot use it. */
class SessionController
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email'], 'password' => ['required', 'string', 'max:200']]);

        $user = User::where('email', mb_strtolower(trim($data['email'])))->where('role', Role::Admin)->first();

        if (! $user?->is_active || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'These details do not match an Admin account.']);
        }

        $user->update(['last_login_at' => now()]);
        $token = $user->createToken('admin-panel', ['admin'], now()->addHours(config('club.admin_token_hours')));

        return response()->json(['data' => ['token' => $token->plainTextToken, 'user' => $this->user($user)]]);
    }

    public function show(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->user($request->user())]);
    }

    public function destroy(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out.']);
    }

    private function user(User $user): array
    {
        return ['name' => $user->name, 'email' => $user->email];
    }
}
