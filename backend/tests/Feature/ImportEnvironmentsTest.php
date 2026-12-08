<?php

namespace Tests\Feature;

use App\Models\AssetCategory;
use App\Models\LibraryAsset;
use App\Models\Project;
use App\Models\User;
use App\Services\DailyCartoonService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ImportEnvironmentsTest extends TestCase
{
    use RefreshDatabase;

    public function test_imports_2d_and_3d_environments_and_keeps_2d_listing_clean(): void
    {
        Storage::fake('local');
        $tmpDir = sys_get_temp_dir().'/env_import_test_'.uniqid();
        File::ensureDirectoryExists($tmpDir.'/backgrounds-2d');
        File::ensureDirectoryExists($tmpDir.'/models-3d');

        // Minimal valid 2x1 JPEG and valid minimal glTF binary header
        $img = imagecreatetruecolor(32, 18);
        imagejpeg($img, $tmpDir.'/backgrounds-2d/test_16x9.jpg', 85);
        imagedestroy($img);
        $imgP = imagecreatetruecolor(18, 32);
        imagejpeg($imgP, $tmpDir.'/backgrounds-2d/test_9x16.jpg', 85);
        imagedestroy($imgP);
        file_put_contents($tmpDir.'/models-3d/test_env.glb', "glTF\x02\x00\x00\x00\x14\x00\x00\x00");

        file_put_contents($tmpDir.'/manifest.json', json_encode([
            'categories' => [
                ['slug' => 'bg_home', 'name' => 'Lokasi: Rumah', 'kind' => 'background', 'z_order' => 0, 'sort' => 2],
                ['slug' => 'bg_warung', 'name' => 'Lokasi: Warung & Kuliner', 'kind' => 'background', 'z_order' => 0, 'sort' => 5],
            ],
            'assets2d' => [
                [
                    'key' => 'test_bg_16x9',
                    'name' => 'Warung Seblak Sore',
                    'category' => 'bg_warung',
                    'tags' => ['warung', 'seblak', '16:9'],
                    'file' => 'backgrounds-2d/test_16x9.jpg',
                    'mime' => 'image/jpeg',
                    'width' => 32,
                    'height' => 18,
                    'aspect' => '16:9',
                    'source_project' => 'SeblakBuEha',
                ],
                [
                    'key' => 'test_bg_9x16',
                    'name' => 'Warung Seblak Sore (9:16)',
                    'category' => 'bg_warung',
                    'tags' => ['warung', 'seblak', '9:16'],
                    'file' => 'backgrounds-2d/test_9x16.jpg',
                    'mime' => 'image/jpeg',
                    'width' => 18,
                    'height' => 32,
                    'aspect' => '9:16',
                    'source_project' => 'SeblakBuEha',
                ],
            ],
            'models3d' => [
                [
                    'key' => 'test_glb_warung',
                    'name' => 'Warung Seblak 3D',
                    'file' => 'models-3d/test_env.glb',
                    'source_project' => 'SeblakBuEha',
                ],
            ],
        ]));

        try {
            $this->artisan('library:import-environments', ['--dir' => $tmpDir])->assertSuccessful();
            // Idempotent re-run
            $this->artisan('library:import-environments', ['--dir' => $tmpDir])->assertSuccessful();

            $this->assertSame(2, LibraryAsset::whereIn('key', ['test_bg_16x9', 'test_bg_9x16'])->count());
            $this->assertSame(1, LibraryAsset::where('key', 'test_glb_warung')->count());
            $this->assertNotNull(AssetCategory::where('slug', 'bg_warung')->first());

            $user = User::factory()->create();
            $res2d = $this->actingAs($user)->getJson('/api/library/assets?kind=background')->assertOk();
            $keys2d = array_column($res2d->json('data'), 'key');
            $this->assertContains('test_bg_16x9', $keys2d);
            $this->assertContains('test_bg_9x16', $keys2d);
            $this->assertNotContains('test_glb_warung', $keys2d);

            $res3d = $this->actingAs($user)->getJson('/api/library/environments')->assertOk();
            $keys3d = array_column($res3d->json('data'), 'key');
            $this->assertContains('test_glb_warung', $keys3d);

            $dc = app(DailyCartoonService::class);
            $picked = $dc->findBackground('Warung Seblak');
            $this->assertNotNull($picked);
            $this->assertSame('test_bg_16x9', $picked->key);

            $project = Project::create([
                'user_id' => $user->id,
                'name' => 'Test Project',
                'revision' => 1,
                'document' => ['schema' => 2, 'settings' => ['width' => 1280, 'height' => 720, 'fps' => 24], 'scenes' => []],
            ]);
            $projAsset = $dc->ensureProjectBg($user->id, $project->id, $picked);
            $this->assertStringEndsWith('.jpg', $projAsset->path);
            $this->assertSame('image/jpeg', $projAsset->mime);
        } finally {
            File::deleteDirectory($tmpDir);
        }
    }
}
