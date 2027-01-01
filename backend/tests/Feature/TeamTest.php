<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Enums\Section;
use App\Models\ClubSession;
use App\Models\Guardian;
use App\Models\Player;
use App\Models\Programme;
use App\Models\StaffRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

/** Roles for the Admin Panel: what each user can see and change, and who decides about it. */
class TeamTest extends TestCase
{
    use RefreshDatabase;

    /** Open to everybody who can log in to the Admin Panel. */
    private const FOR_ALL = ['me', 'logout', 'password', 'dashboard', 'choices'];

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        $this->seed();
        $this->admin = User::where('email', config('club.demo_admin.email'))->sole();
    }

    /** @param array<string, string> $access */
    private function userWith(array $access): User
    {
        return User::factory()->create(['role' => Role::Admin, 'mobile' => null, 'staff_role_id' => StaffRole::create(['name' => 'Test '.StaffRole::count(), 'permissions' => $access])->id]);
    }

    /** @return Collection<int, array{method: string, url: string, needs: ?string}> */
    private function routes(): Collection
    {
        return collect(Route::getRoutes()->getRoutes())
            ->filter(fn ($route) => str_starts_with($route->uri(), 'api/admin/') && $route->uri() !== 'api/admin/login')
            ->map(fn ($route) => [
                'method' => $route->methods()[0],
                'url' => '/'.preg_replace('/\{\w+\}/', '999999', strtr($route->uri(), ['admin/{list}' => 'admin/sports', '{slug}' => 'terms'])),
                'needs' => str(collect($route->gatherMiddleware())->first(fn ($name) => is_string($name) && str_starts_with($name, 'may:')))->after('may:')->value() ?: null,
            ])->values();
    }

    public function test_every_admin_route_belongs_to_a_section(): void
    {
        $open = $this->routes()->whereNull('needs')->pluck('url')->map(fn (string $url) => substr($url, strlen('/api/admin/')))->all();
        $this->assertEqualsCanonicalizing(self::FOR_ALL, $open);

        $used = $this->routes()->pluck('needs')->filter()->unique()->values()->all();
        $this->assertEqualsCanonicalizing([...array_column(Section::cases(), 'value'), 'everything'], $used);
    }

    public function test_a_role_without_access_reaches_nothing(): void
    {
        $this->loginAs($this->userWith([]));
        foreach (self::FOR_ALL as $page) {
            if (! in_array($page, ['logout', 'password'])) {
                $this->getJson("/api/admin/{$page}")->assertOk();
            }
        }
        $this->routes()->whereNotNull('needs')->each(fn (array $route) => $this->json($route['method'], $route['url'])->assertForbidden()->assertJsonPath('code', 'no_access'));

        // Nor does a user whose role is missing.
        $lost = User::factory()->create(['role' => Role::Admin, 'mobile' => null]);
        $this->loginAs($lost)->getJson('/api/admin/bookings')->assertForbidden();
        $this->getJson('/api/admin/me')->assertJsonPath('data.role', 'No role')->assertJsonPath('data.is_full', false);
    }

    public function test_see_only_reads_and_change_also_writes(): void
    {
        foreach (['see' => false, 'change' => true] as $level => $writes) {
            $sections = array_fill_keys(array_column(Section::cases(), 'value'), $level);
            $this->loginAs($this->userWith($sections));

            foreach ($this->routes()->whereNotNull('needs') as ['method' => $method, 'url' => $url, 'needs' => $needs]) {
                $allowed = $needs !== 'everything' && ($writes || $method === 'GET');
                $response = $this->json($method, $url);
                // The record 999999 does not exist, so "allowed" ends in 404 or 422, and the lists in 200.
                $this->assertSame($allowed, $response->getStatusCode() !== 403, "{$level}: {$method} {$url} gave {$response->getStatusCode()}");
            }
        }
    }

    public function test_one_section_does_not_open_another(): void
    {
        $this->loginAs($this->userWith(['plans' => 'change', 'requests' => 'see']));
        foreach ($this->routes()->where('method', 'GET')->whereNotNull('needs') as ['url' => $url, 'needs' => $needs]) {
            $this->assertSame(in_array($needs, ['plans', 'requests']), $this->getJson($url)->getStatusCode() !== 403, $url);
        }
        $this->patchJson('/api/admin/session-requests/1', ['status' => 'closed'])->assertForbidden();
    }

    public function test_an_admin_makes_a_role_and_a_user_with_it(): void
    {
        $this->loginAs($this->admin);
        $sections = collect($this->getJson('/api/admin/roles')->assertOk()->assertJsonPath('data.roles.0.is_full', true)->json('data.sections'));
        $this->assertSame(array_column(Section::cases(), 'value'), $sections->pluck('key')->all());

        $role = $this->postJson('/api/admin/roles', ['name' => 'Court manager', 'access' => ['schedule' => 'change', 'bookings' => 'see', 'people' => null]])
            ->assertCreated()->assertExactJson(['data' => ['id' => StaffRole::max('id'), 'name' => 'Court manager', 'is_full' => false, 'users_count' => 0, 'access' => ['schedule' => 'change', 'bookings' => 'see']]])->json('data');

        $form = ['first_name' => 'Kim', 'last_name' => 'Lee', 'email' => 'Kim.Lee@Example.com ', 'staff_role_id' => $role['id'], 'password' => 'a-long-password'];
        $this->postJson('/api/admin/team', [...$form, 'password' => 'short'])->assertJsonValidationErrors('password');
        $id = $this->postJson('/api/admin/team', $form)->assertCreated()->assertJsonPath('data.role', 'Court manager')->json('data.id');
        $this->postJson('/api/admin/team', $form)->assertJsonValidationErrors('email');
        $this->assertStringNotContainsString('password', $this->getJson('/api/admin/team')->assertJsonFragment(['email' => 'kim.lee@example.com'])->content());

        $login = $this->postJson('/api/admin/login', ['email' => 'kim.lee@example.com', 'password' => 'a-long-password'])->assertOk()
            ->assertJsonPath('data.user.access', ['schedule' => 'change', 'bookings' => 'see'])->json('data.token');
        $this->app['auth']->forgetGuards();
        $this->withToken($login)->getJson('/api/admin/programmes')->assertOk();
        $this->getJson('/api/admin/payments')->assertForbidden();

        // A change of the role works at once, without a new login.
        $this->loginAs($this->admin)->putJson("/api/admin/roles/{$role['id']}", ['name' => 'Court manager', 'access' => ['payments' => 'see']])->assertOk();
        $this->app['auth']->forgetGuards();
        $this->withToken($login)->getJson('/api/admin/payments')->assertOk();
        $this->getJson('/api/admin/programmes')->assertForbidden();

        // A new password and "switched off" end the login.
        $this->loginAs($this->admin)->putJson("/api/admin/team/{$id}", [...$form, 'password' => null, 'first_name' => 'Kimi'])->assertOk()->assertJsonPath('data.name', 'Kimi Lee');
        $this->assertSame(1, User::find($id)->tokens()->count());
        $this->putJson("/api/admin/team/{$id}", [...$form, 'password' => 'another-password'])->assertOk();
        $this->assertSame(0, User::find($id)->tokens()->count());
        $this->patchJson("/api/admin/team/{$id}/status", ['is_active' => false])->assertOk()->assertJsonPath('data.is_active', false);
        $this->postJson('/api/admin/login', ['email' => 'kim.lee@example.com', 'password' => 'another-password'])->assertUnprocessable();

        $this->deleteJson("/api/admin/roles/{$role['id']}")->assertConflict()->assertJsonPath('code', 'in_use');
        $this->deleteJson("/api/admin/team/{$id}")->assertOk();
        $this->deleteJson("/api/admin/roles/{$role['id']}")->assertOk();
        $this->assertNull(User::find($id));
    }

    public function test_impossible_roles_are_refused(): void
    {
        $this->loginAs($this->admin);
        $this->postJson('/api/admin/roles', ['name' => 'Front desk', 'access' => ['plans' => 'see']])->assertJsonValidationErrors('name');
        foreach ([['plans' => 'everything'], ['everything' => 'change'], ['reports' => 'change'], ['import' => 'see']] as $access) {
            $this->postJson('/api/admin/roles', ['name' => 'New', 'access' => $access])->assertUnprocessable();
        }

        $full = StaffRole::full()->id;
        $this->putJson("/api/admin/roles/{$full}", ['name' => 'Less', 'access' => ['plans' => 'see']])->assertConflict();
        $this->deleteJson("/api/admin/roles/{$full}")->assertConflict();
        // Not through the form either.
        $this->assertFalse(StaffRole::find($this->postJson('/api/admin/roles', ['name' => 'Sly', 'access' => ['plans' => 'see'], 'is_full' => true])->assertCreated()->json('data.id'))->is_full);
    }

    public function test_nobody_can_lock_themselves_out_or_reach_families_through_the_team_page(): void
    {
        $this->loginAs($this->admin);
        $me = "/api/admin/team/{$this->admin->id}";
        $form = ['first_name' => 'Demo', 'last_name' => 'Boss', 'email' => $this->admin->email, 'staff_role_id' => $this->admin->staff_role_id];
        $this->putJson($me, $form)->assertOk()->assertJsonPath('data.name', 'Demo Boss');
        $this->putJson($me, [...$form, 'staff_role_id' => StaffRole::where('is_full', false)->value('id')])->assertConflict();
        $this->putJson($me, [...$form, 'password' => 'a-long-password'])->assertJsonValidationErrors('password');
        $this->patchJson("{$me}/status", ['is_active' => false])->assertConflict();
        $this->deleteJson($me)->assertConflict();

        $parent = User::where('role', Role::Parent)->first();
        $this->putJson("/api/admin/team/{$parent->id}", $form)->assertNotFound();
        $this->patchJson("/api/admin/team/{$parent->id}/status", ['is_active' => false])->assertNotFound();
        $this->deleteJson("/api/admin/team/{$parent->id}")->assertNotFound();
        $this->assertNotContains($parent->email, array_column($this->getJson('/api/admin/team')->json('data'), 'email'));
    }

    public function test_pages_leave_out_what_the_role_does_not_include(): void
    {
        $session = ClubSession::whereHas('bookings', fn ($booking) => $booking->live())->firstOrFail();
        $class = Programme::whereHas('players')->firstOrFail();
        $mia = Player::where('first_name', 'Mia')->sole();

        $this->loginAs($this->userWith(['schedule' => 'see']));
        $this->getJson("/api/admin/calendar/{$session->id}")->assertOk()->assertJsonPath('data.session.id', $session->id)->assertJsonPath('data.bookings', null);
        $this->getJson("/api/admin/programmes/{$class->id}")->assertOk()->assertJsonPath('data.players', null);
        $dashboard = $this->getJson('/api/admin/dashboard')->assertOk()->json('data');
        $this->assertSame(['today'], array_keys(array_filter($dashboard, fn ($part) => $part !== null)));
        // The choices for the filters hold names only.
        $choices = $this->getJson('/api/admin/choices')->assertOk()->json('data');
        $this->assertSame(['id', 'name'], array_keys($choices['coaches'][0]));

        $this->loginAs($this->userWith(['schedule' => 'see', 'bookings' => 'see']));
        $this->assertNotEmpty($this->getJson("/api/admin/calendar/{$session->id}")->json('data.bookings'));
        $this->assertNotEmpty($this->getJson("/api/admin/programmes/{$class->id}")->json('data.players'));

        $this->loginAs($this->userWith(['members' => 'see']));
        $this->getJson("/api/admin/players/{$mia->id}/membership")->assertOk()->assertJsonPath('data.membership.player.name', 'Mia Morgan')
            ->assertJsonPath('data.payments', null)->assertJsonPath('data.bookings', null)->assertJsonPath('data.attendance', null);
        $this->get('/api/admin/export/members?format=csv')->assertOk();
        $this->getJson('/api/admin/export/payments?format=csv')->assertForbidden();
    }

    public function test_only_full_access_deletes_a_family(): void
    {
        $family = Guardian::whereHas('players')->firstOrFail();
        $this->loginAs($this->userWith(array_fill_keys(array_column(Section::cases(), 'value'), 'change')));
        $this->deleteJson("/api/admin/parents/{$family->id}")->assertForbidden();
        $this->loginAs($this->admin)->deleteJson("/api/admin/parents/{$family->id}")->assertOk();
    }

    public function test_the_server_command_gives_full_access(): void
    {
        $this->artisan('admin:create')->expectsQuestion('Email', 'owner@example.com')->expectsQuestion('First name', 'Olive')->expectsQuestion('Last name', 'Owner')
            ->expectsQuestion('Password (at least 12 characters)', 'a-long-password')->assertSuccessful();
        $this->assertTrue(User::where('email', 'owner@example.com')->sole()->staffRole->is_full);

        // The way back in when nobody with full access is left.
        $nina = User::where('email', 'nina.hart@example.com')->sole();
        $this->artisan('admin:create')->expectsQuestion('Email', $nina->email)->expectsConfirmation('Nina Hart already has a login. Set a new password?', 'yes')
            ->expectsQuestion('Password (at least 12 characters)', 'a-long-password')->expectsConfirmation('Nina Hart has the role "Front desk". Give full access?', 'yes')->assertSuccessful();
        $this->assertTrue($nina->refresh()->staffRole->is_full);
    }
}
