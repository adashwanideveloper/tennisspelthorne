<?php

namespace App\Console\Commands;

use App\Services\Backups;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use RuntimeException;

#[Signature('backup:restore {file? : Path or name of the backup (default: the newest)} {--test : Only try it in an empty database, nothing is changed} {--force : Do not ask}')]
#[Description('Bring back all data and files from a backup, or test that a backup works')]
class RestoreBackup extends Command
{
    public function handle(Backups $backups): int
    {
        $name = $this->argument('file');
        $file = $name === null ? $backups->all()->first() : (is_file($name) ? $name : $backups->all()->first(fn (string $path) => basename($path) === $name));

        if (! $file) {
            $this->error($name ? "There is no backup {$name}." : 'There is no backup yet. Make one with: php artisan backup:make');

            return self::FAILURE;
        }

        try {
            if ($this->option('test')) {
                ['tables' => $tables, 'rows' => $rows, 'files' => $files] = $backups->test($file);
                $this->info('This backup works: '.basename($file)." has {$tables} tables with {$rows} rows, and {$files} files. Nothing was changed.");

                return self::SUCCESS;
            }

            if (! $this->option('force') && ! $this->confirm('Replace everything in "'.config('database.default').'" with '.basename($file).'? What was saved since then is lost.')) {
                return self::FAILURE;
            }

            $backups->restore($file);
        } catch (RuntimeException $e) {
            $this->error($e->getMessage());

            return self::FAILURE;
        }

        $this->info('Restored '.basename($file).'.');

        return self::SUCCESS;
    }
}
