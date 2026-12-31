<?php

namespace App\Services;

use App\Support\DataTransfer;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use RuntimeException;
use ZipArchive;

/**
 * One .zip with every table and every uploaded file, locked with BACKUP_PASSWORD.
 * It works for SQLite and MySQL, and a backup of one can be restored into the other.
 */
class Backups
{
    /** Files that are only needed for an hour or that a backup would carry into the next one. */
    private const LEFT_OUT = ['imports'];

    public function make(): string
    {
        $name = 'backup-'.now()->format('Y-m-d-His');
        $file = $this->folder()."/{$name}.zip";
        $export = DataTransfer::exportsPath($name);

        try {
            // One moment for all tables, even while people are booking.
            $done = DB::transaction(fn () => Artisan::call('data:export', ['--name' => $name]));
            throw_if($done !== 0, new RuntimeException(trim(Artisan::output())));

            $zip = new ZipArchive;
            throw_if($zip->open("{$file}.part", ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true, new RuntimeException("Cannot write to {$file}."));
            foreach (File::files($export) as $table) {
                $this->add($zip, $table->getPathname(), 'data/'.$table->getFilename());
            }
            foreach ($this->uploads() as $path => $upload) {
                $this->add($zip, $upload, "files/{$path}");
            }
            throw_unless($zip->close(), new RuntimeException('The backup could not be saved. Is the disk full?'));
            // Only a finished backup gets its real name.
            File::move("{$file}.part", $file);
        } finally {
            File::deleteDirectory($export);
            File::delete("{$file}.part");
        }
        File::chmod($file, 0600);
        $this->all()->slice(max(1, config('club.backup.keep')))->each(fn (string $old) => File::delete($old));

        return $file;
    }

    /** @return Collection<int, string> the newest first */
    public function all(): Collection
    {
        return collect(File::glob($this->folder().'/backup-*.zip'))->sortDesc()->values();
    }

    /** Puts the data and files back. What is there now is replaced. */
    public function restore(string $file): void
    {
        $this->unpacked($file, function (string $folder, string $name) {
            $this->import($name);

            foreach (File::isDirectory("{$folder}/files") ? File::allFiles("{$folder}/files") : [] as $upload) {
                $target = storage_path('app/private/'.$upload->getRelativePathname());
                File::ensureDirectoryExists(dirname($target));
                File::copy($upload->getPathname(), $target);
            }
        });
    }

    /**
     * Restores into an empty database next to the real one, which is thrown away afterwards.
     *
     * @return array{tables: int, rows: int, files: int}
     */
    public function test(string $file): array
    {
        return $this->unpacked($file, function (string $folder, string $name) {
            $manifest = File::json("{$folder}/data/".DataTransfer::MANIFEST);
            $database = tempnam(sys_get_temp_dir(), 'restore');
            $live = DB::getDefaultConnection();
            config(['database.connections.restore_test' => [...config('database.connections.sqlite'), 'url' => null, 'database' => $database]]);

            try {
                DB::setDefaultConnection('restore_test');
                Artisan::call('migrate', ['--force' => true, '--database' => 'restore_test']);
                $this->import($name);
            } finally {
                DB::setDefaultConnection($live);
                DB::purge('restore_test');
                File::delete($database);
            }

            return ['tables' => count($manifest['tables']), 'rows' => array_sum($manifest['tables']), 'files' => File::isDirectory("{$folder}/files") ? count(File::allFiles("{$folder}/files")) : 0];
        });
    }

    private function import(string $name): void
    {
        if (Artisan::call('data:import', ['name' => $name, '--force' => true]) !== 0) {
            throw new RuntimeException(trim(Artisan::output()));
        }
    }

    /** Opens the backup in a folder that is gone again afterwards. */
    private function unpacked(string $file, callable $work): mixed
    {
        $name = 'restore-'.bin2hex(random_bytes(6));
        $folder = DataTransfer::exportsPath("{$name}-files");
        $data = DataTransfer::exportsPath($name);
        $zip = new ZipArchive;
        throw_if($zip->open($file) !== true, new RuntimeException("{$file} is not a backup."));

        try {
            $zip->setPassword((string) config('club.backup.password'));
            throw_unless(@$zip->extractTo($folder) && File::exists("{$folder}/data/".DataTransfer::MANIFEST), new RuntimeException('The backup did not open. BACKUP_PASSWORD has to be the one it was made with.'));
            // data:import reads from the exports folder.
            File::copyDirectory("{$folder}/data", $data);

            return $work($folder, $name);
        } finally {
            $zip->close();
            File::deleteDirectory($folder);
            File::deleteDirectory($data);
        }
    }

    private function add(ZipArchive $zip, string $path, string $name): void
    {
        $zip->addFile($path, $name);

        if ($password = config('club.backup.password')) {
            $zip->setEncryptionName($name, ZipArchive::EM_AES_256, $password);
        }
    }

    /** @return array<string, string> name in the backup => file */
    private function uploads(): array
    {
        return collect(File::allFiles(storage_path('app/private')))
            ->reject(fn ($file) => in_array(explode('/', str_replace('\\', '/', $file->getRelativePathname()))[0], self::LEFT_OUT, true))
            ->mapWithKeys(fn ($file) => [str_replace('\\', '/', $file->getRelativePathname()) => $file->getPathname()])->all();
    }

    private function folder(): string
    {
        $folder = rtrim(config('club.backup.path'), '/\\');
        File::ensureDirectoryExists($folder, 0700);

        return $folder;
    }
}
