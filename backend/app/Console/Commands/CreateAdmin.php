<?php

namespace App\Console\Commands;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;

#[Signature('admin:create')]
#[Description('Create an Admin login, for servers without demo data')]
class CreateAdmin extends Command
{
    public function handle(): int
    {
        $data = [
            'first_name' => $this->ask('First name'),
            'last_name' => $this->ask('Last name'),
            'email' => mb_strtolower(trim((string) $this->ask('Email'))),
            'password' => $this->secret('Password (at least 12 characters)'),
        ];

        $validator = Validator::make($data, [
            'first_name' => ['required', 'max:80'],
            'last_name' => ['required', 'max:80'],
            'email' => ['required', 'email', 'unique:users'],
            'password' => ['required', 'min:12', 'max:200'],
        ]);

        if ($validator->fails()) {
            collect($validator->errors()->all())->each(fn (string $message) => $this->error($message));

            return self::FAILURE;
        }

        User::create([...$data, 'role' => Role::Admin, 'email_verified_at' => now()]);
        $this->info("Admin {$data['email']} created.");

        return self::SUCCESS;
    }
}
