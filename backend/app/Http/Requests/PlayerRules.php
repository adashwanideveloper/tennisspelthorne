<?php

namespace App\Http\Requests;

use App\Enums\Gender;
use App\Models\Player;
use App\Rules\PersonName;
use App\Rules\PhoneNumber;
use App\Support\Phone;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** The player form is the same in the app and the Admin Panel, so the rules live in one place. */
class PlayerRules
{
    public static function validate(Request $request, int $guardianId, ?Player $player = null, array $extra = []): array
    {
        // A sport or location that has been switched off may stay on a player who already has it.
        $available = fn (string $table, ?int $current) => Rule::exists($table, 'id')
            ->where(fn ($query) => $query->where(fn ($q) => $q->where('is_active', true)->orWhere('id', $current)));

        $data = $request->validate([
            'first_name' => ['required', 'string', 'max:80', new PersonName],
            'last_name' => ['required', 'string', 'max:80', new PersonName],
            'date_of_birth' => ['required', 'date_format:Y-m-d', 'before:today', 'after:-100 years'],
            'gender' => ['required', Rule::enum(Gender::class)],
            'sport_id' => ['required', 'integer', $available('sports', $player?->sport_id)],
            'location_id' => ['required', 'integer', $available('locations', $player?->location_id)],
            'experience' => ['nullable', 'string', 'max:500'],
            'emergency_name' => ['required', 'string', 'max:120', new PersonName],
            'emergency_relationship' => ['nullable', 'string', 'max:60'],
            'emergency_phone' => ['required', 'string', new PhoneNumber],
            ...$extra,
        ], [
            'gender.required' => 'Please choose a gender.',
            'sport_id.required' => 'Please choose a sport.',
            'location_id.required' => 'Please choose a location.',
            'date_of_birth.before' => 'The date of birth must be in the past.',
        ], [
            'sport_id' => 'sport',
            'location_id' => 'location',
            'emergency_name' => 'emergency contact name',
            'emergency_phone' => 'emergency contact phone',
        ]);

        $data['emergency_phone'] = Phone::normalise($data['emergency_phone']);

        $duplicate = Player::where('guardian_id', $guardianId)
            ->whereRaw('lower(first_name) = ?', [mb_strtolower($data['first_name'])])
            ->whereRaw('lower(last_name) = ?', [mb_strtolower($data['last_name'])])
            ->whereDate('date_of_birth', $data['date_of_birth'])
            ->when($player, fn ($query) => $query->whereKeyNot($player->id))
            ->exists();

        if ($duplicate) {
            throw ValidationException::withMessages(['first_name' => 'This child is already on the account.']);
        }

        return $data;
    }
}
