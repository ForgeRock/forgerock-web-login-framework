import { callbackType } from '@forgerock/journey-client';
import { render } from 'svelte/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createJourneyStep } from '$public/journey/_utilities/step.mock';
import { initialize, stringsStore } from '$public/locale.store';
import { pingOneRecognizeMock } from './ping-one-recognize.mock';
import PingOneRecognize from './ping-one-recognize.svelte';

import type { Component } from 'svelte';

describe('PingOneRecognize', () => {
  beforeEach(() => initialize());
  afterEach(() => stringsStore.set(null));

  it('renders only the polite accessibility status shell while the SDK owns biometric UX', () => {
    const callback = createJourneyStep(pingOneRecognizeMock).getCallbackOfType(
      callbackType.PingOneRecognizeCallback,
    );

    const { body } = render(PingOneRecognize as Component, {
      props: {
        callback,
        selfSubmitFunction: vi.fn(),
      },
    });

    expect(body).toContain('role="status"');
    expect(body).toContain('aria-live="polite"');
    expect(body).toContain('Preparing identity verification…');
    expect(body).not.toContain('<button');
    expect(body).not.toContain('<input');
  });

  it('uses localized status messages', () => {
    initialize({ recognitionPreparing: 'Preparing identity verification from a custom locale' });
    const callback = createJourneyStep(pingOneRecognizeMock).getCallbackOfType(
      callbackType.PingOneRecognizeCallback,
    );

    const { body } = render(PingOneRecognize as Component, { props: { callback } });

    expect(body).toContain('Preparing identity verification from a custom locale');
    expect(body).not.toContain('Preparing identity verification…');
  });
});
