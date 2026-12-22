import { svelte } from '@sveltejs/vite-plugin-svelte';
import autoprefixer from 'autoprefixer';
import { resolve } from 'path';
import postcssImport from 'postcss-import';
import sveltePreprocess from 'svelte-preprocess';
import tailwindcss from 'tailwindcss';
import { defineConfig } from 'vite';

import { customRegistry } from '../../lib/internal/journey/_utilities/registry/vite-plugin';
import { recognizeVitePlugin } from '../../tools/recognize-vite.utilities.mjs';

/**
 * IIFE build config — produces a self-contained bundle for <script> tag usage.
 *
 * Key differences from the ESM config (vite.config.ts):
 *   - formats: ['iife'] with global name `ForgeRockLoginWidget`
 *   - external: [] — all deps are inlined into the bundle
 *   - emptyOutDir: false — preserves ESM output from the prior build step
 *   - define: replaces process.env.NODE_ENV for transitive deps (immer, zod, etc.)
 *
 * Run order in build:release: build (ESM) → build:iife (this) → types pipeline
 */
export default defineConfig({
  // Stringified so esbuild parses it itself; its typed `TsconfigRaw` rejects keys
  // it doesn't read (module, moduleResolution, strict, …) even though they're valid
  // tsconfig. Listed for parity with tsconfig.json.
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
    svelte({
      compilerOptions: {
        dev: false,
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
      configFile: false,
    }),
    recognizeVitePlugin(),
  ],
  resolve: {
    alias: {
      '@forgerock/recognize': resolve('./src/lib/recognize.iife.ts'),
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
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    lib: {
      entry: resolve('./src/lib/index.svelte'),
      fileName: 'widget.iife',
      formats: ['iife'],
      name: 'ForgeRockLoginWidget',
    },
    outDir: 'dist',
    emptyOutDir: false,
    sourcemap: true,
    rollupOptions: {
      external: [],
      output: {
        inlineDynamicImports: true,
        entryFileNames: 'widget.iife.js',
        assetFileNames: 'widget.[ext]',
      },
    },
  },
});
