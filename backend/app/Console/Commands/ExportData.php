<?php

namespace App\Console\Commands;

use App\Support\DataTransfer;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

#[Signature('data:export {--name= : Folder name inside storage/exports (default: current date and time)}')]
#[Description('Export every table of the configured database to JSON files in storage/exports')]
class ExportData extends Command
{
    public function handle(): int
    {
        $name = $this->option('name') ?: now()->format('Y-m-d_His');

        if (! preg_match('/^[A-Za-z0-9_-]+$/', $name)) {
            $this->error('The name may only contain letters, numbers, dashes and underscores.');

            return self::FAILURE;
        }

        $path = DataTransfer::exportsPath($name);

        if (File::exists($path)) {
            $this->error("An export already exists at {$path}. Choose another --name.");

            return self::FAILURE;
        }

        File::ensureDirectoryExists($path);

        $counts = [];

        foreach (DataTransfer::tables() as $table) {
            $counts[$table] = $this->exportTable($table, $path.DIRECTORY_SEPARATOR.$table.'.json');
        }

        // Written last, so a folder without a manifest is an export that did not finish.
        File::put($path.DIRECTORY_SEPARATOR.DataTransfer::MANIFEST, json_encode([
            'exported_at' => now()->toIso8601String(),
            'driver' => DB::connection()->getDriverName(),
            'tables' => $counts,
        ], JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR));

        $this->table(['Table', 'Rows'], collect($counts)->map(fn ($rows, $table) => [$table, $rows])->values());
        $this->info("Exported to {$path}");
        $this->line("Load it with: php artisan data:import {$name}");

        return self::SUCCESS;
    }

    private function exportTable(string $table, string $file): int
    {
        $handle = fopen($file, 'w');
        $rows = 0;

        fwrite($handle, '[');

        foreach (DB::table($table)->cursor() as $row) {
            $json = json_encode($row, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR);
            fwrite($handle, ($rows > 0 ? ',' : '')."\n".$json);
            $rows++;
        }

        fwrite($handle, "\n]\n");
        fclose($handle);

        return $rows;
    }
}
