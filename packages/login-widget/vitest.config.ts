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
      '$login-framework': resolve('../../experimental/custom/login-framework.ts'),
    },
  },
  plugins: [
    customRegistry({ projectRoot: resolve('../..') }),
    svelte({ hot: !process.env.VITEST }),
  ],
  test: {
    include: [
      resolve('../../core/**/*.test.ts'),
      resolve('../../shared/**/*.test.ts'),
      resolve('../../experimental/custom/**/*.test.ts'),
      resolve('../../themes/**/*.test.ts'),
      resolve('./src/**/*.test.ts'),
    ],
    exclude: [resolve('../../**/node_modules/**'), resolve('../../**/dist/**')],
    typecheck: {
      tsconfig: './tsconfig.json',
    },
  },
});
