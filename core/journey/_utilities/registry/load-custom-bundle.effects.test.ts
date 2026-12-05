/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * **/

import { afterEach, describe, expect, it, vi } from 'vitest';

import { customBundle, loadCustomBundle } from './load-custom-bundle.effects';

describe('loadCustomBundle / customBundle', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('the bundle is null before any load call', () => {
    expect(customBundle).toBeNull();
  });

  it('a null URL keeps the bundle null — core components everywhere', async () => {
    await loadCustomBundle(null);

    expect(customBundle).toBeNull();
  });

  it('an unloadable URL degrades to null and logs, instead of throwing', async () => {
    // https: URLs cannot be imported under Node — exercises the catch path.
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    await loadCustomBundle('https://host/custom/bundle.js');

    expect(customBundle).toBeNull();
    expect(errorSpy).toHaveBeenCalled();
  });
});
