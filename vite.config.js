import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Zero-dependency Vite plugin that emits .br (quality 11) and .gz (level 9)
 * siblings for compressible text assets >= 1 KiB inside public/build/assets.
 */
function precompressAssets() {
    return {
        name: 'ndc-precompress-assets',
        apply: 'build',
        closeBundle() {
            const assetsDir = path.resolve('public/build/assets');
            if (!fs.existsSync(assetsDir)) return;

            for (const entry of fs.readdirSync(assetsDir)) {
                if (!/\.(js|css|svg)$/i.test(entry)) continue;

                const filePath = path.join(assetsDir, entry);
                const raw = fs.readFileSync(filePath);
                if (raw.length < 1024) continue;

                const br = zlib.brotliCompressSync(raw, {
                    params: {
                        [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT,
                        [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
                        [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length,
                    },
                });
                if (br.length < raw.length) {
                    fs.writeFileSync(`${filePath}.br`, br);
                }

                const gz = zlib.gzipSync(raw, { level: 9 });
                if (gz.length < raw.length) {
                    fs.writeFileSync(`${filePath}.gz`, gz);
                }
            }
        },
    };
}

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.jsx'],
            refresh: true,
        }),
        react(),
        tailwindcss(),
        precompressAssets(),
    ],
    build: {
        target: 'es2020',
        rollupOptions: {
            output: {
                manualChunks(id) {
                    if (!id.includes('node_modules')) return undefined;
                    if (
                        id.includes('/node_modules/react/') ||
                        id.includes('/node_modules/react-dom/') ||
                        id.includes('/node_modules/scheduler/')
                    ) {
                        return 'vendor-react';
                    }
                    if (
                        id.includes('/node_modules/@inertiajs/') ||
                        id.includes('/node_modules/es-toolkit/') ||
                        id.includes('/node_modules/laravel-precognition/')
                    ) {
                        return 'vendor-inertia';
                    }
                    if (id.includes('/node_modules/lucide-react/')) {
                        return 'vendor-icons';
                    }
                    return undefined;
                },
            },
        },
    },
});
