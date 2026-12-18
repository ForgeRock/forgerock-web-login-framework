/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 */

import { callbackType, createCallback } from '@forgerock/journey-client';
import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('$public/journey/_utilities/registry/custom-registry', async () => {
  const { default: component } = await import(
    '$public/journey/_utilities/custom-callback.mock.svelte'
  );

  return {
    customCallbackRegistry: {
      NameCallback: { component, acceptedProps: ['callback', 'callbackMetadata'] },
    },
  };
});

import { CallbackMapper as PreviewCallbackMapper } from '$public';
import RuntimeCallbackMapper from '$public/journey/_utilities/callback-mapper.svelte';

function expectCustomName(body: string): void {
  expect(body).toContain('Custom');
  expect(body).toContain('User Name');
  expect(body).toContain('Custom callback hint');
  expect(body).toContain('value="jdoe@example.com"');
}

describe('custom callback registry consumers', () => {
  it('renders the registered callback in both adapter and runtime lanes', () => {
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

    expectCustomName(previewBody);
    expectCustomName(runtimeBody);
  });
});
