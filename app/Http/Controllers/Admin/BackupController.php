<?php

namespace App\Http\Controllers\Admin;

use App\Console\Commands\BackupPlatformCommand;
use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class BackupController extends Controller
{
    private const FILENAME_PATTERN = '/^ndc-backup-\d{8}-\d{6}\.zip$/';

    public function index(): Response
    {
        $dir = storage_path(BackupPlatformCommand::BACKUP_DIR);
        $backups = [];

        if (is_dir($dir)) {
            $backups = collect(File::files($dir))
                ->filter(fn ($f) => preg_match(self::FILENAME_PATTERN, $f->getFilename()) === 1)
                ->sortByDesc(fn ($f) => $f->getFilename())
                ->map(fn ($f) => [
                    'filename' => $f->getFilename(),
                    'size_bytes' => $f->getSize(),
                    'created_at' => date('c', $f->getMTime()),
                ])
                ->values()
                ->all();
        }

        return Inertia::render('Admin/Backups', [
            'backups' => $backups,
            'zipAvailable' => class_exists(\ZipArchive::class),
        ])->withViewData([
            'seo' => ['title' => 'Database & Media Backups | NDC Admin'],
        ]);
    }

    public function run(Request $request): RedirectResponse
    {
        $exit = Artisan::call('ops:backup');
        AuditLog::record('backup.created', null, ['ok' => $exit === 0], $request->ip());

        if ($exit !== 0) {
            return back()->with('error', trim(Artisan::output()) ?: 'Backup failed. Check PHP ZipArchive extension and storage permissions.');
        }

        return back()->with('success', trim(Artisan::output()) ?: 'Backup archive created.');
    }

    public function download(Request $request, string $filename): BinaryFileResponse
    {
        $safe = basename($filename);
        abort_unless(preg_match(self::FILENAME_PATTERN, $safe) === 1, 404);

        $fullPath = storage_path(BackupPlatformCommand::BACKUP_DIR.'/'.$safe);
        abort_unless(is_file($fullPath), 404);

        AuditLog::record('backup.downloaded', null, ['filename' => $safe], $request->ip());

        return response()->download($fullPath, $safe, [
            'Cache-Control' => 'no-store, private',
            'X-Robots-Tag' => 'noindex, nofollow',
        ]);
    }

    public function destroy(Request $request, string $filename): RedirectResponse
    {
        $safe = basename($filename);
        abort_unless(preg_match(self::FILENAME_PATTERN, $safe) === 1, 404);

        $fullPath = storage_path(BackupPlatformCommand::BACKUP_DIR.'/'.$safe);
        abort_unless(is_file($fullPath), 404);

        @unlink($fullPath);
        AuditLog::record('backup.deleted', null, ['filename' => $safe], $request->ip());

        return back()->with('success', "Backup {$safe} deleted.");
    }
}
