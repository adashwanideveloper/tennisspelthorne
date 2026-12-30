<?php

namespace App\Console\Commands;

use App\Support\DataTransfer;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use RuntimeException;

#[Signature('data:import {name? : Folder inside storage/exports (default: the newest export)} {--force : Delete the rows already in the target tables first}')]
#[Description('Load a data:export folder into the configured database, keeping IDs and relations')]
class ImportData extends Command
{
    private const ROWS_PER_INSERT = 200;

    public function handle(): int
    {
        try {
            $path = $this->resolvePath();
            $counts = $this->readJson($path, DataTransfer::MANIFEST)['tables'];

            $this->checkTargetSchema($path, $counts);
            $this->checkTargetIsEmpty();

            // Foreign keys are switched off outside the transaction: SQLite ignores the change inside one.
            Schema::withoutForeignKeyConstraints(fn () => DB::transaction(function () use ($path, $counts) {
                foreach (DataTransfer::tables() as $table) {
                    DB::table($table)->delete();
                }

                foreach (array_keys($counts) as $table) {
                    foreach (array_chunk($this->readJson($path, "{$table}.json"), self::ROWS_PER_INSERT) as $rows) {
                        DB::table($table)->insert($rows);
                    }
                }

                $this->verify($counts);
            }));
        } catch (RuntimeException $e) {
            // Includes database errors. The transaction has rolled back, so the target is as it was.
            $this->error($e->getMessage());
            $this->error('Nothing was imported.');

            return self::FAILURE;
        }

        $this->table(['Table', 'Rows'], collect($counts)->map(fn ($rows, $table) => [$table, $rows])->values());
        $this->info('Imported into the "'.DB::getDefaultConnection().'" database: '.DB::connection()->getDatabaseName());

        return self::SUCCESS;
    }

    private function resolvePath(): string
    {
        $name = $this->argument('name');

        if ($name === null) {
            $newest = collect(File::glob(DataTransfer::exportsPath('*/'.DataTransfer::MANIFEST)))
                ->sortBy(fn (string $manifest) => File::lastModified($manifest))
                ->last();

            return $newest ? dirname($newest) : throw new RuntimeException('No export found in storage/exports. Run php artisan data:export first.');
        }

        $path = DataTransfer::exportsPath($name);

        if (! File::exists($path.DIRECTORY_SEPARATOR.DataTransfer::MANIFEST)) {
            throw new RuntimeException("No complete export found at {$path}.");
        }

        return $path;
    }

    private function readJson(string $path, string $file): array
    {
        $contents = @file_get_contents($path.DIRECTORY_SEPARATOR.$file);

        if ($contents === false) {
            throw new RuntimeException("The export file {$file} is missing.");
        }

        return json_decode($contents, true) ?? throw new RuntimeException("The export file {$file} is not valid JSON.");
    }

    /**
     * @param  array<string, int>  $counts
     */
    private function checkTargetSchema(string $path, array $counts): void
    {
        if ($missing = array_diff(array_keys($counts), DataTransfer::tables())) {
            throw new RuntimeException('The target database has no table for: '.implode(', ', $missing).'. Run php artisan migrate first.');
        }

        foreach (array_keys($counts) as $table) {
            $columns = array_keys($this->readJson($path, "{$table}.json")[0] ?? []);

            if ($unknown = array_diff($columns, Schema::getColumnListing($table))) {
                throw new RuntimeException("The target table {$table} has no column for: ".implode(', ', $unknown).'. Run php artisan migrate first.');
            }
        }
    }

    private function checkTargetIsEmpty(): void
    {
        if ($this->option('force')) {
            return;
        }

        $filled = array_filter(DataTransfer::tables(), fn (string $table) => DB::table($table)->exists());

        if ($filled) {
            throw new RuntimeException('The target database already has data in: '.implode(', ', $filled).'. Use --force to delete it and import.');
        }
    }

    /**
     * Foreign keys were off while loading, so check the row counts and every relation before committing.
     *
     * @param  array<string, int>  $counts
     */
    private function verify(array $counts): void
    {
        foreach ($counts as $table => $expected) {
            if (($actual = DB::table($table)->count()) !== $expected) {
                throw new RuntimeException("Table {$table} has {$actual} rows after the import, expected {$expected}.");
            }

            foreach (Schema::getForeignKeys($table) as $key) {
                $orphans = DB::table("{$table} as child")
                    ->leftJoin("{$key['foreign_table']} as parent", function ($join) use ($key) {
                        foreach ($key['columns'] as $i => $column) {
                            $join->on("child.{$column}", '=', "parent.{$key['foreign_columns'][$i]}");
                        }
                    })
                    ->whereNull("parent.{$key['foreign_columns'][0]}");

                foreach ($key['columns'] as $column) {
                    $orphans->whereNotNull("child.{$column}");
                }

                if ($orphans->exists()) {
                    throw new RuntimeException("Table {$table} has rows whose ".implode(', ', $key['columns'])." is missing from {$key['foreign_table']}.");
                }
            }
        }
    }
}
