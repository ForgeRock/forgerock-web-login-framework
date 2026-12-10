import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { mergeConfig } from 'vite';

import { customRegistry } from '../lib/internal/journey/_utilities/registry/vite-plugin.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default {
  stories: [
    '../lib/internal/**/*.stories.@(js|jsx|ts|tsx|svelte)',
    '../lib/public/**/*.stories.@(js|jsx|ts|tsx|svelte)',
    '../experimental/custom/**/*.stories.@(js|jsx|ts|tsx|svelte)',
    '../apps/login-app/src/lib/**/*.stories.@(js|jsx|ts|tsx|svelte)',
  ],
  staticDirs: ['../apps/login-app/static'],

  addons: [
    '@storybook/addon-a11y',
    '@storybook/addon-links',
    '@vueless/storybook-dark-mode',
    '@storybook/addon-docs',
  ],

  framework: {
    name: '@storybook/sveltekit',
    options: {},
  },

  async viteFinal(config) {
    // Check if the Svelte Vite plugin is already registered by the framework.
    // When Storybook runs from the monorepo root (outside SvelteKit), the
    // framework preset may not add it automatically.
    const hasSveltePlugin = (config.plugins || [])
      .flat()
      .some((p) => p && p.name && p.name.startsWith('vite-plugin-svelte'));

    const extraPlugins = [customRegistry({ projectRoot: resolve(__dirname, '..') })];
    if (!hasSveltePlugin) {
      const { svelte } = await import('@sveltejs/vite-plugin-svelte');
      extraPlugins.push(svelte());
    }

    return mergeConfig(config, {
      plugins: extraPlugins,
      resolve: {
        alias: {
          '$internal/_utilities/i18n.utilities':
            resolve(__dirname, '../lib/public') + '/i18n.utilities',
          '$internal/locale.store': resolve(__dirname, '../lib/public') + '/locale.store',
          '$internal/locales': resolve(__dirname, '../lib/public') + '/locales',
          '$internal/locales/*': resolve(__dirname, '../lib/public') + '/locales/*',
          $internal: resolve(__dirname, '../lib/internal'),
          '$components/primitives': resolve(__dirname, '../lib/public/components') + '/primitives',
          '$components/icons': resolve(__dirname, '../lib/public/components') + '/icons',
          '$components/compositions/checkbox': resolve(
            __dirname,
            '../lib/public/components/compositions/checkbox',
          ),
          '$components/compositions/checkbox/*': resolve(
            __dirname,
            '../lib/public/components/compositions/checkbox/*',
          ),
          '$components/compositions/input-floating': resolve(
            __dirname,
            '../lib/public/components/compositions/input-floating',
          ),
          '$components/compositions/input-floating/*': resolve(
            __dirname,
            '../lib/public/components/compositions/input-floating/*',
          ),
          '$components/compositions/input-stacked': resolve(
            __dirname,
            '../lib/public/components/compositions/input-stacked',
          ),
          '$components/compositions/input-stacked/*': resolve(
            __dirname,
            '../lib/public/components/compositions/input-stacked/*',
          ),
          '$components/compositions/radio': resolve(
            __dirname,
            '../lib/public/components/compositions/radio',
          ),
          '$components/compositions/radio/*': resolve(
            __dirname,
            '../lib/public/components/compositions/radio/*',
          ),
          '$components/compositions/select-floating': resolve(
            __dirname,
            '../lib/public/components/compositions/select-floating',
          ),
          '$components/compositions/select-floating/*': resolve(
            __dirname,
            '../lib/public/components/compositions/select-floating/*',
          ),
          '$components/compositions/select-stacked': resolve(
            __dirname,
            '../lib/public/components/compositions/select-stacked',
          ),
          '$components/compositions/select-stacked/*': resolve(
            __dirname,
            '../lib/public/components/compositions/select-stacked/*',
          ),
          '$components/_utilities/locale-strings.svelte':
            resolve(__dirname, '../lib/public/components') + '/_utilities/locale-strings.svelte',
          $components: resolve(__dirname, '../lib/internal/components'),
          $journey: resolve(__dirname, '../lib/internal/journey'),
          $public: resolve(__dirname, '../lib/public'),
          '$login-framework': resolve(__dirname, '../experimental/custom/login-framework.ts'),
          $custom: resolve(__dirname, '../experimental/custom'),
          '$custom/*': resolve(__dirname, '../experimental/custom/*'),
          $lib: resolve(__dirname, '../apps/login-app/src/lib'),
        },
      },
    });
  },
};
