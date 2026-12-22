/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import * as Effect from 'effect/Effect';
import * as Either from 'effect/Either';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { authorizeRequest } from './auth.effects';

import type { IntrospectionConfig } from './auth.schemas';

const AM_URL = 'https://mock-tenant.forgeblocks.com/am';
const request = () =>
  new Request('https://app.example/api/components/callbacks?fields=id', { method: 'post' });
const config = (overrides: Partial<IntrospectionConfig> = {}): IntrospectionConfig => ({
  amUrl: AM_URL,
  realm: 'root',
  publicClientId: 'idmAdminClient',
  clientId: 'component-resource-client',
  clientSecret: 'test-secret',
  ...overrides,
});
const introspectionPayload = () => ({
  active: true,
  client_id: 'idmAdminClient',
  realm: '/',
  sub: 'admin-user-id',
  authorization_result: { access: true },
});
const mockResponse = (payload: unknown = introspectionPayload()) =>
  vi.fn<typeof fetch>(async () => Response.json(payload));
const authorize = (credential: string, tokenRequest: Request, tokenConfig: IntrospectionConfig) => {
  const requestWithToken = new Request(tokenRequest, {
    headers: { authorization: `Bearer ${credential}` },
  });
  return Effect.runPromise(Effect.either(authorizeRequest(requestWithToken, tokenConfig)));
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('authorizeRequest', () => {
  it('authenticates the introspection call and includes the resource and action', async () => {
    const fetchMock = mockResponse();
    vi.stubGlobal('fetch', fetchMock);

    await expect(authorize('opaque-token', request(), config())).resolves.toEqual(
      Either.right({ uid: 'admin-user-id' }),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      `${AM_URL}/oauth2/introspect`,
      expect.objectContaining({ method: 'POST', redirect: 'error' }),
    );
    const [, init] = fetchMock.mock.calls[0];
    expect(Object.fromEntries(new URLSearchParams(String(init?.body)))).toEqual({
      token: 'opaque-token',
      authorization_action: 'POST',
      authorization_resource: 'https://app.example/api/components/callbacks',
    });
    expect(init?.headers).toMatchObject({
      authorization: `Basic ${Buffer.from('component-resource-client:test-secret').toString(
        'base64',
      )}`,
      'content-type': 'application/x-www-form-urlencoded',
    });
  });

  it('accepts an AM-authorized token through the configured alpha client', async () => {
    vi.stubGlobal(
      'fetch',
      mockResponse({
        ...introspectionPayload(),
        realm: '/alpha',
        client_id: 'sdkPublicClient',
      }),
    );
    const result = await authorize(
      'token',
      request(),
      config({ realm: 'alpha', publicClientId: 'sdkPublicClient' }),
    );
    expect(result).toEqual(Either.right({ uid: 'admin-user-id' }));
  });

  it('supports AM user_id when sub is absent', async () => {
    const payload = introspectionPayload();
    vi.stubGlobal('fetch', mockResponse({ ...payload, sub: undefined, user_id: 'admin-user-id' }));
    const result = await authorize('token', request(), config());
    expect(result).toEqual(Either.right({ uid: 'admin-user-id' }));
  });

  it('rejects an inactive token', async () => {
    vi.stubGlobal('fetch', mockResponse({ active: false }));
    const result = await authorize('token', request(), config());
    expect(result).toMatchObject(
      Either.left({
        _tag: 'AuthUnauthenticatedError',
        message: 'AM rejected the access token',
      }),
    );
  });

  it.each([
    {
      name: 'a denial',
      decision: { access: false },
      reason: 'The access token does not permit this operation',
    },
    {
      name: 'no policy decision',
      decision: undefined,
      reason: 'AM returned no authorization_result for this client and resource',
    },
  ])('forbids a valid token with $name', async ({ decision, reason }) => {
    vi.stubGlobal(
      'fetch',
      mockResponse({ ...introspectionPayload(), authorization_result: decision }),
    );
    const result = await authorize('token', request(), config());
    expect(result).toMatchObject(
      Either.left({ _tag: 'AuthForbiddenError', message: reason, uid: 'admin-user-id' }),
    );
  });

  it('rejects a token issued to another client', async () => {
    vi.stubGlobal(
      'fetch',
      mockResponse({ ...introspectionPayload(), client_id: 'service-account' }),
    );
    const result = await authorize('token', request(), config());
    expect(result).toMatchObject(
      Either.left({
        _tag: 'AuthUnauthenticatedError',
        message: 'The token was not issued to the configured public client',
      }),
    );
  });

  it('rejects an active token without a realm', async () => {
    vi.stubGlobal('fetch', mockResponse({ ...introspectionPayload(), realm: undefined }));
    const result = await authorize('token', request(), config());
    expect(result).toMatchObject(
      Either.left({
        _tag: 'AuthUnauthenticatedError',
        message: 'The access token is not for the configured realm',
      }),
    );
  });

  it('rejects a non-root-realm token', async () => {
    vi.stubGlobal('fetch', mockResponse({ ...introspectionPayload(), realm: '/alpha' }));
    const result = await authorize('token', request(), config());
    expect(result).toMatchObject(
      Either.left({
        _tag: 'AuthUnauthenticatedError',
        message: 'The access token is not for the configured realm',
      }),
    );
  });

  it('rejects a token response without a subject', async () => {
    const payload = introspectionPayload();
    vi.stubGlobal('fetch', mockResponse({ ...payload, sub: undefined }));
    const result = await authorize('token', request(), config());
    expect(result).toMatchObject(
      Either.left({
        _tag: 'AuthUnauthenticatedError',
        message: 'The token carries no subject',
      }),
    );
  });

  it.each([401, 500])('reports AM introspection HTTP %s as unavailable', async (status) => {
    vi.stubGlobal('fetch', async () => Response.json({}, { status }));
    const result = await authorize('token', request(), config());
    expect(result).toMatchObject(Either.left({ _tag: 'AuthUnavailableError' }));
  });

  it.each([
    { name: 'a non-object response', payload: [] },
    { name: 'a missing active field', payload: { ...introspectionPayload(), active: undefined } },
    { name: 'a non-boolean active field', payload: { ...introspectionPayload(), active: 'true' } },
    { name: 'an empty subject', payload: { ...introspectionPayload(), sub: '' } },
    {
      name: 'a non-boolean access decision',
      payload: { ...introspectionPayload(), authorization_result: { access: 'yes' } },
    },
  ])('reports $name as unavailable', async ({ payload }) => {
    vi.stubGlobal('fetch', mockResponse(payload));
    const result = await authorize('token', request(), config());
    expect(result).toMatchObject(Either.left({ _tag: 'AuthUnavailableError' }));
  });

  it('reports an unreachable AM as unavailable', async () => {
    const cause = new TypeError('fetch failed');
    vi.stubGlobal('fetch', async () => {
      throw cause;
    });
    const result = await authorize('token', request(), config());
    expect(result).toMatchObject(Either.left({ _tag: 'AuthUnavailableError', cause }));
  });

  it('rejects missing resource-client configuration without calling AM', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const result = await authorize('token', request(), config({ clientSecret: '' }));
    expect(result).toMatchObject(
      Either.left({
        _tag: 'AuthUnavailableError',
        message: 'OAuth introspection is not configured',
      }),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
