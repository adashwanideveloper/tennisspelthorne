<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Fake demo data only. Never put real client data here.
 *
 * Safe to run more than once: the committed database.sqlite is already seeded,
 * so `php artisan migrate --seed` on a fresh clone must not fail or add duplicates.
 */
class DatabaseSeeder extends Seeder
{
    public const DEMO_PASSWORD = 'password';

    public const DEMO_USERS = [
        'admin@example.com' => 'Demo Admin',
        'coach.one@example.com' => 'Demo Coach One',
        'coach.two@example.com' => 'Demo Coach Two',
        'parent.one@example.com' => 'Demo Parent One',
        'parent.two@example.com' => 'Demo Parent Two',
        'parent.three@example.com' => 'Demo Parent Three',
    ];

    public function run(): void
    {
        // These accounts share a published password, so they must never reach a live server.
        if (app()->isProduction()) {
            $this->command?->warn('Demo data is not seeded in production.');

            return;
        }

        foreach (self::DEMO_USERS as $email => $name) {
            if (User::where('email', $email)->doesntExist()) {
                User::factory()->create([
                    'name' => $name,
                    'email' => $email,
                    'password' => self::DEMO_PASSWORD,
                ]);
            }
        }
    }
}
