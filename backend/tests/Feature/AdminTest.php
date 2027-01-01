<?php

namespace Tests\Feature;

use App\Mail\InviteMail;
use App\Models\Coach;
use App\Models\Guardian;
use App\Models\MembershipPlan;
use App\Models\Player;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        $this->seed();
        $this->admin = User::where('email', config('club.demo_admin.email'))->sole();
    }

    public function test_admin_logs_in_and_out(): void
    {
        $token = $this->postJson('/api/admin/login', ['email' => ucfirst(config('club.demo_admin.email')), 'password' => config('club.demo_admin.password')])->assertOk()->json('data.token');
        $this->withToken($token)->getJson('/api/admin/me')->assertOk()->assertJsonPath('data.name', 'Demo Admin');
        $this->postJson('/api/admin/logout')->assertOk();
        $this->assertSame(0, $this->admin->tokens()->count());

        $this->postJson('/api/admin/login', ['email' => 'alex.morgan@example.com', 'password' => 'password'])->assertUnprocessable();
    }

    public function test_every_admin_route_refuses_guests_and_parents(): void
    {
        $routes = collect(Route::getRoutes()->getRoutes())->filter(fn ($route) => str_starts_with($route->uri(), 'api/admin/') && $route->uri() !== 'api/admin/login');
        $this->assertGreaterThan(25, $routes->count());

        $urls = $routes->map(fn ($route) => [$route->methods()[0], '/'.preg_replace('/\{\w+\}/', '1', strtr($route->uri(), ['admin/{list}' => 'admin/sports', '{slug}' => 'terms']))]);

        $urls->each(fn ($url) => $this->json(...$url)->assertUnauthorized());

        $this->loginAs(User::where('email', 'alex.morgan@example.com')->sole());
        $urls->each(fn ($url) => $this->json(...$url)->assertForbidden());
    }

    public function test_dashboard_counts_match_the_data(): void
    {
        $data = $this->loginAs($this->admin)->getJson('/api/admin/dashboard')->assertOk()->json('data');

        $this->assertSame(Player::where('is_active', true)->count(), $data['people']['players']['active']);
        $this->assertSame($data['people']['players']['active'], array_sum(array_column($data['people']['age_groups'], 'count')));
        $this->assertSame(['active' => 5, 'inactive' => 0], $data['plans']);
        $this->assertSame([['due' => 1, 'overdue' => 1, 'expired' => 1], 1, 1], [array_intersect_key($data['memberships'], ['due' => 1, 'overdue' => 1, 'expired' => 1]), $data['new_requests'], $data['orders_to_arrange']]);
        $this->assertContains('Leo Morgan', array_column($data['people']['newest'], 'name'));
    }

    public function test_parents_can_be_searched_and_filtered(): void
    {
        $this->loginAs($this->admin);

        $this->getJson('/api/admin/parents?search=alex+morgan')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.players_count', 2);
        $this->getJson('/api/admin/parents?search=PAR-000001')->assertJsonCount(1, 'data');
        $this->getJson('/api/admin/parents?search=zara')->assertJsonPath('data.0.last_name', 'Okafor');
        $this->getJson('/api/admin/parents?status=inactive')->assertJsonCount(1, 'data')->assertJsonPath('data.0.status', 'Deactivated');
        $this->getJson('/api/admin/parents?status=unverified')->assertJsonFragment(['name' => 'Billie Ford']);
        $this->getJson('/api/admin/parents?per_page=5&page=2')->assertJsonCount(5, 'data')->assertJsonPath('meta.total', 14);
    }

    public function test_admin_adds_a_parent_who_then_sets_a_password(): void
    {
        $form = ['first_name' => 'Nina', 'last_name' => 'Field', 'email' => 'nina@example.com', 'mobile' => '07700 900777', 'town' => 'Ashford', 'send_invite' => true];
        $id = $this->loginAs($this->admin)->postJson('/api/admin/parents', $form)->assertCreated()->assertJsonPath('data.status', 'Not verified')->json('data.id');
        Mail::assertSent(InviteMail::class, 'nina@example.com');

        $this->postJson('/api/admin/parents', $form)->assertJsonValidationErrors(['email', 'mobile']);
        $this->putJson("/api/admin/parents/{$id}", [...$form, 'first_name' => 'Nia'])->assertOk()->assertJsonPath('data.name', 'Nia Field');
    }

    public function test_deactivated_parent_is_logged_out_and_can_be_switched_on_again(): void
    {
        $user = User::where('email', 'alex.morgan@example.com')->sole();
        $user->createToken('phone');
        $url = "/api/admin/parents/{$user->guardian->id}/status";

        $this->loginAs($this->admin)->patchJson($url, ['is_active' => false])->assertOk()->assertJsonPath('data.status', 'Deactivated')->assertJsonCount(2, 'data.players');
        $this->assertSame(0, $user->tokens()->count());
        $this->postJson('/api/auth/login', ['login' => $user->email, 'password' => 'password'])->assertForbidden();

        $this->patchJson($url, ['is_active' => true])->assertOk();
        $this->postJson('/api/auth/login', ['login' => $user->email, 'password' => 'password'])->assertOk();
    }

    public function test_players_can_be_filtered_added_and_edited(): void
    {
        $this->loginAs($this->admin);
        $this->getJson('/api/admin/players?search=mia+morgan')->assertJsonCount(1, 'data')->assertJsonPath('data.0.parent.name', 'Alex Morgan');
        $this->getJson('/api/admin/players?status=inactive')->assertJsonCount(1, 'data')->assertJsonPath('data.0.first_name', 'Finn');

        $ages = array_column($this->getJson('/api/admin/players?age_min=7&age_max=9&per_page=100')->json('data'), 'age');
        $this->assertNotEmpty($ages);
        $this->assertSame([], array_diff($ages, [7, 8, 9]));

        $player = Player::first();
        $form = [
            'parent_id' => Guardian::first()->id, 'first_name' => 'New', 'last_name' => 'Player', 'date_of_birth' => '2017-01-01', 'gender' => 'other',
            'sport_id' => $player->sport_id, 'location_id' => $player->location_id, 'emergency_name' => 'Ann', 'emergency_phone' => '07700 900001', 'notes' => 'Left-handed',
        ];
        $id = $this->postJson('/api/admin/players', $form)->assertCreated()->assertJsonPath('data.notes', 'Left-handed')->json('data.id');
        $this->putJson("/api/admin/players/{$id}", [...$form, 'first_name' => 'Newer'])->assertOk()->assertJsonPath('data.name', 'Newer Player');
        $this->patchJson("/api/admin/players/{$id}/status", ['is_active' => false])->assertJsonPath('data.status', 'Deactivated');
    }

    public function test_private_notes_never_reach_the_parent(): void
    {
        $player = Player::where('first_name', 'Mia')->sole();
        $player->update(['notes' => 'club only']);
        $player->guardian->update(['notes' => 'club only']);

        $this->loginAs($player->guardian->user);
        $this->assertStringNotContainsString('club only', $this->getJson("/api/children/{$player->id}")->content().$this->getJson('/api/profile')->content());
    }

    public function test_coaches_can_be_managed(): void
    {
        $form = ['first_name' => 'Kim', 'last_name' => 'Lee', 'email' => 'kim@example.com', 'mobile' => '07700 900888', 'qualification' => 'Level 2'];
        $id = $this->loginAs($this->admin)->postJson('/api/admin/coaches', $form)->assertCreated()->json('data.id');

        $this->assertSame(sprintf('COA-%06d', $id), Coach::find($id)->code);
        $this->putJson("/api/admin/coaches/{$id}", [...$form, 'qualification' => 'Level 3'])->assertOk()->assertJsonPath('data.qualification', 'Level 3');
        $this->getJson('/api/admin/coaches?search=level+3+kim')->assertJsonCount(1, 'data');
        $this->patchJson("/api/admin/coaches/{$id}/status", ['is_active' => false])->assertJsonPath('data.is_active', false);
        $this->getJson('/api/admin/coaches?status=inactive')->assertJsonCount(1, 'data');
    }

    public function test_plans_can_be_managed(): void
    {
        $form = ['name' => 'Adult monthly', 'price_pence' => 4550, 'billing_type' => 'monthly', 'validity_count' => 1, 'validity_unit' => 'month', 'session_limit' => null];
        $id = $this->loginAs($this->admin)->postJson('/api/admin/plans', $form)->assertCreated()->assertJsonPath('data.is_active', true)->json('data.id');

        $this->postJson('/api/admin/plans', $form)->assertJsonValidationErrors('name');
        $this->postJson('/api/admin/plans', [...$form, 'name' => 'X', 'billing_type' => 'weekly', 'price_pence' => -1])->assertJsonValidationErrors(['billing_type', 'price_pence']);
        $this->putJson("/api/admin/plans/{$id}", [...$form, 'price_pence' => 5000])->assertOk()->assertJsonPath('data.price_pence', 5000);
        $this->patchJson("/api/admin/plans/{$id}/status", ['is_active' => false])->assertOk();
        $this->assertFalse(MembershipPlan::find($id)->is_active);
    }

    public function test_sports_locations_and_content_changes_reach_the_app(): void
    {
        $this->loginAs($this->admin);
        $id = $this->postJson('/api/admin/locations', ['name' => 'New Courts', 'address' => 'Somewhere'])->assertCreated()->json('data.id');
        $this->assertContains('New Courts', array_column($this->getJson('/api/options')->json('data.locations'), 'name'));
        $this->putJson("/api/admin/locations/{$id}", ['name' => 'New Courts', 'is_active' => false])->assertOk();
        $this->assertNotContains('New Courts', array_column($this->getJson('/api/options')->json('data.locations'), 'name'));
        $this->postJson('/api/admin/sports', ['name' => 'Tennis'])->assertJsonValidationErrors('name');

        $this->putJson('/api/admin/content/pages/about', ['title' => 'About', 'body' => 'Hello'])->assertOk();
        $this->getJson('/api/pages/about')->assertJsonPath('data.body', 'Hello');
        $this->putJson('/api/admin/content/contact', ['email' => 'club@example.com', 'phone' => '07700 900111', 'address' => null])->assertOk();
        $this->getJson('/api/pages/contact')->assertJsonPath('data.contact.phone', '+447700900111');

        $this->get('/')->assertSee('Coming soon to the App Store')->assertDontSee('App for iPhone');
        $this->putJson('/api/admin/content/app', ['ios' => 'https://example.com/app', 'android' => null])->assertJsonValidationErrors('ios');
        $this->putJson('/api/admin/content/app', ['ios' => 'https://apps.apple.com/gb/app/id1', 'android' => null])->assertOk()->assertJsonPath('data.ios', 'https://apps.apple.com/gb/app/id1');
        $this->getJson('/api/admin/content')->assertJsonPath('data.app.android', null);
        $this->get('/')->assertSee('https://apps.apple.com/gb/app/id1')->assertDontSee('App for Android')->assertDontSee('Coming soon');
    }
}
