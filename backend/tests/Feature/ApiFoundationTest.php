<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiFoundationTest extends TestCase
{
    use RefreshDatabase;

    public function test_health_endpoint_returns_ok(): void
    {
        $this->getJson('/api/health')->assertOk()->assertExactJson(['status' => 'ok']);
    }

    public function test_guest_gets_a_json_401_even_when_asking_for_html(): void
    {
        $this->get('/api/user', ['Accept' => 'text/html'])
            ->assertUnauthorized()
            ->assertExactJson(['message' => 'Unauthenticated.']);
    }

    public function test_unknown_url_returns_json_404(): void
    {
        $this->get('/not-a-page', ['Accept' => 'text/html'])
            ->assertNotFound()
            ->assertHeader('Content-Type', 'application/json');
    }

    public function test_bearer_token_identifies_the_user_and_hides_the_password(): void
    {
        $user = User::factory()->create();

        $this->withToken($user->createToken('test')->plainTextToken)
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('email', $user->email)
            ->assertJsonMissingPath('password');
    }

    public function test_api_allows_cross_origin_requests(): void
    {
        $this->getJson('/api/health', ['Origin' => 'http://localhost:8081'])
            ->assertHeader('Access-Control-Allow-Origin', '*');
    }

    public function test_seeding_twice_does_not_duplicate_demo_users(): void
    {
        $this->seed();
        $this->seed();

        $this->assertDatabaseCount('users', count(DatabaseSeeder::DEMO_USERS));
    }
}
