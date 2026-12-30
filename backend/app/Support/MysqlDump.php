<?php

namespace App\Support;

use Illuminate\Database\Connection;
use Illuminate\Database\MySqlConnection;
use Illuminate\Support\Facades\DB;

/** Turns the SQLite database into SQL that MySQL and MariaDB (XAMPP) understand. No MySQL server is needed for this. */
class MysqlDump
{
    private const ROWS_PER_INSERT = 200;

    /** @return iterable<string> One SQL statement at a time, without the closing semicolon. */
    public static function statements(Connection $source): iterable
    {
        yield 'SET NAMES utf8mb4';
        yield 'SET FOREIGN_KEY_CHECKS = 0';

        $tables = array_diff($source->getSchemaBuilder()->getTableListing(schemaQualified: false), ['migrations']);

        foreach ([...$tables, 'migrations'] as $table) {
            yield 'DROP TABLE IF EXISTS `'.$table.'`';
        }

        yield from self::structure();

        foreach ([...array_diff($tables, DataTransfer::SKIPPED_TABLES), 'migrations'] as $table) {
            foreach ($source->table($table)->get()->chunk(self::ROWS_PER_INSERT) as $rows) {
                $columns = implode('`, `', array_keys((array) $rows->first()));
                $values = $rows->map(fn (object $row) => '('.implode(', ', array_map(self::quote(...), (array) $row)).')');

                yield "INSERT INTO `{$table}` (`{$columns}`) VALUES\n".$values->implode(",\n");
            }
        }

        yield 'SET FOREIGN_KEY_CHECKS = 1';
    }

    /** The project's own migrations, written out as MySQL instead of being run. */
    private static function structure(): array
    {
        // Laravel asks the server for its version while it writes MySQL. This connection answers without a server.
        DB::extend('mysql_file', fn (array $config) => new class(fn () => null, $config['database'], '', $config) extends MySqlConnection
        {
            public function isMaria(): bool
            {
                return false;
            }

            public function getServerVersion(): string
            {
                return '5.7.0';
            }
        });
        config(['database.connections.mysql_file' => config('database.connections.mysql')]);

        $queries = DB::usingConnection('mysql_file', fn () => DB::connection()->pretend(function () {
            app('migration.repository')->createRepository();

            foreach (app('migrator')->getMigrationFiles(database_path('migrations')) as $file) {
                (require $file)->up();
            }
        }));

        // Rows a migration writes are already in the SQLite data.
        return array_values(preg_grep('/^(create|alter|drop|rename)\b/i', array_column($queries, 'query')));
    }

    private static function quote(mixed $value): string
    {
        return match (true) {
            $value === null => 'NULL',
            is_int($value), is_float($value) => (string) $value,
            default => "'".strtr((string) $value, ['\\' => '\\\\', "'" => "\\'", "\n" => '\\n', "\r" => '\\r', "\0" => '\\0', "\x1a" => '\\Z'])."'",
        };
    }
}
