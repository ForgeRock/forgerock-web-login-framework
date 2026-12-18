import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'path';
import { defineConfig } from 'vitest/config';

import { customRegistry } from '../../lib/internal/journey/_utilities/registry/vite-plugin';

export default defineConfig({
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
      'login-framework': resolve('../../lib/public/index.ts'),
      $custom: resolve('../../custom/components'),
      '$custom/*': resolve('../../custom/components/*'),
    },
  },
  plugins: [
    customRegistry({ projectRoot: resolve('../..') }),
    svelte({ hot: !process.env.VITEST }),
  ],
  test: {
    include: [
      resolve('../../lib/internal/**/*.test.ts'),
      resolve('../../lib/public/**/*.test.ts'),
      resolve('../../custom/components/**/*.test.ts'),
      resolve('../../themes/**/*.test.ts'),
      resolve('./src/**/*.test.ts'),
    ],
    exclude: ['node_modules', 'dist'],
    typecheck: {
      tsconfig: './tsconfig.json',
    },
  },
});
