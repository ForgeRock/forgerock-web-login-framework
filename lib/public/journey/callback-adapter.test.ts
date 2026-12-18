/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { callbackType, createCallback } from '@forgerock/journey-client';
import { render } from 'svelte/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CallbackMapper as PreviewCallbackMapper } from '$public';
import RuntimeCallbackMapper from '$public/journey/_utilities/callback-mapper.svelte';
import { initialize as initializeStyles } from '$public/style.store';

import type { Callback } from '@forgerock/journey-client/types';

import type { CallbackMetadata, StepMetadata } from '$public/journey/journey.interfaces';
import type { CallbackView } from '$public/prop-contracts';
import type { StyleObject } from '$public/style.store';

vi.mock('@forgerock/journey-client', async (importOriginal) => {
  const actual = await importOriginal<
    Record<string, unknown> & { createCallback: typeof createCallback }
  >();
  return { ...actual, createCallback: vi.fn(actual.createCallback) };
});

const createCallbackMock = vi.mocked(createCallback);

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

interface RenderedInput {
  readonly type: string | null;
  readonly value: string | null;
}

interface VisibleOutput {
  readonly texts: readonly string[];
  readonly inputs: readonly RenderedInput[];
  readonly autocompleteValues: readonly (string | null)[];
  readonly labelClasses: readonly (string | null)[];
  readonly buttonCount: number;
}

interface PreviewOptions {
  readonly callbackMetadata?: CallbackMetadata;
  readonly stepMetadata?: StepMetadata;
  readonly style?: StyleObject;
  readonly submit?: () => Promise<void>;
  readonly useConfiguredStyle?: boolean;
}

function createCallbackMetadata(): CallbackMetadata {
  return {
    derived: {
      autocompleteValues: 'username',
      canForceUserInputOptionality: true,
      isFirstInvalidInput: true,
      isReadyForSubmission: false,
      isSelfSubmitting: true,
      isUserInputRequired: true,
    },
    idx: 0,
    initOptions: { mode: 'invisible' },
    platform: { displayType: 'radio' },
  };
}

function createPollingStepMetadata(options: {
  readonly hasRequiredInput: boolean;
  readonly selfSubmittable: boolean;
}): StepMetadata {
  return {
    derived: {
      isStepSelfSubmittable: () => options.selfSubmittable,
      isUserInputOptional: false,
      numOfCallbacks: options.hasRequiredInput ? 2 : 1,
      numOfSelfSubmittableCbs: 1,
      numOfUserInputCbs: options.hasRequiredInput ? 1 : 0,
    },
  };
}

afterEach(() => {
  vi.clearAllMocks();
  initializeStyles({});
  vi.useRealTimers();
});

function adapterFixture(callback: Callback): CallbackView {
  const { type, ...payload } = callback;
  return Object.freeze({ type, payload: Object.freeze(payload) });
}

function attributeOf(tag: string, name: string): string | null {
  return tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? null;
}

function project(body: string): VisibleOutput {
  const inputTags = [...body.matchAll(/<input\b[^>]*>/g)].map((match) => match[0]);
  const inputs = inputTags.map((tag) => {
    return {
      type: attributeOf(tag, 'type'),
      value: attributeOf(tag, 'value'),
    };
  });
  const autocompleteValues = inputTags.map((tag) => attributeOf(tag, 'autocomplete'));
  const labelClasses = [...body.matchAll(/<label\b[^>]*>/g)].map((match) =>
    attributeOf(match[0], 'class'),
  );
  const texts = body
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<[^>]*>/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
  return {
    texts,
    inputs,
    autocompleteValues,
    labelClasses,
    buttonCount: [...body.matchAll(/<button\b/g)].length,
  };
}

function renderPreview(callback: Callback, options: PreviewOptions = {}): VisibleOutput {
  const { body } = render(PreviewCallbackMapper, {
    props: {
      callback: adapterFixture(callback),
      callbackMetadata: options.callbackMetadata,
      stepMetadata: options.stepMetadata ?? null,
      ...(options.useConfiguredStyle === true ? {} : { style: options.style ?? {} }),
      submit: options.submit ?? (async () => {}),
    },
  });
  return project(body);
}

