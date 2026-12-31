<?php

namespace App\Console\Commands;

use App\Services\Backups;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('backup:make')]
#[Description('Save all data and uploaded files in one .zip. The server does this by itself, see BACKUP_EVERY')]
class MakeBackup extends Command
{
    public function handle(Backups $backups): int
    {
        $file = $backups->make();
        $this->info("Saved {$file} (".max(0.1, round(filesize($file) / 1024 ** 2, 1)).' MB'.')');

        if (! config('club.backup.password')) {
            $this->warn('It is not locked. Set BACKUP_PASSWORD in .env before there is real data.');
        }

        return self::SUCCESS;
    }
}
