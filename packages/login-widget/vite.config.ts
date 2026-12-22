import { svelte } from '@sveltejs/vite-plugin-svelte';
import autoprefixer from 'autoprefixer';
import { resolve } from 'path';
import postcssImport from 'postcss-import';
import { visualizer } from 'rollup-plugin-visualizer';
import sveltePreprocess from 'svelte-preprocess';
import tailwindcss from 'tailwindcss';
import { defineConfig } from 'vite';

import { customRegistry } from '../../lib/internal/journey/_utilities/registry/vite-plugin';
import { recognizeVitePlugin } from '../../tools/recognize-vite.utilities.mjs';

export default defineConfig({
  // Isolated tsconfig for esbuild — avoids dependency on .svelte-kit/tsconfig.json.
  // Passed as a JSON string because esbuild's typed `TsconfigRaw` only allows the
  // subset of keys it inspects; the rest (module, moduleResolution, strict, etc.)
  // are documented for parity with tsconfig.json but ignored at transform time.
  esbuild: {
    tsconfigRaw: JSON.stringify({
      compilerOptions: {
        target: 'ESNext',
        module: 'ESNext',
        moduleResolution: 'bundler',
        strict: true,
        verbatimModuleSyntax: true,
        isolatedModules: true,
        esModuleInterop: true,
        skipLibCheck: true,
      },
    }),
  },
  plugins: [
    customRegistry({ projectRoot: resolve('../..') }),
    visualizer({ open: false, filename: 'dist/stats.html', gzipSize: true, brotliSize: true }),
    svelte({
      compilerOptions: {
        dev: false,
        // Svelte 5 compatibility - maintains new Widget({ target }) pattern
        compatibility: {
          componentApi: 4,
        },
      },
      preprocess: sveltePreprocess({
        typescript: {
          tsconfigFile: './tsconfig.json',
        },
        postcss: true,
      }),
      // Don't use svelte.config.js - we have our own settings
      configFile: false,
    }),
    recognizeVitePlugin(),
  ],
  resolve: {
    alias: {
      '$internal/_utilities/i18n.utilities': resolve('../../lib/public') + '/i18n.utilities',
      '$internal/locale.store': resolve('../../lib/public') + '/locale.store',
      '$internal/locales': resolve('../../lib/public') + '/locales',
      '$internal/locales/*': resolve('../../lib/public') + '/locales/*',
      $internal: resolve('../../lib/internal'),
      '$components/primitives': resolve('../../lib/public/components') + '/primitives',
      '$components/icons': resolve('../../lib/public/components') + '/icons',
      '$components/compositions/checkbox': resolve(
        '../../lib/public/components/compositions/checkbox',
      ),
      '$components/compositions/checkbox/*': resolve(
        '../../lib/public/components/compositions/checkbox/*',
      ),
      '$components/compositions/input-floating': resolve(
        '../../lib/public/components/compositions/input-floating',
      ),
      '$components/compositions/input-floating/*': resolve(
        '../../lib/public/components/compositions/input-floating/*',
      ),
      '$components/compositions/input-stacked': resolve(
        '../../lib/public/components/compositions/input-stacked',
      ),
      '$components/compositions/input-stacked/*': resolve(
        '../../lib/public/components/compositions/input-stacked/*',
      ),
      '$components/compositions/radio': resolve('../../lib/public/components/compositions/radio'),
      '$components/compositions/radio/*': resolve(
        '../../lib/public/components/compositions/radio/*',
      ),
      '$components/compositions/select-floating': resolve(
        '../../lib/public/components/compositions/select-floating',
      ),
      '$components/compositions/select-floating/*': resolve(
        '../../lib/public/components/compositions/select-floating/*',
      ),
      '$components/compositions/select-stacked': resolve(
        '../../lib/public/components/compositions/select-stacked',
      ),
      '$components/compositions/select-stacked/*': resolve(
        '../../lib/public/components/compositions/select-stacked/*',
      ),
      '$components/_utilities/locale-strings.svelte':
        resolve('../../lib/public/components') + '/_utilities/locale-strings.svelte',
      $components: resolve('../../lib/internal/components'),
      $journey: resolve('../../lib/internal/journey'),
      $public: resolve('../../lib/public'),
      '$login-framework': resolve('../../experimental/custom/login-framework.ts'),
    },
  },
  css: {
    postcss: {
      plugins: [postcssImport(), tailwindcss, autoprefixer],
    },
  },
  server: {
    fs: {
      // Allow serving files from the internal and public directories during dev
      allow: ['../../lib/internal', '../../lib/public'],
    },
  },
  build: {
    lib: {
      entry: resolve('./src/lib/index.svelte'),
      fileName: 'index',
      formats: ['es'],
    },
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      external: [/^svelte/],
      output: {
        entryFileNames: 'index.js',
        assetFileNames: 'widget.[ext]',
      },
    },
  },
});
