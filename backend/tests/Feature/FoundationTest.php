<?php

namespace Tests\Feature;

use App\Models\Player;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FoundationTest extends TestCase
{
    use RefreshDatabase;

    public function test_health_endpoint_returns_ok(): void
    {
        $this->getJson('/api/health')->assertOk()->assertExactJson(['status' => 'ok']);
    }

    public function test_guest_gets_a_json_401_even_when_asking_for_html(): void
    {
        $this->get('/api/profile', ['Accept' => 'text/html'])->assertUnauthorized()->assertExactJson(['message' => 'Unauthenticated.']);
    }

    public function test_unknown_url_returns_json_404(): void
    {
        $this->get('/api/not-a-page', ['Accept' => 'text/html'])->assertNotFound()->assertHeader('Content-Type', 'application/json');
    }

    public function test_api_allows_cross_origin_requests(): void
    {
        $this->getJson('/api/health', ['Origin' => 'http://localhost:8081'])->assertHeader('Access-Control-Allow-Origin', '*');
    }

    public function test_seeding_twice_does_not_duplicate_anything(): void
    {
        $this->seed();
        $counts = [User::count(), Player::count()];
        $this->seed();

        $this->assertSame($counts, [User::count(), Player::count()]);
        $this->assertGreaterThan(15, $counts[1]);
    }

    public function test_app_can_read_options_and_pages_without_a_login(): void
    {
        $this->seed();

        $this->getJson('/api/options')->assertOk()->assertJsonCount(3, 'data.sports')->assertJsonCount(3, 'data.locations')->assertJsonPath('data.pays_online', false);
        config(['services.stripe.demo' => true]);
        $this->getJson('/api/options')->assertJsonPath('data.pays_online', true);
        $this->getJson('/api/pages/terms')->assertOk()->assertJsonPath('data.title', 'Terms and conditions');
        $this->getJson('/api/pages/contact')->assertOk()->assertJsonPath('data.contact.email', 'tennisspelthorne@gmail.com');
        $this->getJson('/api/pages/secret')->assertNotFound();
    }

    public function test_admin_create_command_makes_a_working_login(): void
    {
        $this->artisan('admin:create')
            ->expectsQuestion('Email', 'Boss@Example.com')->expectsQuestion('First name', 'Real')->expectsQuestion('Last name', 'Admin')
            ->expectsQuestion('Password (at least 12 characters)', 'a-long-password')
            ->assertSuccessful();

        $this->postJson('/api/admin/login', ['email' => 'boss@example.com', 'password' => 'a-long-password'])->assertOk();

        // The same command helps an Admin who forgot the password.
        $this->artisan('admin:create')
            ->expectsQuestion('Email', 'boss@example.com')->expectsConfirmation('Real Admin already has a login. Set a new password?', 'yes')
            ->expectsQuestion('Password (at least 12 characters)', 'another-long-password')->assertSuccessful();
        $this->postJson('/api/admin/login', ['email' => 'boss@example.com', 'password' => 'another-long-password'])->assertOk();
    }
}
