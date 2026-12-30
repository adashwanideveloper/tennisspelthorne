<?php

namespace Database\Seeders;

use App\Enums\BillingType;
use App\Enums\Gender;
use App\Enums\Role;
use App\Models\Location;
use App\Models\MembershipPlan;
use App\Models\Page;
use App\Models\Player;
use App\Models\Setting;
use App\Models\Sport;
use App\Models\User;
use App\Services\Accounts;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Fake demo data only. Never put real client data here.
 *
 * Safe to run more than once: the committed database.sqlite is already seeded,
 * so `php artisan migrate --seed` on a fresh clone must not fail or add duplicates.
 */
class DatabaseSeeder extends Seeder
{
    /**
     * Parent => [days since joining, town, postcode, children].
     * Child => [name, age in months, gender, location, experience].
     */
    private const FAMILIES = [
        ['Alex', 'Morgan', 1, 'Staines-upon-Thames', 'TW18 0AA', [['Mia', 103, 'female', 0, 'School club for one year'], ['Leo', 139, 'male', 0, 'Plays with family at weekends']]],
        ['Jordan', 'Bennett', 3, 'Ashford', 'TW15 0AA', [['Ava', 88, 'female', 1, null], ['Noah', 112, 'male', 1, 'Summer camp']]],
        ['Robin', 'Carter', 5, 'Shepperton', 'TW17 0AA', [['Isla', 163, 'female', 2, 'Club player for three years']]],
        ['Casey', 'Doyle', 8, 'Sunbury-on-Thames', 'TW16 0AA', [['Finn', 122, 'male', 0, null], ['Ruby', 77, 'female', 0, null]]],
        ['Sam', 'Okafor', 11, 'Staines-upon-Thames', 'TW18 0AB', [['Zara', 97, 'female', 0, 'Some badminton'], ['Kofi', 70, 'male', 0, null]]],
        ['Priya', 'Shah', 15, 'Ashford', 'TW15 0AB', [['Anaya', 131, 'female', 1, 'School team'], ['Rohan', 95, 'male', 1, null]]],
        ['Taylor', 'Evans', 19, 'Stanwell', 'TW19 0AA', [['Harry', 109, 'male', 2, null]]],
        ['Morgan', 'Price', 24, 'Shepperton', 'TW17 0AB', [['Ella', 148, 'female', 2, 'Two years of group lessons'], ['Jack', 126, 'male', 2, null], ['Poppy', 74, 'female', 2, null]]],
        ['Jamie', 'Walsh', 31, 'Sunbury-on-Thames', 'TW16 0AB', [['Oscar', 171, 'male', 0, 'County trials']]],
        ['Lena', 'Kowalski', 38, 'Ashford', 'TW15 0AC', [['Hanna', 100, 'female', 1, null], ['Jan', 82, 'male', 1, null]]],
        ['Chris', 'Nguyen', 46, 'Staines-upon-Thames', 'TW18 0AC', [['Lily', 117, 'female', 0, 'Mini tennis']]],
        ['Dana', 'Hughes', 55, 'Stanwell', 'TW19 0AB', [['Dana', 446, 'female', 2, 'Returning after ten years'], ['Theo', 90, 'male', 2, null]]],
    ];

    private const COACHES = [
        ['Rachel', 'Stone', 'Level 4 senior club coach', 'Leads the junior programme and the beginner sessions.'],
        ['Marcus', 'Bell', 'Level 3 coach', 'Works with players aged 10 and over.'],
        ['Yuki', 'Tanaka', 'Level 2 coach', 'Mini tennis and first-time players.'],
        ['Owen', 'Fraser', 'Level 2 coach', 'Weekend groups and holiday camps.'],
    ];

    private const PLANS = [
        ['Junior monthly', 'One group session a week in term time.', 3200, BillingType::Monthly, 1, 'month', 4],
        ['Junior quarterly', 'One group session a week, paid each quarter.', 9000, BillingType::Quarterly, 3, 'month', 12],
        ['Family yearly', 'Unlimited group sessions for one child, all year.', 34000, BillingType::Yearly, 1, 'year', null],
        ['Holiday camp', 'Five days of coaching in the school holidays.', 11500, BillingType::OneTime, 5, 'day', 5],
        ['Summer trial pass', 'Last summer only.', 4500, BillingType::OneTime, 6, 'week', 6],
    ];

