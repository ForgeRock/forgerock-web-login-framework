/**
 *
 * Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { readable, writable } from 'svelte/store';
import { describe, expect, it, vi } from 'vitest';

import { captureLinks, matchJourneyAndDecideAction } from './stage.utilities';

class TestLink extends EventTarget {
  hasAttribute(name: string): boolean {
    return name === 'href';
  }

  getAttribute(name: string): string | null {
    return name === 'href' ? '?journey=CustomReset' : null;
  }
}

describe('captureLinks', () => {
  it('uses the configured journeys supplied through the stage journey object', () => {
    const link = new TestLink();
    const push = vi.fn();
    const stack = Object.assign(writable([{ journey: 'Login' }]), {
      latest: async () => ({ journey: 'Login' }),
      pop: async () => [],
      push: async () => [],
      reset: () => {},
    });

    captureLinks(link, {
      configuredJourneys: readable([
        { journey: 'CustomReset', key: 'customReset', match: ['?journey=CustomReset'] },
      ]),
      loading: false,
      pop: vi.fn(),
      push,
      redirect: async () => {},
      restart: async () => {},
      stack,
    });

    link.dispatchEvent(new Event('click', { cancelable: true }));

    expect(push).toHaveBeenCalledWith({ journey: 'CustomReset' });
  });
});

describe('Test compare function for requested journey comparison', () => {
  it('should push a new journey to the stack', () => {
    const journeys = [
      {
        journey: 'ResetPassword',
        key: 'forgotPassword',
        match: ['#/service/ResetPassword', '?journey=ResetPassword'],
      },
      {
        journey: 'ForgottenUsername',
        key: 'forgotUsername',
        match: ['#/service/ForgottenUsername', '?journey=ForgottenUsername'],
      },
      {
        journey: 'Login',
        key: 'login',
        match: ['#/service/Login', '?journey'],
      },
    ];
    const stack = [
      {
        journey: 'Login',
      },
    ];
    const { action, journey } = matchJourneyAndDecideAction(
      '?journey=ResetPassword',
      journeys,
      stack,
    );
    expect(action).toBe('push');
    expect(journey).toBe('ResetPassword');
  });

  it('should pop the last journey out of the stack', () => {
    const journeys = [
      {
        journey: 'ResetPassword',
        key: 'forgotPassword',
        match: ['#/service/ResetPassword', '?journey=ResetPassword'],
      },
      {
        journey: 'ForgottenUsername',
        key: 'forgotUsername',
        match: ['#/service/ForgottenUsername', '?journey=ForgottenUsername'],
      },
      {
        journey: 'Login',
        key: 'login',
        match: ['#/service/Login', '?journey'],
      },
    ];
    const stack = [
      {
        journey: 'Login',
      },
      {
        journey: 'ResetPassword',
      },
    ];
    const { action, journey } = matchJourneyAndDecideAction('?journey', journeys, stack);
    expect(action).toBe('pop');
    expect(journey).toBe(undefined);
  });

  it('should return action of null', () => {
    const journeys = [
      {
        journey: 'ResetPassword',
        key: 'forgotPassword',
        match: ['#/service/ResetPassword', '?journey=ResetPassword'],
      },
      {
        journey: 'ForgottenUsername',
        key: 'forgotUsername',
        match: ['#/service/ForgottenUsername', '?journey=ForgottenUsername'],
      },
      {
        journey: 'Login',
        key: 'login',
        match: ['#/service/Login', '?journey'],
      },
    ];
    const stack = [
      {
        journey: 'Login',
      },
      {
        journey: 'ResetPassword',
      },
    ];
    const { action, journey } = matchJourneyAndDecideAction('/something', journeys, stack);
    expect(action).toBe(null);
    expect(journey).toBe(undefined);
  });
});
