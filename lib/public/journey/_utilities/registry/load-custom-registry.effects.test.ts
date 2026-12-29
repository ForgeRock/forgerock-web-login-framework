/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * **/

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const registryFixture = vi.hoisted(() => ({
  evaluations: vi.fn(),
  stages: { BrandedLogin: { component: function BrandedLogin() {}, acceptedProps: ['step'] } },
  callbacks: { NameCallback: { component: function CustomName() {}, acceptedProps: ['callback'] } },
}));

vi.mock('./custom-registry', () => {
  registryFixture.evaluations();
  return {
    customStageRegistry: registryFixture.stages,
    customCallbackRegistry: registryFixture.callbacks,
  };
});

import { loadCustomRegistry } from './load-custom-registry.effects';

describe('loadCustomRegistry', () => {
  beforeEach(() => {
    registryFixture.evaluations.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('resolves empty registries under SSR without evaluating the generated registry', async () => {
    vi.stubEnv('SSR', true);

    await expect(loadCustomRegistry()).resolves.toStrictEqual({ stages: {}, callbacks: {} });

    expect(registryFixture.evaluations).not.toHaveBeenCalled();
  });

  it('resolves the generated stage and callback registries on the client', async () => {
    vi.stubEnv('SSR', false);

    const registry = await loadCustomRegistry();

    expect(registry.stages).toBe(registryFixture.stages);
    expect(registry.callbacks).toBe(registryFixture.callbacks);
    expect(registryFixture.evaluations).toHaveBeenCalledTimes(1);
  });

  it('logs and resolves empty registries when the registry chunk fails to load', async () => {
    vi.stubEnv('SSR', false);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    // Re-mock with a throwing factory and drop the module cache so the import runs again.
    vi.doMock('./custom-registry', () => {
      throw new Error('chunk failed to load');
    });
    vi.resetModules();
    const { loadCustomRegistry: loadFreshRegistry } = await import(
      './load-custom-registry.effects'
    );

    await expect(loadFreshRegistry()).resolves.toStrictEqual({ stages: {}, callbacks: {} });

    expect(consoleError).toHaveBeenCalledWith(
      expect.stringContaining('Custom Component registry failed to load'),
      expect.any(Error),
    );
  });
});
