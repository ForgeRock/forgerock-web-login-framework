import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'path';
import { defineConfig } from 'vitest/config';

import { customRegistry } from '../../core/journey/_utilities/registry/vite-plugin';

export default defineConfig({
  resolve: {
    alias: {
      '$core/_utilities/i18n.utilities': resolve('../../shared') + '/i18n.utilities',
      '$core/locale.store': resolve('../../shared') + '/locale.store',
      '$core/locales': resolve('../../shared') + '/locales',
      '$core/locales/*': resolve('../../shared') + '/locales/*',
      $core: resolve('../../core'),
      '$components/primitives': resolve('../../shared/components') + '/primitives',
      '$components/icons': resolve('../../shared/components') + '/icons',
      '$components/_utilities/locale-strings.svelte':
        resolve('../../shared/components') + '/_utilities/locale-strings.svelte',
      $components: resolve('../../core/components'),
      $journey: resolve('../../core/journey'),
      $shared: resolve('../../shared'),
      '$app-locales': resolve('./src/locales'),
      $lib: resolve('./src/lib'),
      $server: resolve('./src/lib/server'),
    },
  },
  plugins: [
    customRegistry({ projectRoot: resolve('../..') }),
    svelte({ hot: !process.env.VITEST }),
  ],
  test: {
    include: [resolve('./src/**/*.test.ts')],
    exclude: ['node_modules', 'dist'],
    typecheck: {
      tsconfig: './tsconfig.json',
    },
  },
});
