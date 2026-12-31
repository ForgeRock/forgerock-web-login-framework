/**
 *
 * Copyright © 2026 Ping Identity Corporation. All rights reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';

import Page from './+page.svelte';

type FailureJourneyState = {
  completed: boolean;
  error: { detail: { failureUrl: string } } | null;
  step: { payload: { detail: { failureUrl: string } } } | null;
  successful: boolean;
};

const journeyState = vi.hoisted(() => ({ current: null as FailureJourneyState | null }));

vi.mock('$app/stores', async () => {
  const { readable } = await import('svelte/store');
  return { page: readable({ url: new URL('http://localhost/'), state: {} }) };
});
vi.mock('$journey/journey.store', async () => {
  const { writable } = await import('svelte/store');
  return {
    autoRestartStore: writable(true),
    fallbackJourneyStore: writable(undefined),
    stack: writable([]),
    initialize: () => writable(journeyState.current),
  };
});

function createFailureJourney(failureUrls: { step?: string; error?: string }): FailureJourneyState {
  return {
    completed: true,
    error: failureUrls.error === undefined ? null : { detail: { failureUrl: failureUrls.error } },
    step:
      failureUrls.step === undefined
        ? null
        : { payload: { detail: { failureUrl: failureUrls.step } } },
    successful: false,
  };
}

function renderJourneyStepUrl(failureUrls: { step?: string; error?: string }): string | undefined {
  journeyState.current = createFailureJourney(failureUrls);
  const { body } = render(Page, {
    props: {
      data: {
        journeyConfig: {
          serverConfig: { wellknown: 'https://example.com/.well-known/openid-configuration' },
        },
        content: {},
      },
    },
  });
  const field = body.match(/<input\b[^>]*\bname="journeyStepUrl"[^>]*>/)?.[0];
  return field?.match(/\bvalue="([^"]*)"/)?.[1];
}

describe('login page failure URL fallback', () => {
  it('uses the step payload failure URL', () => {
    expect(renderJourneyStepUrl({ step: '/step-failure' })).toBe('/step-failure');
  });

  it('falls back to the error detail failure URL', () => {
    expect(renderJourneyStepUrl({ error: '/error-failure' })).toBe('/error-failure');
  });

  it('prefers the step payload failure URL when both are present', () => {
    expect(renderJourneyStepUrl({ step: '/step-failure', error: '/error-failure' })).toBe(
      '/step-failure',
    );
  });

  it('renders an empty value when neither source has a failure URL', () => {
    expect(renderJourneyStepUrl({})).toBe('');
  });

  it('preserves an explicit empty step failure URL', () => {
    expect(renderJourneyStepUrl({ step: '', error: '/error-failure' })).toBe('');
  });
});
