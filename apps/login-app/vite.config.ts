import { sveltekit } from '@sveltejs/kit/vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { resolve } from 'path';
import { defineConfig } from 'vite';

import { customRegistry } from '../../lib/internal/journey/_utilities/registry/vite-plugin';

import type { UserConfig } from 'vite';

export default defineConfig(
  ({ mode }): UserConfig => ({
    envDir: resolve('../..'),
    plugins: [
      customRegistry({ projectRoot: resolve('../..') }),
      // Only use SSL plugin in development mode, not production/preview
      ...(mode === 'development' ? [basicSsl()] : []),
      sveltekit(),
    ],
    resolve: {
      alias: {
        '$app-locales': resolve('./src/locales'),
        '$internal/_utilities/i18n.utilities': resolve('../../lib/public') + '/i18n.utilities',
        '$internal/locale.store': resolve('../../lib/public') + '/locale.store',
        '$internal/locales': resolve('../../lib/public') + '/locales',
        '$internal/locales/*': resolve('../../lib/public') + '/locales/*',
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
        $public: resolve('../../lib/public'),
        $package: resolve('../../packages/login-widget/dist'),
        '$login-framework': resolve('../../experimental/custom/login-framework.ts'),
        $custom: resolve('../../experimental/custom'),
        '$custom/*': resolve('../../experimental/custom/*'),
      },
    },
    server: {
      host: '0.0.0.0',
      cors: {
        // Use if SvelteKit server needs to support external apps
        // origin: //'https://react.crbrl.ngrok.io',
        // credentials: true
      },
      fs: {
        // Allow serving files from the core, shared, widget, and experimental custom-component directories.
        allow: [
          '../../lib/internal',
          '../../lib/public',
          '../../packages/login-widget',
          '../../experimental',
        ],
      },
      hmr: {
        // Use if tunneling through Ngrok
        // port: 443
      },
      // HTTPS is handled by basicSsl plugin in dev mode
      port: 8443,
      watch: {
        // If a request is made on page render, enable the below, or it will cause a ton of requests on change
        // ignored: ['**/package/**'],
      },
    },
    preview: {
      host: '0.0.0.0',
      port: 3000,
    },
  }),
);
