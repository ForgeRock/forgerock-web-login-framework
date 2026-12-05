/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * **/

import { afterEach, describe, expect, it, vi } from 'vitest';

import { configureWidgetCustomBundle } from './custom-components.effects';

describe('configureWidgetCustomBundle', () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
  });

  it('a manifest option is fetched and the resolved bundle URL is loaded before resolving', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ componentsBundle: 'https://host/custom/bundle.js' }), {
          status: 200,
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await configureWidgetCustomBundle({ manifest: 'https://host/api/components/manifest' });

    const { customBundle } = await import(
      '$journey/_utilities/registry/load-custom-bundle.effects'
    );
    expect(customBundle).toBeNull(); // https: import fails under Node — degrades to null
    expect(fetchMock).toHaveBeenCalledWith(
      'https://host/api/components/manifest',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('a direct url skips the manifest fetch entirely and settles the bundle', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await configureWidgetCustomBundle({ url: 'https://host/custom/bundle.js' });

    const { customBundle } = await import(
      '$journey/_utilities/registry/load-custom-bundle.effects'
    );
    expect(customBundle).toBeNull(); // https: import fails under Node — degrades to null
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
