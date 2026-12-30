<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\DataTransfer;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/**
 * Uses DatabaseMigrations, not RefreshDatabase: SQLite cannot switch foreign keys
 * off inside the transaction that RefreshDatabase wraps around each test.
 */
class DataTransferTest extends TestCase
{
    use DatabaseMigrations;

    private const EXPORT = 'phpunit-export';

    protected function setUp(): void
    {
        parent::setUp();

        File::deleteDirectory(DataTransfer::exportsPath(self::EXPORT));

        // Sorts before "users", so its rows load before the parents they point to.
        Schema::create('a_children', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained();
            $table->string('name')->nullable();
            $table->boolean('active');
            $table->decimal('fee', 8, 2);
        });
    }

    protected function tearDown(): void
    {
        File::deleteDirectory(DataTransfer::exportsPath(self::EXPORT));
        Schema::dropIfExists('a_children');

        parent::tearDown();
    }

    public function test_export_then_import_restores_identical_data(): void
    {
        $this->seedRelatedRows();
        $before = $this->snapshot();

        $this->artisan('data:export', ['--name' => self::EXPORT])->assertSuccessful();
        $this->emptyDatabase();
        $this->artisan('data:import', ['name' => self::EXPORT])->assertSuccessful();

        $this->assertEquals($before, $this->snapshot());
        $this->assertSame(1, (int) DB::scalar('PRAGMA foreign_keys'), 'Foreign key checks must be back on.');
    }

    public function test_import_refuses_to_touch_a_filled_database_without_force(): void
    {
        $this->seedRelatedRows();
        $this->artisan('data:export', ['--name' => self::EXPORT])->assertSuccessful();
        $exported = $this->snapshot();

        User::factory()->create();
        $changed = $this->snapshot();

        $this->artisan('data:import', ['name' => self::EXPORT])->assertFailed();
        $this->assertEquals($changed, $this->snapshot());

        $this->artisan('data:import', ['name' => self::EXPORT, '--force' => true])->assertSuccessful();
        $this->assertEquals($exported, $this->snapshot());
    }

    public function test_import_with_a_broken_relation_changes_nothing(): void
    {
        $this->seedRelatedRows();
        $this->artisan('data:export', ['--name' => self::EXPORT])->assertSuccessful();

        $file = DataTransfer::exportsPath(self::EXPORT.'/a_children.json');
        $rows = json_decode(File::get($file), true);
        $rows[0]['user_id'] = 999;
        File::put($file, json_encode($rows));

        $before = $this->snapshot();

        $this->artisan('data:import', ['name' => self::EXPORT, '--force' => true])
            ->expectsOutputToContain('missing from users')
            ->assertFailed();

        $this->assertEquals($before, $this->snapshot());
    }

    private function seedRelatedRows(): void
    {
        $user = User::factory()->create(['id' => 42, 'first_name' => 'Zoë 🎾', 'last_name' => "O'Neil"]);
        $user->createToken('phone');

        DB::table('a_children')->insert([
            ['id' => 7, 'user_id' => 42, 'name' => "Line\nbreak \"quoted\"", 'active' => true, 'fee' => 12.5],
            ['id' => 9, 'user_id' => null, 'name' => null, 'active' => false, 'fee' => 0],
        ]);
    }

    private function emptyDatabase(): void
    {
        Schema::withoutForeignKeyConstraints(function () {
            foreach (DataTransfer::tables() as $table) {
                DB::table($table)->delete();
            }
        });
    }

    private function snapshot(): array
    {
        return collect(DataTransfer::tables())
            ->mapWithKeys(fn (string $table) => [$table => DB::table($table)->get()->map(fn ($row) => (array) $row)->all()])
            ->all();
    }
}
