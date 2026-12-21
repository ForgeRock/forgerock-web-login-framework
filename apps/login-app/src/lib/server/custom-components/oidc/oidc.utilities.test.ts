/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { describe, expect, it } from 'vitest';

import {
  DEFAULT_RETURN_TO,
  getStoredAuthUrlValues,
  parseTokenResponse,
  returnPath,
  validateValues,
} from './oidc.utilities';

const config = {
  clientId: 'public-client',
  redirectUri: 'https://app.test/editor/callback',
  scope: 'openid profile',
  serverConfig: { wellknown: 'https://am.test/.well-known/openid-configuration' },
};

describe('editor return paths', () => {
  it.each([
    ['/editor', '/editor'],
    ['/editor/components/callback/record-1', '/editor/components/callback/record-1'],
    ['/editor/components/stage?view=all#source', '/editor/components/stage?view=all#source'],
    ['https://attacker.example/phish', DEFAULT_RETURN_TO],
    ['//attacker.example/phish', DEFAULT_RETURN_TO],
    ['/elsewhere', DEFAULT_RETURN_TO],
  ])('returnPath(%s) returns the expected destination', (value, expected) => {
    expect(returnPath(value)).toBe(expected);
  });
});

describe('getStoredAuthUrlValues', () => {
  it('rejects invalid JSON objects', () => {
    expect(getStoredAuthUrlValues('null')).toBeUndefined();
  });

  it('rejects flow values with the wrong types', () => {
    expect(
      getStoredAuthUrlValues(
        JSON.stringify({ state: 'expected-state', verifier: 42, return_to: '/editor' }),
      ),
    ).toBeUndefined();
  });
});

describe('validateValues', () => {
  it('accepts matching callback state', () => {
    const storedValues = getStoredAuthUrlValues(
      JSON.stringify({
        state: 'expected-state',
        verifier: 'test-verifier',
        return_to: '/editor',
      }),
    );

    expect(
      validateValues({ code: 'auth-code', config, state: 'expected-state', storedValues }),
    ).toBeDefined();
  });

  it('rejects a state mismatch', () => {
    const storedValues = getStoredAuthUrlValues(
      JSON.stringify({ state: 'other-state', verifier: 'test-verifier', return_to: '/editor' }),
    );

    expect(
      validateValues({ code: 'auth-code', config, state: 'expected-state', storedValues }),
    ).toBeUndefined();
  });
});

describe('parseTokenResponse', () => {
  it('returns the AM token response fields', () => {
    expect(parseTokenResponse({ access_token: 'access-token', expires_in: 3600 })).toEqual({
      access_token: 'access-token',
      expires_in: 3600,
    });
  });

  it('rejects responses with no access token', () => {
    expect(parseTokenResponse({ error: 'denied' })).toBeUndefined();
  });

  it.each(['3600', Number.POSITIVE_INFINITY, Number.NaN])(
    'rejects an invalid expiry %s',
    (expiresIn) => {
      expect(
        parseTokenResponse({ access_token: 'access-token', expires_in: expiresIn }),
      ).toBeUndefined();
    },
  );

  it('uses a bounded lifetime when no expiry is supplied', () => {
    expect(parseTokenResponse({ access_token: 'access-token' })).toEqual({
      access_token: 'access-token',
      expires_in: 300,
    });
  });
});
