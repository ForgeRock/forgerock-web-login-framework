import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'path';
import { defineConfig } from 'vitest/config';

import { customRegistry } from '../../lib/core/journey/_utilities/registry/vite-plugin';

export default defineConfig({
  resolve: {
    alias: {
      '$core/_utilities/i18n.utilities': resolve('../../lib/shared') + '/i18n.utilities',
      '$core/locale.store': resolve('../../lib/shared') + '/locale.store',
      '$core/locales': resolve('../../lib/shared') + '/locales',
      '$core/locales/*': resolve('../../lib/shared') + '/locales/*',
      $core: resolve('../../lib/core'),
      '$components/primitives': resolve('../../lib/shared/components') + '/primitives',
      '$components/icons': resolve('../../lib/shared/components') + '/icons',
      '$components/_utilities/locale-strings.svelte':
        resolve('../../lib/shared/components') + '/_utilities/locale-strings.svelte',
      $components: resolve('../../lib/core/components'),
      $journey: resolve('../../lib/core/journey'),
      $shared: resolve('../../lib/shared'),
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
