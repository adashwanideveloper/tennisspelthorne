<?php

namespace Database\Seeders;

use App\Enums\Gender;
use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\Role;
use App\Models\Announcement;
use App\Models\Banner;
use App\Models\Location;
use App\Models\MembershipPlan;
use App\Models\Order;
use App\Models\Page;
use App\Models\Player;
use App\Models\SessionRequest;
use App\Models\Sport;
use App\Models\StaffRole;
use App\Models\User;
use App\Services\Accounts;
use App\Services\Payments;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * The club's public information (see ClubSeeder), and fake people for the demo. Never put real people here.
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

    /** Two roles for the Admin Panel, each with one user: what the role can see or change. */
    private const TEAM = [
        ['Front desk', ['schedule' => 'see', 'bookings' => 'change', 'people' => 'change', 'members' => 'change', 'payments' => 'see', 'requests' => 'change'], 'Nina', 'Hart'],
        ['Website editor', ['requests' => 'see', 'news' => 'change', 'content' => 'change'], 'Tom', 'Blake'],
    ];

    private const COACHES = [
        ['Rachel', 'Stone', 'Level 4 senior club coach', 'Leads the junior programme and the beginner sessions.'],
        ['Marcus', 'Bell', 'Level 3 coach', 'Works with players aged 10 and over.'],
        ['Yuki', 'Tanaka', 'Level 2 coach', 'Mini tennis and first-time players.'],
        ['Owen', 'Fraser', 'Level 2 coach', 'Weekend groups and holiday camps.'],
    ];

    public function run(Accounts $accounts): void
    {
        $this->call(ClubSeeder::class);

        // The demo accounts share a published password, so they must never reach a live server.
        if (app()->isProduction()) {
            $this->command?->warn('The demo people are not added in production. Use php artisan admin:create for the first login.');

            return;
        }

        if (User::exists()) {
            return;
        }

        $password = Hash::make(config('club.demo_password'));

        User::create(['role' => Role::Admin, 'staff_role_id' => StaffRole::full()->id, 'first_name' => 'Demo', 'last_name' => 'Admin', 'email' => config('club.demo_admin.email'), 'password' => config('club.demo_admin.password'), 'email_verified_at' => now()]);

        foreach (self::TEAM as [$name, $permissions, $first, $last]) {
            User::create([
                'role' => Role::Admin, 'staff_role_id' => StaffRole::create(['name' => $name, 'permissions' => $permissions])->id, 'first_name' => $first, 'last_name' => $last,
                'email' => mb_strtolower("{$first}.{$last}@example.com"), 'password' => $password, 'email_verified_at' => now(),
            ]);
        }

        $sports = Sport::orderBy('id')->get();
        $locations = Location::orderBy('id')->get();

        foreach (self::COACHES as $index => [$first, $last, $qualification, $bio]) {
            $accounts->addCoach(
                ['first_name' => $first, 'last_name' => $last, 'email' => mb_strtolower("{$first}.{$last}@example.com"), 'mobile' => '+44770090080'.$index],
                ['qualification' => $qualification, 'bio' => $bio],
            )->user->update(['password' => config('club.demo_password'), 'email_verified_at' => now()]);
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
        // Nobody gets an email about demo data.
        config(['mail.default' => 'array']);
        $this->call(BookingSeeder::class);
        $this->website();
        $this->news();
    }

    /** The banners on the Home screen of the app, and one announcement. */
    private function news(): void
    {
        foreach ([['Try pickleball on Fridays', 'Easy to learn, for ages 16 and over.', 'pickleball', '/book'], ['Memberships from £19 a month', 'Coaching and courts all year round.', 'adults', '/membership']] as $position => [$title, $text, $picture, $link]) {
            Banner::create(['title' => $title, 'text' => $text, 'image_path' => "site/img/{$picture}.jpg", 'link' => $link, 'position' => $position]);
        }

        $parents = User::where('role', Role::Parent)->where('is_active', true)->get();
        $text = ['title' => 'Courts closed on Sunday morning', 'body' => 'We are cleaning the courts at Fordbridge Park on Sunday until 09:30. All trials and classes go ahead.'];
        $parents->each(fn (User $parent) => $parent->notices()->create([...$text, 'kind' => 'news', 'link' => '/notices']));
        Announcement::create([...$text, 'audience' => 'everyone', 'recipients' => $parents->count()]);
    }

    /** What the two website forms look like in the Admin Panel. */
    private function website(): void
    {
        foreach ([
            ['Erin', 'Lane', 'Adult tennis', 'Some', 'Mondays, Wednesdays', 'I played at school and would like to start again.', 'new', 1],
            ['Theo', 'Marsh', 'Pickleball', 'None', 'Fridays', null, 'contacted', 4],
            ['Imani', 'Cole', 'Junior tennis', 'None', 'Saturdays', 'For my son, he is 8.', 'booked', 9],
        ] as $index => [$first, $last, $programme, $experience, $days, $message, $status, $daysAgo]) {
            $entry = new SessionRequest([
                'first_name' => $first, 'last_name' => $last, 'email' => mb_strtolower("{$first}.{$last}@example.com"), 'phone' => '+44770090040'.$index,
                'programme' => $programme, 'experience' => $experience, 'days' => $days, 'message' => $message, 'status' => $status,
            ]);
            $entry->forceFill(['created_at' => now()->subDays($daysAgo)])->save();
        }

        foreach ([
            ['Nadia', 'Frost', 'female', 34, null, 'adult-plan', OrderStatus::Requested, 1],
            ['Eli', 'Barnes', 'male', 9, 'Karen Barnes', 'junior-tots-plan', OrderStatus::Pending, 6],
        ] as $index => [$first, $last, $gender, $age, $guardian, $slug, $status, $daysAgo]) {
            $plan = MembershipPlan::firstWhere('slug', $slug);
            $order = new Order([
                'token' => Str::random(40), 'membership_plan_id' => $plan->id, 'plan_name' => $plan->name, 'price_pence' => $plan->price_pence, 'billing_type' => $plan->billing_type,
                'first_name' => $first, 'last_name' => $last, 'gender' => $gender, 'date_of_birth' => now()->subYears($age)->subMonths(2)->toDateString(), 'guardian_name' => $guardian,
                'email' => mb_strtolower("{$first}.{$last}@example.com"), 'phone' => '+44770090050'.$index, 'emergency_name' => "Pat {$last}", 'emergency_phone' => '+44770090060'.$index,
                'medical' => 'None', 'status' => $status, 'terms_accepted_at' => now()->subDays($daysAgo),
            ]);
            $order->forceFill(['created_at' => now()->subDays($daysAgo)])->save();
            // Not encrypted, so the demo can be read with any APP_KEY.
            DB::table('orders')->where('id', $order->id)->update(['medical' => 'None']);

            // The paid one gets an account, a player and a membership, as after a real payment.
            $payments = app(Payments::class);
            $payment = $payments->forOrder($order);
            $payment->forceFill(['created_at' => $order->created_at, 'is_request' => $status === OrderStatus::Requested])->save();
            if ($status === OrderStatus::Pending) {
                $payments->settle($payment, PaymentMethod::Online, 'DEMO-00051702', paidAt: $order->created_at);
            }
        }
    }
}
