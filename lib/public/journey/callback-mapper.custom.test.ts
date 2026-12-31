/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 */

import { callbackType, createCallback } from '@forgerock/journey-client';
import { render } from 'svelte/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const registryEvaluations = vi.hoisted(() => vi.fn());

vi.mock('$public/journey/_utilities/registry/custom-registry', async () => {
  registryEvaluations();
  const { default: component } = await import(
    '$public/journey/_utilities/custom-callback.mock.svelte'
  );

  return {
    customStageRegistry: {},
    customCallbackRegistry: {
      NameCallback: { component, acceptedProps: ['callback', 'callbackMetadata'] },
    },
  };
});

import { CallbackMapper as PreviewCallbackMapper } from '$public';
import RuntimeCallbackMapper from '$public/journey/_utilities/callback-mapper.svelte';

function expectDefaultName(body: string): void {
  expect(body).toContain('User Name');
  expect(body).toContain('value="jdoe@example.com"');
  expect(body).not.toContain('Custom callback hint');
}

describe('custom callback registry consumers under SSR', () => {
  beforeEach(() => {
    registryEvaluations.mockClear();
    vi.stubEnv('SSR', true);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('renders the built-in callback and never evaluates the registry in both adapter and runtime lanes', () => {
    const callback = createCallback({
      type: callbackType.NameCallback,
      input: [{ name: 'IDToken1', value: 'jdoe@example.com' }],
      output: [{ name: 'prompt', value: 'User Name' }],
    });
    const { body: previewBody } = render(PreviewCallbackMapper, {
      props: { callback: { type: callback.getType(), payload: callback.payload } },
    });
    const { body: runtimeBody } = render(RuntimeCallbackMapper, {
      props: {
        props: {
          callback,
          callbackMetadata: null,
          selfSubmitFunction: () => {},
          stepMetadata: null,
          style: {},
        },
      },
    });

    expectDefaultName(previewBody);
    expectDefaultName(runtimeBody);
    expect(registryEvaluations).not.toHaveBeenCalled();
  });
});
