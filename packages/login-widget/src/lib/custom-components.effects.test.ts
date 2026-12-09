/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * **/

import { afterEach, describe, expect, it, vi } from 'vitest';

import { resolveWidgetCustomBundleUrl } from './custom-components.effects';

describe('resolveWidgetCustomBundleUrl', () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
  });

  it('a manifest option is fetched and resolved to its componentsBundle URL', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ componentsBundle: 'https://host/custom/bundle.js' }), {
          status: 200,
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const bundleUrl = await resolveWidgetCustomBundleUrl({
      manifest: 'https://host/api/components/manifest',
    });

    expect(bundleUrl).toBe('https://host/custom/bundle.js');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://host/api/components/manifest',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('a direct url skips the manifest fetch entirely and is returned as-is', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const bundleUrl = await resolveWidgetCustomBundleUrl({
      url: 'https://host/custom/bundle.js',
    });

    expect(bundleUrl).toBe('https://host/custom/bundle.js');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
