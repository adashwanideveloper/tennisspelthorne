<?php

namespace Database\Factories;

use App\Enums\Role;
use App\Models\StaffRole;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

/**
 * Creates a verified parent login unless told otherwise.
 *
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    public function definition(): array
    {
        return [
            'role' => Role::Parent,
            'first_name' => fake()->firstName(),
            'last_name' => fake()->lastName(),
            'email' => fake()->unique()->safeEmail(),
            // 07700 900000 to 900999 is reserved by Ofcom for fiction, so these are never real numbers.
            'mobile' => '+447700900'.fake()->unique()->numerify('###'),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'is_active' => true,
            'terms_accepted_at' => now(),
            'terms_version' => 'test',
        ];
    }

    public function configure(): static
    {
        return $this->afterCreating(function (User $user) {
            match ($user->role) {
                Role::Parent => $user->guardian()->create(),
                Role::Coach => $user->coach()->create(),
                default => null,
            };
        });
    }

    public function admin(): static
    {
        return $this->state(fn () => ['role' => Role::Admin, 'staff_role_id' => StaffRole::full()->id]);
    }

    public function coach(): static
    {
        return $this->state(['role' => Role::Coach, 'password' => null]);
    }

    public function unverified(): static
    {
        return $this->state(['email_verified_at' => null]);
    }
}
