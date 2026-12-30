<?php

namespace Tests\Feature;

use App\Models\Location;
use App\Models\Player;
use App\Models\Sport;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ChildrenTest extends TestCase
{
    use RefreshDatabase;

    private User $parent;

    private array $form;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');

        $this->parent = User::factory()->create();
        $this->form = [
            'first_name' => 'Mia', 'last_name' => 'Morgan', 'date_of_birth' => '2018-05-14', 'gender' => 'female',
            'sport_id' => Sport::create(['name' => 'Tennis'])->id, 'location_id' => Location::create(['name' => 'Riverside Courts'])->id,
            'emergency_name' => 'Sam Morgan', 'emergency_phone' => '07700 900456',
        ];
    }

    public function test_parent_adds_several_children_each_with_their_own_id(): void
    {
        $this->travelTo('2026-05-13');
        $first = $this->loginAs($this->parent)->postJson('/api/children', $this->form)->assertCreated()
            ->assertJsonPath('data.age', 7)->assertJsonPath('data.status', 'Player Registered')->assertJsonPath('data.sport.name', 'Tennis');
        $second = $this->postJson('/api/children', [...$this->form, 'first_name' => 'Leo'])->assertCreated();

        $this->assertMatchesRegularExpression('/^PLY-\d{6}$/', $first->json('data.code'));
        $this->assertNotSame($first->json('data.code'), $second->json('data.code'));

        $this->travelTo('2026-05-14');
        $this->getJson('/api/children')->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('data.0.age', 8);
    }

    public function test_child_form_is_checked(): void
    {
        $this->loginAs($this->parent)->postJson('/api/children', [])
            ->assertJsonValidationErrors(['first_name', 'last_name', 'date_of_birth', 'gender', 'sport_id', 'location_id', 'emergency_name', 'emergency_phone']);
        $this->postJson('/api/children', [...$this->form, 'date_of_birth' => now()->addDay()->toDateString()])->assertJsonValidationErrors('date_of_birth');
        $this->postJson('/api/children', [...$this->form, 'location_id' => 999])->assertJsonValidationErrors('location_id');
    }

    public function test_the_same_child_cannot_be_added_twice(): void
    {
        $this->loginAs($this->parent)->postJson('/api/children', $this->form)->assertCreated();
        $this->postJson('/api/children', [...$this->form, 'first_name' => 'mia'])->assertJsonValidationErrors(['first_name' => 'already on the account']);
    }

    public function test_a_switched_off_location_stays_on_existing_children_only(): void
    {
        $id = $this->loginAs($this->parent)->postJson('/api/children', $this->form)->json('data.id');
        Location::sole()->update(['is_active' => false]);

        $this->putJson("/api/children/{$id}", [...$this->form, 'experience' => 'One year'])->assertOk()->assertJsonPath('data.experience', 'One year');
        $this->postJson('/api/children', [...$this->form, 'first_name' => 'Leo'])->assertJsonValidationErrors('location_id');
    }

    public function test_other_families_are_out_of_reach(): void
    {
        $other = Player::factory()->create();
        $this->loginAs($this->parent);

        $this->getJson("/api/children/{$other->id}")->assertNotFound();
        $this->putJson("/api/children/{$other->id}", $this->form)->assertNotFound();
        $this->putJson("/api/children/{$other->id}/login", ['password' => 'long-enough'])->assertNotFound();
        $this->deleteJson("/api/children/{$other->id}/login")->assertNotFound();
        $this->deleteJson("/api/children/{$other->id}/photo")->assertNotFound();
        $this->post("/api/children/{$other->id}/photo", ['photo' => UploadedFile::fake()->image('a.jpg')])->assertNotFound();
    }

    public function test_a_parent_cannot_set_fields_meant_for_the_club(): void
    {
        $other = User::factory()->create();
        $id = $this->loginAs($this->parent)->postJson('/api/children', [...$this->form, 'guardian_id' => $other->guardian->id, 'notes' => 'x', 'is_active' => false])->json('data.id');

        $player = Player::find($id);
        $this->assertSame($this->parent->guardian->id, $player->guardian_id);
        $this->assertNull($player->notes);
        $this->assertTrue($player->refresh()->is_active);
    }

    public function test_photo_is_resized_private_and_only_opens_with_a_signed_link(): void
    {
        $player = Player::factory()->create(['guardian_id' => $this->parent->guardian->id]);
        $url = $this->loginAs($this->parent)->post("/api/children/{$player->id}/photo", ['photo' => UploadedFile::fake()->image('mia.png', 1200, 900)])
            ->assertOk()->json('data.photo_url');

        $this->assertStringStartsWith("/api/photos/{$player->id}?", $url);
        [$width, $height] = getimagesizefromstring(Storage::disk('local')->get($player->refresh()->photo_path));
        $this->assertSame([640, 640], [$width, $height]);

        $this->flushHeaders();
        $this->get($url)->assertOk()->assertHeader('Content-Type', 'image/jpeg');
        $this->get("/api/photos/{$player->id}")->assertForbidden();
        $this->travel(7)->hours();
        $this->get($url)->assertForbidden();

        $path = $player->photo_path;
        $this->loginAs($this->parent)->deleteJson("/api/children/{$player->id}/photo")->assertOk()->assertJsonPath('data.photo_url', null);
        Storage::disk('local')->assertMissing($path);
    }

    public function test_photo_must_be_an_image(): void
    {
        $player = Player::factory()->create(['guardian_id' => $this->parent->guardian->id]);
        $this->loginAs($this->parent)->post("/api/children/{$player->id}/photo", ['photo' => UploadedFile::fake()->create('x.pdf', 10, 'application/pdf')])->assertJsonValidationErrors('photo');
        $this->post("/api/children/{$player->id}/photo", ['photo' => UploadedFile::fake()->createWithContent('x.jpg', "\xFF\xD8\xFF\xE0broken")])->assertUnprocessable();
    }

    public function test_child_logs_in_with_the_player_id_and_sees_only_their_own_profile(): void
    {
        $player = Player::factory()->create(['guardian_id' => $this->parent->guardian->id]);
        $this->loginAs($this->parent)->putJson("/api/children/{$player->id}/login", ['password' => 'child-pass'])->assertOk()->assertJsonPath('data.has_login', true);

        $token = $this->postJson('/api/auth/login', ['login' => strtolower($player->code), 'password' => 'child-pass'])
            ->assertOk()->assertJsonPath('data.user.role', 'player')->assertJsonPath('data.user.player.code', $player->code)->json('data.token');

        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/profile')->assertOk()->assertJsonPath('data.player.id', $player->id)->assertJsonMissingPath('data.email');
        $this->getJson('/api/children')->assertForbidden();
        $this->getJson("/api/children/{$player->id}")->assertForbidden();
        $this->putJson('/api/profile', [])->assertForbidden();
        $this->getJson('/api/admin/players')->assertForbidden();
    }

    public function test_parent_can_change_and_remove_a_child_login(): void
    {
        $player = Player::factory()->create(['guardian_id' => $this->parent->guardian->id]);
        $this->loginAs($this->parent)->putJson("/api/children/{$player->id}/login", ['password' => 'first-pass']);
        $this->putJson("/api/children/{$player->id}/login", ['password' => 'second-pass'])->assertOk();

        $this->postJson('/api/auth/login', ['login' => $player->code, 'password' => 'first-pass'])->assertUnprocessable();
        $this->postJson('/api/auth/login', ['login' => $player->code, 'password' => 'second-pass'])->assertOk();

        $this->app['auth']->forgetGuards();
        $this->deleteJson("/api/children/{$player->id}/login")->assertOk()->assertJsonPath('data.has_login', false);
        $this->postJson('/api/auth/login', ['login' => $player->code, 'password' => 'second-pass'])->assertUnprocessable();
        $this->assertModelExists($player);
    }
}
