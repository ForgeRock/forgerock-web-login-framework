/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { callbackType, createCallback } from '@forgerock/journey-client';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import { CallbackMapper as PreviewCallbackMapper } from '$public/contracts';
import RuntimeCallbackMapper from '$public/journey/_utilities/callback-mapper.svelte';

import type { Callback } from '@forgerock/journey-client/types';

import type { PlaceholderCallback } from '$public/contracts/placeholders';

const NAME_CALLBACK = {
  type: callbackType.NameCallback,
  input: [{ name: 'IDToken1', value: 'jdoe@example.com' }],
  output: [{ name: 'prompt', value: 'User Name' }],
} satisfies Callback;

const PASSWORD_CALLBACK = {
  type: callbackType.PasswordCallback,
  input: [{ name: 'IDToken2', value: '' }],
  output: [{ name: 'prompt', value: 'Password' }],
} satisfies Callback;

const TEXT_OUTPUT_CALLBACK = {
  type: callbackType.TextOutputCallback,
  input: [],
  output: [
    { name: 'message', value: 'Welcome to the journey' },
    { name: 'messageType', value: '0' },
  ],
} satisfies Callback;

const POLLING_WAIT_CALLBACK = {
  type: callbackType.PollingWaitCallback,
  output: [
    { name: 'waitTime', value: '0' },
    { name: 'message', value: 'Please wait while we process your request.' },
  ],
} satisfies Callback;

const UNKNOWN_CALLBACK = {
  type: callbackType.NumberAttributeInputCallback,
  input: [{ name: 'IDToken3', value: 0 }],
  output: [{ name: 'prompt', value: 'Age' }],
} satisfies Callback;

// A proxy preserves the valid fixture's static type while simulating a missing
// wire field. The mapper must reject it before a renderer reads the array.
const MALFORMED_TEXT_OUTPUT_CALLBACK = new Proxy(TEXT_OUTPUT_CALLBACK, {
  get(target, property, receiver) {
    if (property === 'output') {
      return undefined;
    }
    return Reflect.get(target, property, receiver);
  },
});

interface RenderedInput {
  readonly type: string | null;
  readonly value: string | null;
}

interface VisibleOutput {
  readonly texts: readonly string[];
  readonly inputs: readonly RenderedInput[];
  readonly buttonCount: number;
}

function adapterFixture(callback: Callback): PlaceholderCallback {
  const { type, ...payload } = callback;
  return Object.freeze({ type, payload: Object.freeze(payload) });
}

function attributeOf(tag: string, name: string): string | null {
  return tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? null;
}

function project(body: string): VisibleOutput {
  const inputs = [...body.matchAll(/<input\b[^>]*>/g)].map((match) => {
    const tag = match[0];
    return {
      type: attributeOf(tag, 'type'),
      value: attributeOf(tag, 'value'),
    };
  });
  const texts = body
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<[^>]*>/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
  return { texts, inputs, buttonCount: [...body.matchAll(/<button\b/g)].length };
}

function renderPreview(callback: Callback): VisibleOutput {
  const { body } = render(PreviewCallbackMapper, {
    props: { callback: adapterFixture(callback), submit: async () => {} },
  });
  return project(body);
}

function renderRuntime(callback: Callback): VisibleOutput {
  const { body } = render(RuntimeCallbackMapper, {
    props: {
      props: {
        callback: createCallback(callback),
        callbackMetadata: null,
        selfSubmitFunction: () => {},
        stepMetadata: null,
        style: {},
      },
    },
  });
  return project(body);
}

function expectParity(callback: Callback): { preview: VisibleOutput; runtime: VisibleOutput } {
  const preview = renderPreview(callback);
  const runtime = renderRuntime(callback);
  expect(preview).toEqual(runtime);
  return { preview, runtime };
}

describe('real CallbackMapper preview/runtime parity', () => {
  it('renders the same name input and value in both lanes', () => {
    const { preview } = expectParity(NAME_CALLBACK);

    expect(preview.texts).toContain('User Name');
    expect(preview.inputs[0]).toEqual({ type: 'text', value: 'jdoe@example.com' });
  });

  it('renders the same password input in both lanes', () => {
    const { preview } = expectParity(PASSWORD_CALLBACK);

    expect(preview.texts).toContain('Password');
    expect(preview.inputs[0]).toEqual({ type: 'password', value: '' });
  });

  it('renders the same text output message in both lanes', () => {
    const { preview } = expectParity(TEXT_OUTPUT_CALLBACK);

    expect(preview.texts).toContain('Welcome to the journey');
    expect(preview.inputs).toEqual([]);
  });

  it('renders polling wait when its payload has no input array', () => {
    const { preview } = expectParity(POLLING_WAIT_CALLBACK);

    expect(preview.texts).toContain('Please wait while we process your request.');
    expect(preview.texts).not.toContain(
      'Unknown callback encountered: PollingWaitCallback. Please contact support.',
    );
  });

  it('renders the same unknown-callback fallback in both lanes', () => {
    const { preview } = expectParity(UNKNOWN_CALLBACK);

    expect(preview.texts).toContain(
      'Unknown callback encountered: NumberAttributeInputCallback. Please contact support.',
    );
  });

  it('renders the same fallback for a malformed text-output callback', () => {
    const { preview } = expectParity(MALFORMED_TEXT_OUTPUT_CALLBACK);

    expect(preview.texts).toContain(
      'Unknown callback encountered: TextOutputCallback. Please contact support.',
    );
    expect(preview.inputs).toEqual([]);
  });

  it('adds no submit control to either lane', () => {
    const { preview, runtime } = expectParity(NAME_CALLBACK);

    expect(preview.buttonCount).toBe(0);
    expect(runtime.buttonCount).toBe(0);
  });
});
