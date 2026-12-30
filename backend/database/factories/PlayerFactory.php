<?php

namespace Database\Factories;

use App\Enums\Gender;
use App\Models\Location;
use App\Models\Player;
use App\Models\Sport;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Player> */
class PlayerFactory extends Factory
{
    public function definition(): array
    {
        return [
            'guardian_id' => fn () => User::factory()->create()->guardian->id,
            'first_name' => fake()->firstName(),
            'last_name' => fake()->lastName(),
            'date_of_birth' => fake()->dateTimeBetween('-14 years', '-5 years')->format('Y-m-d'),
            'gender' => fake()->randomElement(Gender::cases()),
            'sport_id' => fn () => Sport::firstOrCreate(['name' => 'Tennis'])->id,
            'location_id' => fn () => Location::firstOrCreate(['name' => 'Test Courts'])->id,
            'emergency_name' => fake()->name(),
            'emergency_phone' => '+447700900000',
            'joined_on' => now()->toDateString(),
        ];
    }
}