    public function run(Accounts $accounts): void
    {
        // These accounts share a published password, so they must never reach a live server.
        if (app()->isProduction()) {
            $this->command?->warn('Demo data is not seeded in production. Use php artisan admin:create for the first login.');

            return;
        }

        if (User::exists()) {
            return;
        }

        $password = Hash::make(config('club.demo_password'));

        User::create(['role' => Role::Admin, 'first_name' => 'Demo', 'last_name' => 'Admin', 'email' => 'admin@example.com', 'password' => $password, 'email_verified_at' => now()]);

        $this->content();
        $sports = collect(['Tennis', 'Mini tennis', 'Pickleball'])->map(fn (string $name) => Sport::create(['name' => $name]));
        $locations = collect([
            ['name' => 'Riverside Courts', 'address' => '1 Example Lane, Staines-upon-Thames'],
            ['name' => 'Oakfield School', 'address' => '2 Example Road, Ashford'],
            ['name' => 'Meadow Park', 'address' => '3 Example Way, Shepperton'],
        ])->map(fn (array $location) => Location::create($location));

        foreach (self::PLANS as $index => [$name, $description, $price, $billing, $count, $unit, $limit]) {
            MembershipPlan::create([
                'name' => $name, 'description' => $description, 'price_pence' => $price, 'billing_type' => $billing,
                'validity_count' => $count, 'validity_unit' => $unit, 'session_limit' => $limit,
                'is_active' => $index < 4,
            ]);
        }

        foreach (self::COACHES as $index => [$first, $last, $qualification, $bio]) {
            $accounts->addCoach(
                ['first_name' => $first, 'last_name' => $last, 'email' => mb_strtolower("{$first}.{$last}@example.com"), 'mobile' => '+44770090080'.$index],
                ['qualification' => $qualification, 'bio' => $bio],
            );
        }

        // Oldest first, so the ID numbers follow the joining dates.
        foreach (array_reverse(self::FAMILIES, true) as $index => [$first, $last, $daysAgo, $town, $postcode, $children]) {
            $joined = now()->subDays($daysAgo)->setTime(9 + $index, 12);
            $user = User::create([
                'role' => Role::Parent, 'first_name' => $first, 'last_name' => $last,
                'email' => mb_strtolower("{$first}.{$last}@example.com"), 'mobile' => sprintf('+447700900%03d', 100 + $index),
                'password' => $password, 'email_verified_at' => $joined, 'terms_accepted_at' => $joined, 'terms_version' => Page::termsVersion(),
            ]);
            $guardian = $user->guardian()->make(['address_line_1' => ($index + 10).' Example Street', 'town' => $town, 'county' => 'Surrey', 'postcode' => $postcode]);
            $guardian->forceFill(['created_at' => $joined])->save();

            foreach ($children as $position => [$name, $months, $gender, $location, $experience]) {
                $player = new Player([
                    'guardian_id' => $guardian->id, 'first_name' => $name, 'last_name' => $last,
                    'date_of_birth' => now()->subMonths($months)->subDays($index)->toDateString(), 'gender' => Gender::from($gender),
                    'sport_id' => $sports[$months < 96 ? 1 : 0]->id, 'location_id' => $locations[$location]->id, 'experience' => $experience,
                    'emergency_name' => "Pat {$last}", 'emergency_relationship' => 'Grandparent', 'emergency_phone' => sprintf('+447700900%03d', 300 + $index),
                    'joined_on' => $joined->toDateString(),
                ]);
                $player->forceFill(['created_at' => $joined->copy()->addMinutes($position + 5)])->save();
            }
        }

        // One example of each other state, for the filters in the Admin Panel.
        $accounts->setActive(User::where('email', 'jamie.walsh@example.com')->sole(), false);
        Player::where('first_name', 'Finn')->sole()->update(['is_active' => false]);
        $accounts->addParent(['first_name' => 'Billie', 'last_name' => 'Ford', 'email' => 'billie.ford@example.com', 'mobile' => '+447700900150'], ['town' => 'Ashford'], invite: false);
        $accounts->enablePlayerLogin(Player::where('first_name', 'Mia')->sole(), config('club.demo_password'));
    }

    private function content(): void
    {
        $note = 'This is placeholder text for the demo. The club will supply the final wording.';

        foreach ([
            ['terms', 'Terms and conditions', "{$note}\n\nYour account\nKeep your details up to date and your password private. You are responsible for the profiles you add for your children.\n\nBookings and payments\nBooking, cancellation and refund rules will appear here before bookings open."],
            ['privacy', 'Privacy policy', "{$note}\n\nWhat we collect\nYour name and contact details, and your children's names, dates of birth, optional photos and emergency contacts.\n\nHow we use it\nTo run sessions safely, manage memberships and contact you about them.\n\nYour choices\nYou can see and correct your details in the app at any time. Contact the club to have your data removed."],
            ['about', 'About us', "{$note}\n\nWe run friendly tennis sessions for children, teenagers and adults at several local venues, from first-time players to club regulars."],
            ['contact', 'Contact us', 'Send us a message or call us. We usually reply within one working day.'],
        ] as [$slug, $title, $body]) {
            Page::create(compact('slug', 'title', 'body'));
        }

        foreach (['contact_email' => 'hello@example.com', 'contact_phone' => '+447700900999', 'contact_address' => "Riverside Courts\n1 Example Lane\nStaines-upon-Thames"] as $key => $value) {
            Setting::create(compact('key', 'value'));
        }
    }
}
