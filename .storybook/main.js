import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { mergeConfig } from 'vite';

import { customRegistry } from '../core/journey/_utilities/registry/vite-plugin.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default {
  stories: [
    '../core/**/*.stories.@(js|jsx|ts|tsx|svelte)',
    '../shared/**/*.stories.@(js|jsx|ts|tsx|svelte)',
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
          '$core/_utilities/i18n.utilities': resolve(__dirname, '../shared') + '/i18n.utilities',
          '$core/locale.store': resolve(__dirname, '../shared') + '/locale.store',
          '$core/locales': resolve(__dirname, '../shared') + '/locales',
          '$core/locales/*': resolve(__dirname, '../shared') + '/locales/*',
          $core: resolve(__dirname, '../core'),
          '$components/primitives': resolve(__dirname, '../shared/components') + '/primitives',
          '$components/icons': resolve(__dirname, '../shared/components') + '/icons',
          '$components/_utilities/locale-strings.svelte':
            resolve(__dirname, '../shared/components') + '/_utilities/locale-strings.svelte',
          $components: resolve(__dirname, '../core/components'),
          $journey: resolve(__dirname, '../core/journey'),
          $shared: resolve(__dirname, '../shared'),
          '$login-framework': resolve(__dirname, '../experimental/custom/login-framework.ts'),
          $custom: resolve(__dirname, '../experimental/custom'),
          '$custom/*': resolve(__dirname, '../experimental/custom/*'),
          $lib: resolve(__dirname, '../apps/login-app/src/lib'),
        },
      },
    });
  },
};
