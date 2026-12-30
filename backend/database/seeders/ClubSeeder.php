<?php

namespace Database\Seeders;

use App\Enums\BillingType;
use App\Models\Location;
use App\Models\MembershipPlan;
use App\Models\Page;
use App\Models\Setting;
use App\Models\Sport;
use Illuminate\Database\Seeder;

/**
 * The club's public information, taken from its website: plans, texts, contact details and venues.
 * It also runs on the live server. It only fills in what is missing, so it never undoes a change
 * the Admin made.
 */
class ClubSeeder extends Seeder
{
    private const COURT = ['Booking access to our courts (floodlights payable)', 'Access outside coaching sessions', 'Year-round usage'];

    private const SEPARATE = 'Coaching sessions are available without court membership. A £10 guest court fee applies per session. Coaching services and court membership are provided separately.';

    public function run(): void
    {
        foreach (['terms' => 'Terms and conditions', 'privacy' => 'Privacy policy', 'refunds' => 'Refunds and cancellation', 'about' => 'About us', 'contact' => 'Contact us', 'coaching' => 'Group coaching'] as $slug => $title) {
            Page::firstOrCreate(['slug' => $slug], ['title' => $title, 'body' => trim(file_get_contents(database_path("content/{$slug}.txt")))]);
        }

        foreach (['contact_email' => 'tennisspelthorne@gmail.com', 'contact_phone' => '+447956493529', 'contact_address' => "Fordbridge Park\nAshford\nTW15 3SJ"] as $key => $value) {
            Setting::firstOrCreate(['key' => $key], ['value' => $value]);
        }

        if (Sport::doesntExist()) {
            foreach (['Tennis', 'Mini tennis', 'Pickleball'] as $name) {
                Sport::create(['name' => $name]);
            }
        }

        if (Location::doesntExist()) {
            Location::create(['name' => 'Fordbridge Park', 'address' => 'Kingston Road, Ashford, TW15 3SJ']);
            Location::create(['name' => 'Staines Leisure Centre', 'address' => 'Knowle Green, Staines-upon-Thames, TW18 1AJ']);
            Location::create(['name' => 'Staines Prep', 'address' => '3-5 Gresham Road, Staines-upon-Thames, TW18 2BT']);
        }

        if (MembershipPlan::doesntExist()) {
            $coaching = ['Up to 5 coaching sessions a month (£25)', 'Flexible attendance across the week', 'Structured coaching environment', 'Court membership (£19)', ...self::COURT];

            // The names give the same addresses as the shop on the old website.
            $this->plan('Junior Tots Plan', 4400, 5, self::SEPARATE, $coaching);
            $this->plan('Adult Plan', 4400, 5, self::SEPARATE, $coaching);
            $this->plan('Junior Performance Plan', 8500, null, self::SEPARATE, ['Coaching programme (£66)', 'Players are invited to up to 2 Performance training sessions a week', 'Structured coaching environment', 'Court membership (£19)', ...self::COURT]);
            $this->plan('Pickleball Plan', 2300, 4, 'Just over £5 a week! Really flexible, allowing you to attend any day in the week. This programme is open to everyone.', ['Up to 4 organised pickleball sessions a month', 'Any day of the week, all year round', 'Pickleball court booking (floodlight fee payable)']);
            $this->plan('Court Membership', 1900, null, 'Book our courts and play when it suits you.', self::COURT);
        }
    }

    private function plan(string $name, int $pence, ?int $sessions, string $description, array $features): void
    {
        MembershipPlan::create([
            'name' => $name, 'price_pence' => $pence, 'session_limit' => $sessions, 'description' => $description, 'features' => implode("\n", $features),
            'billing_type' => BillingType::Monthly, 'validity_count' => 1, 'validity_unit' => 'month', 'position' => MembershipPlan::count() + 1,
        ]);
    }
}
