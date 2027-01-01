<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use ZipArchive;

class BackupPlatformCommand extends Command
{
    protected $signature = 'ops:backup {--keep=14 : Number of recent backups to retain}';

    protected $description = 'Create a portable database + uploaded media ZIP backup in storage/app/private/backups';

    public const BACKUP_DIR = 'app/private/backups';

    public function handle(): int
    {
        if (! class_exists(ZipArchive::class)) {
            $this->error('PHP ZipArchive extension is required for backups.');

            return self::FAILURE;
        }

        $dir = storage_path(self::BACKUP_DIR);
        File::ensureDirectoryExists($dir, 0750);

        $timestamp = now()->utc()->format('Ymd-His');
        $zipPath = "{$dir}/ndc-backup-{$timestamp}.zip";

        $zip = new ZipArchive;
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            $this->error('Failed to create backup archive.');

            return self::FAILURE;
        }

        // 1. Export Database (pure PHP PDO dump for MySQL/MariaDB; safe copy for SQLite)
        $driver = DB::connection()->getDriverName();
        if ($driver === 'sqlite') {
            $dbPath = (string) config('database.connections.sqlite.database');
            if ($dbPath !== ':memory:' && file_exists($dbPath)) {
                $zip->addFile($dbPath, 'database/database.sqlite');
            } else {
                $zip->addFromString('database/database-note.txt', 'SQLite in-memory database skipped.');
            }
        } elseif (in_array($driver, ['mysql', 'mariadb'], true)) {
            $tmpSql = "{$dir}/.tmp-{$timestamp}.sql";
            $this->dumpMysqlToFile($tmpSql);
            $zip->addFile($tmpSql, 'database/ndc_backup.sql');
        } else {
            $zip->addFromString('database/database-note.txt', "Unsupported dump driver: {$driver}");
        }

        // 2. Include uploaded media under storage/app/public/uploads
        $uploadsRoot = storage_path('app/public/uploads');
        $mediaCount = 0;
        if (is_dir($uploadsRoot)) {
            foreach (File::allFiles($uploadsRoot) as $file) {
                $rel = str_replace('\\', '/', $file->getRelativePathname());
                $zip->addFile($file->getRealPath(), "uploads/{$rel}");
                $mediaCount++;
            }
        }

        // 3. Manifest metadata (zero secrets)
        $zip->addFromString('manifest.json', (string) json_encode([
            'created_at_utc' => now()->utc()->toIso8601String(),
            'app_name' => config('app.name'),
            'db_driver' => $driver,
            'media_files' => $mediaCount,
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));

        $zip->close();

        if (isset($tmpSql) && file_exists($tmpSql)) {
            @unlink($tmpSql);
        }

        // 4. Retain latest N backups only
        $keep = max(1, min(90, (int) $this->option('keep')));
        $archives = collect(File::files($dir))
            ->filter(fn ($f) => preg_match('/^ndc-backup-\d{8}-\d{6}\.zip$/', $f->getFilename()) === 1)
            ->sortByDesc(fn ($f) => $f->getFilename())
            ->values();

        foreach ($archives->slice($keep) as $old) {
            @unlink($old->getRealPath());
        }

        $sizeKb = round(((int) @filesize($zipPath)) / 1024, 1);
        $this->info("Backup created: ndc-backup-{$timestamp}.zip ({$sizeKb} KB, {$mediaCount} media file(s)).");

        return self::SUCCESS;
    }

    private function dumpMysqlToFile(string $sqlPath): void
    {
        $handle = fopen($sqlPath, 'wb');
        if ($handle === false) {
            return;
        }

        $pdo = DB::connection()->getPdo();
        $dbName = DB::connection()->getDatabaseName();

        fwrite($handle, "-- NDC Portable MySQL Backup\n-- Generated: ".now()->utc()->toIso8601String()."\n");
        fwrite($handle, "SET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS=0;\n\n");

        $tables = DB::select('SELECT table_name FROM information_schema.tables WHERE table_schema = ? AND table_type = \'BASE TABLE\' ORDER BY table_name', [$dbName]);

        foreach ($tables as $t) {
            $table = (string) ($t->table_name ?? $t->TABLE_NAME);
            $safeTable = '`'.str_replace('`', '``', $table).'`';

            $createRow = DB::selectOne("SHOW CREATE TABLE {$safeTable}");
            $createSql = (string) ($createRow->{'Create Table'} ?? '');

            fwrite($handle, "DROP TABLE IF EXISTS {$safeTable};\n{$createSql};\n\n");

            if (in_array($table, ['sessions', 'cache', 'cache_locks'], true)) {
                continue;
            }

            $stmt = $pdo->query("SELECT * FROM {$safeTable}");
            if (! $stmt) {
                continue;
            }

            while ($row = $stmt->fetch(\PDO::FETCH_ASSOC)) {
                $cols = array_map(fn (string $c) => '`'.str_replace('`', '``', $c).'`', array_keys($row));
                $vals = array_map(static function ($v) use ($pdo): string {
                    if ($v === null) {
                        return 'NULL';
                    }
                    if (is_int($v) || is_float($v)) {
                        return (string) $v;
                    }

                    return (string) $pdo->quote((string) $v);
                }, array_values($row));

                fwrite($handle, "INSERT INTO {$safeTable} (".implode(',', $cols).') VALUES ('.implode(',', $vals).");\n");
            }
            fwrite($handle, "\n");
        }

        fwrite($handle, "SET FOREIGN_KEY_CHECKS=1;\n");
        fclose($handle);
    }
}