function renderRuntime(callback: Callback, options: PreviewOptions = {}): VisibleOutput {
  const { body } = render(RuntimeCallbackMapper, {
    props: {
      props: {
        callback: createCallback(callback),
        callbackMetadata: options.callbackMetadata ?? null,
        selfSubmitFunction: () => {},
        stepMetadata: options.stepMetadata ?? null,
        style: options.style ?? {},
      },
    },
  });
  return project(body);
}

function expectParity(
  callback: Callback,
  options: PreviewOptions = {},
): { preview: VisibleOutput; runtime: VisibleOutput } {
  const preview = renderPreview(callback, options);
  const runtime = renderRuntime(callback, options);
  expect(preview).toEqual(runtime);
  return { preview, runtime };
}

describe('real CallbackMapper preview/runtime parity', () => {
  it('renders callback instances supplied by host stages', () => {
    const { body } = render(PreviewCallbackMapper, {
      props: { callback: createCallback(NAME_CALLBACK) },
    });
    const output = project(body);

    expect(output.texts).toContain('User Name');
    expect(output.inputs[0]).toEqual({ type: 'text', value: 'jdoe@example.com' });
  });

  it('renders the same name input and value in both lanes', () => {
    const { preview } = expectParity(NAME_CALLBACK);

    expect(preview.texts).toContain('User Name');
    expect(preview.inputs[0]).toEqual({ type: 'text', value: 'jdoe@example.com' });
  });

  it('isolates caller payloads from hydrated callback mutations', () => {
    const callback = {
      ...NAME_CALLBACK,
      input: [{ name: 'IDToken1', value: 'before@example.com' }],
    };
    renderPreview(callback);

    const hydratedCallback = createCallbackMock.mock.results.at(-1)?.value;
    expect(hydratedCallback).toBeDefined();
    if (hydratedCallback === undefined) {
      throw new Error('Expected the adapter to hydrate the name callback');
    }

    hydratedCallback.setInputValue('after@example.com');

    expect(callback.input[0].value).toBe('before@example.com');
  });

  it('renders non-default style and callback metadata in both lanes', () => {
    const { preview } = expectParity(NAME_CALLBACK, {
      callbackMetadata: createCallbackMetadata(),
      style: { labels: 'stacked' },
    });

    expect(preview.labelClasses).toEqual([expect.stringContaining('tw_input-stacked-label')]);
    expect(preview.autocompleteValues).toEqual(['username']);
  });

  it('uses the configured style when the style prop is omitted', () => {
    initializeStyles({ labels: 'stacked' });

    const preview = renderPreview(NAME_CALLBACK, { useConfiguredStyle: true });

    expect(preview.labelClasses).toEqual([expect.stringContaining('tw_input-stacked-label')]);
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

  it('blocks polling submission when a mixed step still requires input', async () => {
    vi.useFakeTimers();
    const submit = vi.fn(async () => {});

    renderPreview(POLLING_WAIT_CALLBACK, {
      stepMetadata: createPollingStepMetadata({
        hasRequiredInput: true,
        selfSubmittable: false,
      }),
      submit,
    });
    await vi.runAllTimersAsync();

    expect(submit).not.toHaveBeenCalled();
  });

  it('allows polling submission and updates readiness on a self-submittable step', async () => {
    vi.useFakeTimers();
    const submit = vi.fn(async () => {});
    const callbackMetadata = createCallbackMetadata();

    renderPreview(POLLING_WAIT_CALLBACK, {
      callbackMetadata,
      stepMetadata: createPollingStepMetadata({
        hasRequiredInput: false,
        selfSubmittable: true,
      }),
      submit,
    });
    await vi.runAllTimersAsync();

    expect(submit).toHaveBeenCalledOnce();
    expect(callbackMetadata.derived.isReadyForSubmission).toBe(true);
  });

  it('renders the same unknown-callback fallback in both lanes', () => {
    const { preview } = expectParity(UNKNOWN_CALLBACK);

    expect(preview.texts).toContain(
      'Unknown callback encountered: NumberAttributeInputCallback. Please contact support.',
    );
  });

  it('adds no submit control to either lane', () => {
    const { preview, runtime } = expectParity(NAME_CALLBACK);

    expect(preview.buttonCount).toBe(0);
    expect(runtime.buttonCount).toBe(0);
  });
});
