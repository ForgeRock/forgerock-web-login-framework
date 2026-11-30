import { sveltekit } from '@sveltejs/kit/vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { resolve } from 'path';
import { defineConfig } from 'vite';

import { customRegistry } from '../../core/journey/_utilities/registry/vite-plugin';
import { customImportBoundary } from '../../core/vite-plugin-custom-imports';
import { frameworkCoreDist } from '../../core/vite-plugin-dist';
import { packageDedupe } from '../../core/vite-shared';

import type { UserConfig } from 'vite';

export default defineConfig(
  ({ mode }): UserConfig => ({
    envDir: resolve('../..'),
    plugins: [
      frameworkCoreDist({ packageDir: resolve('../../core') }),
      customRegistry({ projectRoot: resolve('../..') }),
      customImportBoundary({ projectRoot: resolve('../..') }),
      // Only use SSL plugin in development mode, not production/preview
      ...(mode === 'development' ? [basicSsl()] : []),
      sveltekit(),
    ],
    resolve: {
      // One Svelte runtime and one copy of each @forgerock runtime dep:
      // the shared list in core/vite-shared.ts is the single source.
      dedupe: [...packageDedupe],
      alias: {
        '$app-locales': resolve('./src/locales'),
        // Server-only SvelteKit modules, deliberately excluded from the
        // framework-core package build ($app/$env imports; server/ holds
        // SvelteKit-only utilities); resolved from source. All other
        // $core/$components/$journey/$locales imports — and the curated
        // custom-component surface (login-framework →
        // dist/custom/components/login-framework/index.js, emitted by the
        // package build) — map onto the package's built dist via
        // the frameworkCoreDist plugin; no alias entry may shadow those
        // resolutions.
        '$core/constants': resolve('../../core/constants.ts'),
        '$core/server': resolve('../../core/server'),
        $package: resolve('../../packages/login-widget/dist'),
        // Bare key prefix-matches $custom/<rest> (Vite alias semantics); a
        // '$custom/*' key would never match (object keys match exactly or by
        // /-boundary). The frameworkCoreDist plugin resolves $custom onto the
        // same directory for the published-widget builds too.
        $custom: resolve('../../custom/components'),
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
        // Allow serving files from the core, widget, and custom component directories.
        allow: ['../../core', '../../packages/login-widget', '../../custom'],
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
