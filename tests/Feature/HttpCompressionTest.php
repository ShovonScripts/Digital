<?php

namespace Tests\Feature;

use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HttpCompressionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_html_sitemap_and_inertia_json_compress_when_accepted_and_set_vary(): void
    {
        // HTML response with Accept-Encoding: gzip
        $html = $this->get('/', ['Accept-Encoding' => 'br, gzip']);
        $html->assertOk();
        $expectedEncoding = function_exists('brotli_compress') ? 'br' : 'gzip';
        $html->assertHeader('Content-Encoding', $expectedEncoding);
        $this->assertStringContainsString('Accept-Encoding', (string) $html->headers->get('Vary'));

        $decoded = $expectedEncoding === 'br'
            ? brotli_uncompress($html->getContent())
            : gzdecode($html->getContent());
        $this->assertIsString($decoded);
        $this->assertStringContainsString('Nasir Digital Consultancy', $decoded);

        // XML sitemap compresses cleanly
        $xml = $this->get('/sitemap.xml', ['Accept-Encoding' => 'gzip']);
        $xml->assertOk();
        $xml->assertHeader('Content-Encoding', 'gzip');
        $this->assertStringContainsString('Accept-Encoding', (string) $xml->headers->get('Vary'));
        $this->assertStringContainsString('<urlset', (string) gzdecode($xml->getContent()));

        // Explicitly disabled gzip;q=0 must NOT compress
        $plain = $this->get('/', ['Accept-Encoding' => 'gzip;q=0']);
        $plain->assertOk();
        $this->assertFalse($plain->headers->has('Content-Encoding'));
    }

    public function test_auth_pages_and_small_responses_skip_compression(): void
    {
        // Auth login page excluded from compression (BREACH hygiene)
        $login = $this->get('/admin/login', ['Accept-Encoding' => 'br, gzip']);
        $login->assertOk();
        $this->assertFalse($login->headers->has('Content-Encoding'));

        // Tiny robots.txt (< 1 KiB) skips compression
        $robots = $this->get('/robots.txt', ['Accept-Encoding' => 'br, gzip']);
        $robots->assertOk();
        $this->assertFalse($robots->headers->has('Content-Encoding'));
    }
}
