/**
 *
 * Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * **/

import { beforeEach, describe, expect, it, vi } from 'vitest';

interface RegistryMock {
  customStageRegistry: Record<string, unknown>;
}

const registryMock = vi.hoisted<RegistryMock>(() => ({ customStageRegistry: {} }));

// Isolate core mapping from tracked demos while allowing consumer cases to register fixtures.
vi.mock('$public/journey/_utilities/registry/load-custom-registry.effects', () => ({
  loadCustomRegistry: async () => ({
    stages: registryMock.customStageRegistry,
    callbacks: {},
  }),
}));
vi.mock('$public/journey/_utilities/registry/load-custom-bundle.effects', () => ({
  loadCustomBundle: vi.fn(),
}));

import { customLoginStep } from '$custom/demo/stages/custom-login/custom-login.mock';
import CustomLogin from '$custom/demo/stages/custom-login/custom-login.svelte';
import { customBundleUrlStore } from '$public/custom-bundle-url.store';
import { loadCustomBundle } from '$public/journey/_utilities/registry/load-custom-bundle.effects';
import { createJourneyStep, step1, step3 } from '$public/journey/_utilities/step.mock';
import Generic from '$public/journey/stages/generic.svelte';
import Login from '$public/journey/stages/login.svelte';
import { createMixedLoginWebAuthnStep } from '$public/journey/stages/mfa-stages.mock';
import { mapStepToStage } from './stage-mapper.effects';

import type { Step } from '@forgerock/journey-client/types';

import type { CustomRegistryEntry } from '$public/journey/_utilities/registry/registry.interfaces';

const fakeRuntimeComponent = (name: string) =>
  ({ [name]: function FakeRuntimeStage() {} })[name] as unknown as CustomRegistryEntry['component'];

describe('Test mapping of step to stage', () => {
  beforeEach(() => {
    registryMock.customStageRegistry = {};
    customBundleUrlStore.set(null);
    vi.mocked(loadCustomBundle).mockReset();
    vi.mocked(loadCustomBundle).mockResolvedValue(null);
  });

  it('should map to a given stage for a known step', async () => {
    const result = await mapStepToStage(step3);

    expect(result).toStrictEqual(Login);
  });

  it('should map to a generic stage for an unknown step', async () => {
    const result = await mapStepToStage(step1);

    expect(result).toStrictEqual(Generic);
  });

  it('maps mixed login WebAuthn steps without a stage to Login', async () => {
    const mixed = createMixedLoginWebAuthnStep('auth-no-stage');
    const { stage: _ignored, ...payloadWithoutStage } = mixed.payload as Step;
    const mixedWithoutStage = createJourneyStep(payloadWithoutStage as Step);

    const result = await mapStepToStage(mixedWithoutStage);
    expect(result).toStrictEqual(Login);
  });

  it('uses a registered custom component for a named stage', async () => {
    registryMock.customStageRegistry = {
      BrandedLogin: { component: CustomLogin, acceptedProps: [] },
    };
    const customStep = createJourneyStep({ ...customLoginStep, stage: 'BrandedLogin' });

    expect(await mapStepToStage(customStep)).toBe(CustomLogin);
  });

  it('allows a custom stage to override a built-in stage', async () => {
    registryMock.customStageRegistry = {
      DefaultLogin: { component: CustomLogin, acceptedProps: [] },
    };

    expect(await mapStepToStage(step3)).toBe(CustomLogin);
  });

  it('loads runtime stages from the bundle URL store', async () => {
    const runtimeComponent = fakeRuntimeComponent('RuntimeStage');
    customBundleUrlStore.set('https://host/custom/bundle.js');
    vi.mocked(loadCustomBundle).mockResolvedValue({
      stages: { DefaultLogin: { component: runtimeComponent, acceptedProps: [] } },
    });

    const runtimeStage = await mapStepToStage(step3);

    expect(loadCustomBundle).toHaveBeenCalledWith('https://host/custom/bundle.js');
    expect(runtimeStage).toBe(runtimeComponent);
  });

  it('prefers a runtime bundle stage over a compile-time registry stage with the same name', async () => {
    const runtimeComponent = fakeRuntimeComponent('RuntimeDefaultLogin');
    registryMock.customStageRegistry = {
      DefaultLogin: { component: CustomLogin, acceptedProps: [] },
    };
    vi.mocked(loadCustomBundle).mockResolvedValue({
      stages: { DefaultLogin: { component: runtimeComponent, acceptedProps: [] } },
    });

    const runtimeStage = await mapStepToStage(step3);

    expect(runtimeStage).toBe(runtimeComponent);
  });

  it('ignores an empty runtime registry (default behavior)', async () => {
    vi.mocked(loadCustomBundle).mockResolvedValue({ stages: {} });

    const result = await mapStepToStage(step3);

    expect(result).toStrictEqual(Login);
  });

  it('ignores a runtime stage whose name does not match', async () => {
    const runtimeComponent = fakeRuntimeComponent('OtherStage');
    vi.mocked(loadCustomBundle).mockResolvedValue({
      stages: { Unrelated: { component: runtimeComponent, acceptedProps: [] } },
    });

    const result = await mapStepToStage(step3);

    expect(result).toStrictEqual(Login);
  });
});
