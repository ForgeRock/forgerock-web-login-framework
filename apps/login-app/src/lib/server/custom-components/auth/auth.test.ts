/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { it } from '@effect/vitest';
vi.mock('$app/environment', () => ({ building: false }));
import { ConfigProvider, Effect, Layer, Option } from 'effect';
import { afterEach, describe, expect, vi } from 'vitest';

vi.mock('$server/constants', () => ({
  AM_COOKIE_NAME: 'iPlanetDirectoryPro',
  AM_DOMAIN_PATH: 'https://mock-tenant.forgeblocks.com/am',
}));

import { Auth, AuthLive } from './auth';
import { extractBearerToken } from './auth.utilities';

import type { ComponentAuthError } from './auth.errors';
import type { AuthUser } from './auth.interfaces';

const introspectionPayload = {
  active: true,
  client_id: 'idmAdminClient',
  realm: '/',
  sub: 'admin-user',
  authorization_result: { access: true },
};

interface IntrospectionOverrides {
  readonly active?: unknown;
  readonly client_id?: unknown;
  readonly sub?: unknown;
  readonly realm?: unknown;
  readonly authorization_result?: unknown;
}

const authenticateWith = (request: Request, credentials?: { id: string; secret: string }) => {
  const configuration = new Map<string, string>([
    ['FR_REALM_PATH', 'root'],
    ['FR_OAUTH_PUBLIC_CLIENT', 'idmAdminClient'],
  ]);
  if (credentials !== undefined) {
    configuration.set('FR_OAUTH_CONFIDENTIAL_CLIENT', credentials.id);
    configuration.set('FR_OAUTH_CONFIDENTIAL_CLIENT_SECRET', credentials.secret);
  }
  return Effect.flatMap(Auth, (auth) => auth.authorize(request)).pipe(
    Effect.provide(AuthLive()),
    Effect.provide(Layer.setConfigProvider(ConfigProvider.fromMap(configuration))),
  );
};

const authenticatedWith = (request: Request) =>
  authenticateWith(request, { id: 'component-resource-client', secret: 'test-secret' });

const requestWithToken = (token: string) =>
  new Request('http://localhost/api/components/callbacks', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
  });

const mockIntrospection = (overrides: IntrospectionOverrides = {}) => {
  vi.stubGlobal('fetch', async () => Response.json({ ...introspectionPayload, ...overrides }));
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('extractBearerToken', () => {
  it('reads an OAuth bearer credential', () => {
    expect(Option.getOrNull(extractBearerToken(requestWithToken('token')))).toBe('token');
  });

  it('never reads an AM session cookie or a non-Bearer Authorization header', () => {
    const request = new Request('http://localhost/api', {
      headers: {
        cookie: 'iPlanetDirectoryPro=opaque-session',
        authorization: 'Basic dXNlcjpwYXNz',
      },
    });
    expect(Option.isNone(extractBearerToken(request))).toBe(true);
  });
});

describe('AuthLive requires AM-authorized OAuth', () => {
  it.effect('rejects a request with no credential', () =>
    Effect.gen(function* () {
      const error: ComponentAuthError = yield* Effect.flip(
        authenticatedWith(new Request('http://localhost/api/components/callbacks')),
      );
      expect(error._tag).toBe('AuthUnauthenticatedError');
    }),
  );

  it.effect('rejects an AM session cookie without contacting AM', () =>
    Effect.gen(function* () {
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const request = new Request('http://localhost/api/components/callbacks', {
        headers: { cookie: 'iPlanetDirectoryPro=legacy-session' },
      });
      const error: ComponentAuthError = yield* Effect.flip(authenticatedWith(request));
      expect(error._tag).toBe('AuthUnauthenticatedError');
      expect(fetchMock).not.toHaveBeenCalled();
    }),
  );

  it.effect('authenticates an authorized interactive admin token', () =>
    Effect.gen(function* () {
      mockIntrospection();
      const user: AuthUser = yield* authenticatedWith(requestWithToken('opaque-token'));
      expect(user.uid).toBe('admin-user');
    }),
  );

  it.effect('rejects a token AM marks inactive', () =>
    Effect.gen(function* () {
      const fetchMock = vi.fn(() => Promise.resolve(Response.json({ active: false })));
      vi.stubGlobal('fetch', fetchMock);
      const error: ComponentAuthError = yield* Effect.flip(
        authenticatedWith(requestWithToken('opaque-token')),
      );
      expect(error._tag).toBe('AuthUnauthenticatedError');
      expect(fetchMock).toHaveBeenCalledOnce();
    }),
  );

  it.effect('returns forbidden when AM policy denies the operation', () =>
    Effect.gen(function* () {
      mockIntrospection({ authorization_result: { access: false } });
      const error: ComponentAuthError = yield* Effect.flip(
        authenticatedWith(requestWithToken('token')),
      );
      expect(error._tag).toBe('AuthForbiddenError');
    }),
  );

  it.effect('returns forbidden rather than guessing when AM omits the policy decision', () =>
    Effect.gen(function* () {
      mockIntrospection({ authorization_result: undefined });
      const error: ComponentAuthError = yield* Effect.flip(
        authenticatedWith(requestWithToken('token')),
      );
      expect(error._tag).toBe('AuthForbiddenError');
    }),
  );

  it.effect('rejects a token issued to an unsupported client', () =>
    Effect.gen(function* () {
      mockIntrospection({ client_id: 'AICRemoteMCPClient' });
      const error: ComponentAuthError = yield* Effect.flip(
        authenticatedWith(requestWithToken('token')),
      );
      expect(error._tag).toBe('AuthUnauthenticatedError');
    }),
  );

  it.effect('reports unavailable when introspection credentials are missing', () =>
    Effect.gen(function* () {
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const error: ComponentAuthError = yield* Effect.flip(
        authenticateWith(requestWithToken('token')),
      );
      expect(error._tag).toBe('AuthUnavailableError');
      expect(fetchMock).not.toHaveBeenCalled();
    }),
  );

  it.effect('does not report a resource-client authentication failure as a bad caller token', () =>
    Effect.gen(function* () {
      vi.stubGlobal('fetch', async () => Response.json({}, { status: 401 }));
      const error: ComponentAuthError = yield* Effect.flip(
        authenticatedWith(requestWithToken('token')),
      );
      expect(error._tag).toBe('AuthUnavailableError');
    }),
  );

  it.effect('reports AM unavailability', () =>
    Effect.gen(function* () {
      vi.stubGlobal('fetch', async () => {
        throw new TypeError('fetch failed');
      });
      const error: ComponentAuthError = yield* Effect.flip(
        authenticatedWith(requestWithToken('token')),
      );
      expect(error._tag).toBe('AuthUnavailableError');
    }),
  );
});
