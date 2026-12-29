/**
 *
 * Copyright © 2026 Ping Identity Corporation. All rights reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const wrapperEvaluations = vi.hoisted(() => ({ header: vi.fn(), footer: vi.fn() }));

vi.mock('$custom/layout/header.svelte', () => {
  wrapperEvaluations.header();
  return { default: function Header() {} };
});

vi.mock('$custom/layout/footer.svelte', () => {
  wrapperEvaluations.footer();
  return { default: function Footer() {} };
});

import { loadDefaultWrappers } from './load-wrappers.effects';

describe('loadDefaultWrappers', () => {
  beforeEach(() => {
    wrapperEvaluations.header.mockClear();
    wrapperEvaluations.footer.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('resolves null under SSR without evaluating either wrapper module', async () => {
    vi.stubEnv('SSR', true);

    await expect(loadDefaultWrappers()).resolves.toBeNull();

    expect(wrapperEvaluations.header).not.toHaveBeenCalled();
    expect(wrapperEvaluations.footer).not.toHaveBeenCalled();
  });

  it('resolves the header and footer components on the client', async () => {
    vi.stubEnv('SSR', false);

    const wrappers = await loadDefaultWrappers();

    expect(wrappers).not.toBeNull();
    expect(wrappers?.Header.name).toBe('Header');
    expect(wrappers?.Footer.name).toBe('Footer');
    expect(wrapperEvaluations.header).toHaveBeenCalledTimes(1);
    expect(wrapperEvaluations.footer).toHaveBeenCalledTimes(1);
  });

  it('logs and resolves null when a wrapper chunk fails to load', async () => {
    vi.stubEnv('SSR', false);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    // Re-mock with a throwing factory and drop the module cache so the imports run again.
    vi.doMock('$custom/layout/header.svelte', () => {
      throw new Error('chunk failed to load');
    });
    vi.resetModules();
    const { loadDefaultWrappers: loadFreshWrappers } = await import('./load-wrappers.effects');

    await expect(loadFreshWrappers()).resolves.toBeNull();

    expect(consoleError).toHaveBeenCalledWith(
      expect.stringContaining('Custom Component wrappers failed to load'),
      expect.any(Error),
    );
  });
});
