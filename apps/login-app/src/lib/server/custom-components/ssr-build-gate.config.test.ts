/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveConfig } from 'vite';
import { describe, expect, it } from 'vitest';

const appConfigPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../vite.config.ts',
);

describe('login-app SSR custom component gate configuration', () => {
  it('registers the gate after SvelteKit in the resolved SSR build config', async () => {
    const config = await resolveConfig(
      {
        build: { ssr: true },
        configFile: appConfigPath,
        envFile: false,
        logLevel: 'silent',
      },
      'build',
      'production',
      'production',
    );
    const pluginNames = config.plugins.map(({ name }) => name);
    const svelteKitIndex = pluginNames.indexOf('vite-plugin-sveltekit-setup');
    const gateIndex = pluginNames.indexOf('ssr-custom-component-gate');

    expect(config.build.ssr).toBeTruthy();
    expect(svelteKitIndex).toBeGreaterThanOrEqual(0);
    expect(gateIndex).toBeGreaterThan(svelteKitIndex);
  });
});
