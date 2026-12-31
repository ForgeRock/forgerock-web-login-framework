/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * **/

import { afterEach, describe, expect, it, vi } from 'vitest';

import { loadCustomBundle } from './load-custom-bundle.effects';

describe('loadCustomBundle', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    Reflect.deleteProperty(globalThis, 'bundleEvaluated');
  });

  it('returns null under SSR without importing the bundle', async () => {
    vi.stubEnv('SSR', true);
    const source =
      'globalThis.bundleEvaluated = true; export const header = { component: function Header() {}, acceptedProps: [] };';
    const url = `data:text/javascript,${encodeURIComponent(source)}`;

    await expect(loadCustomBundle(url)).resolves.toBeNull();

    expect(Reflect.has(globalThis, 'bundleEvaluated')).toBe(false);
  });

  it('returns the validated bundle data', async () => {
    vi.stubEnv('SSR', false);
    const source =
      'export const header = { component: function Header() {}, acceptedProps: ["journeyName"] };';
    const url = `data:text/javascript,${encodeURIComponent(source)}`;

    const bundle = await loadCustomBundle(url);

    expect(bundle?.header?.acceptedProps).toEqual(['journeyName']);
    expect(bundle?.header?.component).toBeTypeOf('function');
  });

  it('a null URL returns null — core components everywhere', async () => {
    await expect(loadCustomBundle(null)).resolves.toBeNull();
  });

  it('an unloadable URL degrades to null and logs, instead of throwing', async () => {
    vi.stubEnv('SSR', false);
    // https: URLs cannot be imported under Node — exercises the catch path.
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const bundle = await loadCustomBundle('https://host/custom/bundle.js');

    expect(bundle).toBeNull();
    expect(errorSpy).toHaveBeenCalled();
  });
});
