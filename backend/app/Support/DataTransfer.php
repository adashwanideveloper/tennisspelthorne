<?php

namespace App\Support;

use Illuminate\Database\Connection;
use Illuminate\Support\Facades\DB;

/**
 * Shared rules for the data:export and data:import commands.
 */
class DataTransfer
{
    public const MANIFEST = 'manifest.json';

    /**
     * Not copied: `migrations` is owned by the target database, and the others
     * only hold short-lived runtime state.
     */
    public const SKIPPED_TABLES = ['migrations', 'cache', 'cache_locks', 'sessions'];

    public static function exportsPath(string $path = ''): string
    {
        return storage_path('exports'.($path === '' ? '' : DIRECTORY_SEPARATOR.$path));
    }

    /**
     * @return list<string>
     */
    public static function tables(?Connection $connection = null): array
    {
        // Limited to the current database: on MySQL an unscoped listing returns every database on the server.
        $schema = ($connection ?? DB::connection())->getSchemaBuilder();
        $tables = $schema->getTableListing($schema->getCurrentSchemaListing(), schemaQualified: false);

        return array_values(array_diff($tables, self::SKIPPED_TABLES));
    }
}
