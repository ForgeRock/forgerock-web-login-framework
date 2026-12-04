/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * **/

import { afterEach, describe, expect, it, vi } from 'vitest';

import { getCustomBundle, loadCustomBundle } from './load-custom-bundle.effects';

describe('loadCustomBundle / getCustomBundle', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('getCustomBundle resolves null before any load call', async () => {
    await expect(getCustomBundle()).resolves.toBeNull();
  });

  it('a null URL keeps the bundle null — core components everywhere', async () => {
    loadCustomBundle(null);

    await expect(getCustomBundle()).resolves.toBeNull();
  });

  it('an unloadable URL degrades to null and logs, instead of rejecting', async () => {
    // https: URLs cannot be imported under Node — exercises the catch path.
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    loadCustomBundle('https://host/custom/bundle.js');

    await expect(getCustomBundle()).resolves.toBeNull();
    expect(errorSpy).toHaveBeenCalled();
  });
});
