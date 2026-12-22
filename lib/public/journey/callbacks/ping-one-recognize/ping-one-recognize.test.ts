import { callbackType } from '@forgerock/journey-client';
import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';

import { createJourneyStep } from '$public/journey/_utilities/step.mock';
import { pingOneRecognizeMock } from './ping-one-recognize.mock';

vi.mock('@forgerock/recognize', () => ({ recognize: vi.fn() }));

import PingOneRecognize from './ping-one-recognize.svelte';

import type { Component } from 'svelte';

describe('PingOneRecognize', () => {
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
});
