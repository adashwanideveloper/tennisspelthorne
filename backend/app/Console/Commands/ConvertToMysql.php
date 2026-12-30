<?php

namespace App\Console\Commands;

use App\Support\MysqlDump;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use PDO;

#[Signature('data:mysql {--import : Also load it into the MySQL of this computer (XAMPP)} {--force : Do not ask before replacing the MySQL data}')]
#[Description('Convert the SQLite database to a .sql file for MySQL')]
class ConvertToMysql extends Command
{
    public const FILE = 'tennisspelthorne.sql';

    public function handle(): int
    {
        // This replaces everything, so it must never reach a live server by accident.
        $host = config('database.connections.mysql.host');

        if ($this->option('import') && ! in_array($host, ['127.0.0.1', 'localhost', '::1'], true)) {
            $this->error("Only a database on this computer can be replaced, but DB_HOST is \"{$host}\".");

            return self::FAILURE;
        }

        // An older SQLite file gets the newest tables first.
        $this->callSilently('migrate', ['--database' => 'sqlite', '--force' => true]);

        $statements = [...MysqlDump::statements(DB::connection('sqlite'))];
        $file = database_path(self::FILE);

        file_put_contents($file, "-- Made from the SQLite database by: php artisan data:mysql\n-- Importing this file replaces the tables that are already there.\n\n".implode(";\n\n", $statements).";\n");
        $this->info("Saved {$file}");

        return $this->option('import') ? $this->import($statements) : self::SUCCESS;
    }

    /** @param list<string> $statements */
    private function import(array $statements): int
    {
        ['host' => $host, 'port' => $port, 'database' => $name, 'username' => $username, 'password' => $password] = config('database.connections.mysql');

        if (! $this->option('force') && ! $this->confirm("Replace all data in the MySQL database \"{$name}\" with the data from SQLite?")) {
            return self::FAILURE;
        }

        try {
            $pdo = new PDO("mysql:host={$host};port={$port};charset=utf8mb4", $username, $password);
        } catch (\PDOException $e) {
            $this->error('MySQL did not answer. Start MySQL in the XAMPP Control Panel and check the DB_ values in .env.');
            $this->line($e->getMessage());

            return self::FAILURE;
        }

        $quoted = '`'.str_replace('`', '``', $name).'`';
        $pdo->exec("CREATE DATABASE IF NOT EXISTS {$quoted} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        $pdo->exec("USE {$quoted}");

        foreach ($statements as $statement) {
            $pdo->exec($statement);
        }

        $this->info("Loaded into the MySQL database \"{$name}\".");

        if (config('database.default') !== 'mysql') {
            $this->line('To use it, set DB_CONNECTION=mysql in .env and restart php artisan serve.');
        }

        return self::SUCCESS;
    }
}
