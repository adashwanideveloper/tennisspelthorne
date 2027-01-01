<?php

namespace App\Console\Commands;

use App\Enums\Role;
use App\Models\StaffRole;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;

#[Signature('admin:create')]
#[Description('Create an Admin login with full access, or set a new password for one that exists')]
class CreateAdmin extends Command
{
    public function handle(): int
    {
        $email = mb_strtolower(trim((string) $this->ask('Email')));
        $admin = User::where('email', $email)->where('role', Role::Admin)->first();

        if ($admin && ! $this->confirm("{$admin->name} already has a login. Set a new password?", true)) {
            return self::FAILURE;
        }

        $data = [
            'email' => $email,
            ...($admin ? [] : ['first_name' => $this->ask('First name'), 'last_name' => $this->ask('Last name')]),
            'password' => $this->secret('Password (at least 12 characters)'),
        ];

        $validator = Validator::make($data, [
            'email' => ['required', 'email', ...($admin ? [] : ['unique:users'])],
            ...($admin ? [] : ['first_name' => ['required', 'max:80'], 'last_name' => ['required', 'max:80']]),
            'password' => ['required', 'min:12', 'max:200'],
        ]);

        if ($validator->fails()) {
            collect($validator->errors()->all())->each(fn (string $message) => $this->error($message));

            return self::FAILURE;
        }

        if ($admin) {
            // The way back in when nobody with full access is left.
            $full = $admin->staffRole?->is_full || $this->confirm("{$admin->name} has the role \"".($admin->staffRole->name ?? 'No role').'". Give full access?');
            $admin->update(['password' => $data['password'], 'is_active' => true, ...($full ? ['staff_role_id' => StaffRole::full()->id] : [])]);
            $admin->tokens()->delete();
            $this->info("{$email} has a new password.");
        } else {
            User::create([...$data, 'role' => Role::Admin, 'staff_role_id' => StaffRole::full()->id, 'email_verified_at' => now()]);
            $this->info("Admin {$email} created.");
        }

        return self::SUCCESS;
    }
}
