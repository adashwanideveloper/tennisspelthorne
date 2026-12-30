<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\MysqlDump;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class MysqlDumpTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_writes_tables_and_rows_without_a_mysql_server(): void
    {
        User::factory()->create(['last_name' => "O'Neil \\ Zoë"]);

        $sql = implode(";\n", [...MysqlDump::statements(DB::connection('sqlite'))]);

        foreach (DB::connection('sqlite')->getSchemaBuilder()->getTableListing(schemaQualified: false) as $table) {
            $this->assertStringContainsString("create table `{$table}`", $sql);
        }

        $this->assertStringContainsString("'O\\'Neil \\\\ Zoë'", $sql);
        $this->assertStringContainsString('INSERT INTO `migrations`', $sql);
    }

    public function test_it_never_replaces_a_database_on_another_computer(): void
    {
        config(['database.connections.mysql.host' => 'db.example.com']);

        $this->artisan('data:mysql', ['--import' => true, '--force' => true])
            ->expectsOutputToContain('Only a database on this computer')
            ->assertFailed();
    }
}
