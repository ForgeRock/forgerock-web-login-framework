import { svelte } from '@sveltejs/vite-plugin-svelte';
import autoprefixer from 'autoprefixer';
import { resolve } from 'path';
import postcssImport from 'postcss-import';
import { visualizer } from 'rollup-plugin-visualizer';
import sveltePreprocess from 'svelte-preprocess';
import tailwindcss from 'tailwindcss';
import { defineConfig } from 'vite';

import { customRegistry } from '../../lib/core/journey/_utilities/registry/vite-plugin';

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
  ],
  resolve: {
    alias: {
      '$core/_utilities/i18n.utilities': resolve('../../lib/shared') + '/i18n.utilities',
      '$core/locale.store': resolve('../../lib/shared') + '/locale.store',
      '$core/locales': resolve('../../lib/shared') + '/locales',
      '$core/locales/*': resolve('../../lib/shared') + '/locales/*',
      $core: resolve('../../lib/core'),
      '$components/primitives': resolve('../../lib/shared/components') + '/primitives',
      '$components/icons': resolve('../../lib/shared/components') + '/icons',
      '$components/compositions/checkbox': resolve(
        '../../lib/shared/components/compositions/checkbox',
      ),
      '$components/compositions/checkbox/*': resolve(
        '../../lib/shared/components/compositions/checkbox/*',
      ),
      '$components/compositions/input-floating': resolve(
        '../../lib/shared/components/compositions/input-floating',
      ),
      '$components/compositions/input-floating/*': resolve(
        '../../lib/shared/components/compositions/input-floating/*',
      ),
      '$components/compositions/input-stacked': resolve(
        '../../lib/shared/components/compositions/input-stacked',
      ),
      '$components/compositions/input-stacked/*': resolve(
        '../../lib/shared/components/compositions/input-stacked/*',
      ),
      '$components/compositions/radio': resolve('../../lib/shared/components/compositions/radio'),
      '$components/compositions/radio/*': resolve(
        '../../lib/shared/components/compositions/radio/*',
      ),
      '$components/compositions/select-floating': resolve(
        '../../lib/shared/components/compositions/select-floating',
      ),
      '$components/compositions/select-floating/*': resolve(
        '../../lib/shared/components/compositions/select-floating/*',
      ),
      '$components/compositions/select-stacked': resolve(
        '../../lib/shared/components/compositions/select-stacked',
      ),
      '$components/compositions/select-stacked/*': resolve(
        '../../lib/shared/components/compositions/select-stacked/*',
      ),
      '$components/_utilities/locale-strings.svelte':
        resolve('../../lib/shared/components') + '/_utilities/locale-strings.svelte',
      $components: resolve('../../lib/core/components'),
      $journey: resolve('../../lib/core/journey'),
      $shared: resolve('../../lib/shared'),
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
      // Allow serving files from the core and shared directories during dev
      allow: ['../../lib/core', '../../lib/shared'],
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
      output: {
        entryFileNames: 'index.js',
        assetFileNames: 'widget.[ext]',
      },
    },
  },
});
