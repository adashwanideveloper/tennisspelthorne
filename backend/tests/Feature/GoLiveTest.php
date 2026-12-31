<?php

namespace Tests\Feature;

use App\Models\Player;
use App\Models\User;
use App\Services\Backups;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/** Backups, and the list of what is missing before real families use the server. */
class GoLiveTest extends TestCase
{
    // Not RefreshDatabase, see DataTransferTest.
    use DatabaseMigrations;

    private const PHOTO = 'player-photos/phpunit-backup.jpg';

    private string $folder;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
        $this->folder = storage_path('framework/testing/backups-'.getmypid());
        config(['club.backup' => ['every' => 'monthly', 'keep' => 2, 'path' => $this->folder, 'password' => 'secret-1']]);
        File::ensureDirectoryExists(storage_path('app/private/player-photos'));
        File::put(storage_path('app/private/'.self::PHOTO), 'a photo');
    }

    protected function tearDown(): void
    {
        // Laravel asks before it empties the tables of a live server.
        $this->app['env'] = 'testing';
        File::deleteDirectory($this->folder);
        File::delete(storage_path('app/private/'.self::PHOTO));
        parent::tearDown();
    }

    public function test_a_backup_brings_everything_back(): void
    {
        $players = Player::count();
        $hash = User::orderBy('id')->value('password');
        $this->artisan('backup:make')->assertSuccessful()->doesntExpectOutputToContain('not locked');
        $file = app(Backups::class)->all()->sole();

        // Without the password nobody can read a name in it.
        $this->assertStringNotContainsString('Mia', (string) file_get_contents($file));
        config(['club.backup.password' => 'wrong']);
        $this->artisan('backup:restore', ['--force' => true])->expectsOutputToContain('BACKUP_PASSWORD')->assertFailed();
        $this->assertSame($players, Player::count());
        config(['club.backup.password' => 'secret-1']);

        // The test touches nothing.
        Player::query()->delete();
        $this->artisan('backup:restore', ['--test' => true])->expectsOutputToContain('This backup works')->assertSuccessful();
        $this->assertSame(0, Player::count());

        File::delete(storage_path('app/private/'.self::PHOTO));
        User::query()->update(['first_name' => 'Broken']);
        $this->artisan('backup:restore', ['file' => basename($file), '--force' => true])->assertSuccessful();
        $this->assertSame($players, Player::count());
        $this->assertSame($hash, User::orderBy('id')->value('password'));
        $this->assertSame(0, User::where('first_name', 'Broken')->count());
        $this->assertSame('a photo', File::get(storage_path('app/private/'.self::PHOTO)));
        $this->assertSame([], File::glob(storage_path('exports/{backup,restore}-*'), GLOB_BRACE));
    }

    public function test_only_the_newest_backups_are_kept(): void
    {
        foreach ([1, 2, 3] as $day) {
            $this->travelTo("2027-01-0{$day} 03:15");
            $this->artisan('backup:make')->assertSuccessful();
        }
        $this->assertSame(['backup-2027-01-03-031500.zip', 'backup-2027-01-02-031500.zip'], app(Backups::class)->all()->map(basename(...))->all());
        $this->artisan('backup:restore', ['file' => 'nothing.zip'])->assertFailed();
    }

    public function test_the_check_lists_what_is_missing_and_passes_a_finished_server(): void
    {
        Http::fake(['*/api/health' => Http::response(['status' => 'ok']), '*' => Http::response('Not found', 404)]);

        $this->artisan('club:check')->expectsOutputToContain('Set APP_ENV=production')->expectsOutputToContain('No demo accounts')->assertFailed();

        User::where('email', 'like', '%@example.com')->delete();
        User::where('email', config('club.demo_admin.email'))->update(['password' => bcrypt('a-long-password')]);
        $this->app['env'] = 'production';
        config([
            'app.debug' => false, 'app.url' => 'https://app.club.test', 'mail.default' => 'smtp', 'mail.from.address' => 'hello@club.test',
            'services.stripe' => ['secret' => 'sk_live_1', 'webhook_secret' => 'whsec_1', 'demo' => false],
        ]);
        Artisan::call('club:hourly');
        Artisan::call('backup:make');
        $this->artisan('club:check')->expectsOutputToContain('Ready for real families.')->assertSuccessful();

        $this->travel(3)->hours();
        $this->artisan('club:check')->expectsOutputToContain('Add the cron job')->assertFailed();
    }
}
