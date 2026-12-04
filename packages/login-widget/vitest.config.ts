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
  plugins: [
    customRegistry({ projectRoot: resolve('../..') }),
    svelte({ hot: !process.env.VITEST }),
  ],
  test: {
    include: [
      resolve('../../lib/core/**/*.test.ts'),
      resolve('../../lib/shared/**/*.test.ts'),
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
