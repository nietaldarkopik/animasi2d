<?php

namespace App\Console\Commands;

use App\Http\Controllers\LibraryController;
use App\Models\AssetCategory;
use App\Models\LibraryAsset;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Imports 2D background plates and 3D GLB environments from master-assets/environments/manifest.json
 * into the global system asset library (visible to all users). Idempotent by asset key.
 */
class ImportEnvironments extends Command
{
    protected $signature = 'library:import-environments {--dir= : Folder containing manifest.json} {--refresh : Replace existing files for matching keys}';

    protected $description = 'Import 2D backgrounds and 3D GLB environments into the system asset bank';

    public function handle(): int
    {
        $dir = rtrim((string) ($this->option('dir') ?: base_path('../master-assets/environments')), '/\\');
        $manifestPath = $dir.DIRECTORY_SEPARATOR.'manifest.json';
        if (! is_file($manifestPath)) {
            $this->error("manifest.json tidak ditemukan di: {$dir}");

            return self::FAILURE;
        }

        $manifest = json_decode((string) file_get_contents($manifestPath), true);
        if (! is_array($manifest)) {
            $this->error('Format manifest.json tidak valid.');

            return self::FAILURE;
        }

        foreach ($manifest['categories'] ?? [] as $c) {
            AssetCategory::updateOrCreate(['slug' => $c['slug']], [
                'name' => $c['name'],
                'kind' => $c['kind'] ?? 'background',
                'z_order' => (int) ($c['z_order'] ?? 0),
                'sort' => (int) ($c['sort'] ?? 0),
            ]);
        }

        $refresh = (bool) $this->option('refresh');
        [$added2d, $skipped2d, $added3d, $skipped3d, $failed] = [0, 0, 0, 0, 0];

        foreach ($manifest['assets2d'] ?? [] as $item) {
            $key = (string) ($item['key'] ?? '');
            $file = $dir.DIRECTORY_SEPARATOR.str_replace('/', DIRECTORY_SEPARATOR, (string) ($item['file'] ?? ''));
            $category = AssetCategory::where('slug', $item['category'] ?? '')->first();

            if ($key === '' || ! $category || ! is_file($file)) {
                $this->warn("Lewati 2D (data/file tidak lengkap): {$key}");
                $failed++;

                continue;
            }

            $existing = LibraryAsset::where('key', $key)->first();
            if ($existing && ! $refresh) {
                $skipped2d++;

                continue;
            }

            $info = @getimagesize($file);
            $mime = (string) ($item['mime'] ?? ($info['mime'] ?? 'image/jpeg'));
            $ext = match ($mime) {
                'image/png' => 'png',
                'image/webp' => 'webp',
                'image/svg+xml' => 'svg',
                default => 'jpg',
            };
            $w = (int) ($info[0] ?? ($item['width'] ?? 1280));
            $h = (int) ($info[1] ?? ($item['height'] ?? 720));
            $content = (string) file_get_contents($file);
            $meta = [
                'aspect' => $item['aspect'] ?? ($h > $w ? '9:16' : '16:9'),
                'source_project' => $item['source_project'] ?? 'external',
                'licence' => 'Proyek internal pengguna',
            ];

            if ($existing) {
                $path = 'library/system/'.Str::uuid().'.'.$ext;
                Storage::disk('local')->put($path, $content);
                Storage::disk($existing->disk)->delete($existing->path);
                $existing->update([
                    'category_id' => $category->id,
                    'name' => (string) $item['name'],
                    'tags' => array_values($item['tags'] ?? []),
                    'status' => 'approved',
                    'disk' => 'local',
                    'path' => $path,
                    'mime' => $mime,
                    'width' => $w,
                    'height' => $h,
                    'hash' => hash('sha256', $content),
                    'meta' => $meta,
                ]);
                $added2d++;
            } else {
                LibraryController::persistAsset(
                    null,
                    $category,
                    (string) $item['name'],
                    array_values($item['tags'] ?? []),
                    'system',
                    'approved',
                    $content,
                    $mime,
                    $ext,
                    $w,
                    $h,
                    false,
                    $key,
                    $meta
                );
                $added2d++;
            }
        }

        $envCategory = AssetCategory::where('slug', 'bg_home')->firstOrFail();

        foreach ($manifest['models3d'] ?? [] as $item) {
            $key = (string) ($item['key'] ?? '');
            $file = $dir.DIRECTORY_SEPARATOR.str_replace('/', DIRECTORY_SEPARATOR, (string) ($item['file'] ?? ''));
            if ($key === '' || ! is_file($file)) {
                $this->warn("Lewati 3D GLB (file tidak ada): {$key}");
                $failed++;

                continue;
            }

            $content = (string) file_get_contents($file);
            if (substr($content, 0, 4) !== 'glTF') {
                $this->warn("Lewati 3D GLB (header bukan glTF): {$key}");
                $failed++;

                continue;
            }

            $existing = LibraryAsset::where('key', $key)->first();
            if ($existing && ! $refresh) {
                $skipped3d++;

                continue;
            }

            $meta = [
                'asset_type' => 'environment',
                'format' => 'glb',
                'source_project' => $item['source_project'] ?? 'external',
                'original_name' => basename($file),
            ];
            $tags = ['environment', 'glb', '3d', Str::lower((string) ($item['source_project'] ?? 'external'))];

            if ($existing) {
                $path = 'library/system/'.Str::uuid().'.glb';
                Storage::disk('local')->put($path, $content);
                Storage::disk($existing->disk)->delete($existing->path);
                $existing->update([
                    'category_id' => $envCategory->id,
                    'name' => (string) $item['name'],
                    'tags' => $tags,
                    'status' => 'approved',
                    'disk' => 'local',
                    'path' => $path,
                    'mime' => 'model/gltf-binary',
                    'width' => 0,
                    'height' => 0,
                    'hash' => hash('sha256', $content),
                    'meta' => $meta,
                ]);
                $added3d++;
            } else {
                $path = 'library/system/'.Str::uuid().'.glb';
                Storage::disk('local')->put($path, $content);
                LibraryAsset::create([
                    'user_id' => null,
                    'category_id' => $envCategory->id,
                    'key' => $key,
                    'name' => (string) $item['name'],
                    'tags' => $tags,
                    'source' => 'system',
                    'status' => 'approved',
                    'disk' => 'local',
                    'path' => $path,
                    'mime' => 'model/gltf-binary',
                    'width' => 0,
                    'height' => 0,
                    'tintable' => false,
                    'hash' => hash('sha256', $content),
                    'meta' => $meta,
                ]);
                $added3d++;
            }
        }

        $this->info("Latar 2D -> ditambahkan/diperbarui: {$added2d}, sudah ada: {$skipped2d}");
        $this->info("Environment 3D GLB -> ditambahkan/diperbarui: {$added3d}, sudah ada: {$skipped3d}");
        if ($failed > 0) {
            $this->warn("Gagal/dilewati: {$failed}");
        }

        return $failed > 0 ? self::FAILURE : self::SUCCESS;
    }
}
