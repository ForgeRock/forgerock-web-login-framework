/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import * as Option from 'effect/Option';
import { describe, expect, it } from 'vitest';

import {
  authorizationContext,
  extractBearerToken,
  introspectionUrl,
  isExpectedRealm,
} from './auth.utilities';

describe('authorizationContext', () => {
  it('uses the full request URL without query parameters and the uppercase method', () => {
    const request = new Request('https://host.example/api/components/callbacks/?fields=id', {
      method: 'post',
    });
    expect(authorizationContext(request)).toEqual({
      resource: 'https://host.example/api/components/callbacks',
      action: 'POST',
    });
  });

  it('maps a trailing root path to the root resource', () => {
    expect(authorizationContext(new Request('https://host.example/')).resource).toBe(
      'https://host.example/',
    );
  });
});

describe('isExpectedRealm', () => {
  it('matches the root realm variants AM returns', () => {
    expect(isExpectedRealm('/', 'root')).toBe(true);
    expect(isExpectedRealm('', 'root')).toBe(true);
    expect(isExpectedRealm('root', '/')).toBe(true);
  });

  it('matches the configured subrealm', () => {
    expect(isExpectedRealm('/alpha', 'alpha')).toBe(true);
    expect(isExpectedRealm('alpha', 'alpha')).toBe(true);
  });

  it('rejects an absent or different realm', () => {
    expect(isExpectedRealm(undefined, 'root')).toBe(false);
    expect(isExpectedRealm('/alpha', 'root')).toBe(false);
  });
});

describe('extractBearerToken', () => {
  it('extracts a valid bearer credential', () => {
    const request = new Request('https://host.example', {
      headers: { authorization: 'Bearer opaque-token' },
    });
    expect(Option.getOrNull(extractBearerToken(request))).toBe('opaque-token');
  });

  it.each([undefined, 'Basic opaque-token', 'Bearer', 'Bearer   '])(
    'rejects an invalid Authorization header %j',
    (header) => {
      const request =
        header === undefined
          ? new Request('https://host.example')
          : new Request('https://host.example', { headers: { authorization: header } });
      expect(Option.isNone(extractBearerToken(request))).toBe(true);
    },
  );
});

describe('introspectionUrl', () => {
  it('builds a root introspection URL', () => {
    expect(introspectionUrl('https://host.example/am', 'root')).toBe(
      'https://host.example/am/oauth2/introspect',
    );
    expect(introspectionUrl('https://host.example/am/', '/')).toBe(
      'https://host.example/am/oauth2/introspect',
    );
  });

  it('builds an alpha introspection URL', () => {
    expect(introspectionUrl('https://host.example/am', 'alpha')).toBe(
      'https://host.example/am/oauth2/realms/root/realms/alpha/introspect',
    );
  });
});
