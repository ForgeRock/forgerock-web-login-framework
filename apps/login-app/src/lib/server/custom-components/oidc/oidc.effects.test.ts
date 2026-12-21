/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createOidcClient } from './oidc.effects';

import type { OidcConfig } from '@forgerock/oidc-client/types';
import type { Cookies, RequestEvent } from '@sveltejs/kit';

import type { AmUpstreamResponse } from '$server/sessions';
const { fetchAmMock } = vi.hoisted(() => ({ fetchAmMock: vi.fn() }));
vi.mock('$server/sessions', () => ({
  fetchAm: fetchAmMock,
  getHttpCookie: (clientCookies: Cookies, name: string) => clientCookies.get(name),
  removeHttpCookie: (clientCookies: Cookies, name: string) =>
    clientCookies.delete(name, {
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      maxAge: 300,
      path: '/',
    }),
}));

const upstreamResponse = (
  body: unknown,
  options: { ok: boolean; status: number } = { ok: true, status: 200 },
): AmUpstreamResponse => ({
  kind: 'response',
  ...options,
  headers: new Headers(),
  body: JSON.stringify(body),
});

const discovery = (): AmUpstreamResponse =>
  upstreamResponse({
    issuer: 'https://am.test/oauth2',
    authorization_endpoint: 'https://am.test/authorize',
    token_endpoint: 'https://am.test/access_token',
  });

const config: OidcConfig = {
  clientId: 'public-client',
  redirectUri: 'https://app.test/editor/callback',
  scope: 'openid profile',
  serverConfig: { wellknown: 'https://am.test/.well-known/openid-configuration' },
};

const cookies = {
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
};

const makeEvent = (url: string): RequestEvent =>
  ({
    cookies: cookies as unknown as Cookies,
    fetch: vi.fn(),
    url: new URL(url),
  }) as unknown as RequestEvent;

beforeEach(() => {
  vi.clearAllMocks();
});

describe('server OIDC client', () => {
  it('retrieves a cached access token through token.get()', async () => {
    cookies.get.mockReturnValue('access-token');
    const client = createOidcClient(makeEvent('https://app.test/editor/components/stage'), config);

    await expect(client.token.get()).resolves.toEqual({ accessToken: 'access-token' });
    expect(fetchAmMock).not.toHaveBeenCalled();
  });

  it('returns undefined from token.get() when no access token is stored', async () => {
    cookies.get.mockReturnValue(undefined);
    const client = createOidcClient(makeEvent('https://app.test/editor/components/stage'), config);

    await expect(client.token.get()).resolves.toBeUndefined();
    expect(fetchAmMock).not.toHaveBeenCalled();
  });
  it('creates an authorization URL with S256 PKCE and stores the authorization options', async () => {
    fetchAmMock.mockResolvedValue(discovery());
    const client = createOidcClient(
      makeEvent('https://app.test/editor/components/stage?view=all'),
      config,
    );

    const authorizationUrl = new URL(await client.authorize.url());
    const storedCookie = cookies.set.mock.calls[0];
    const storedValues = JSON.parse(storedCookie?.[1] as string) as {
      state: string;
      verifier: string;
      return_to: string;
    };

    expect(authorizationUrl.origin + authorizationUrl.pathname).toBe('https://am.test/authorize');
    expect(authorizationUrl.searchParams.get('response_type')).toBe('code');
    expect(authorizationUrl.searchParams.get('client_id')).toBe('public-client');
    expect(authorizationUrl.searchParams.get('redirect_uri')).toBe(config.redirectUri);
    expect(authorizationUrl.searchParams.get('scope')).toBe('openid profile');
    expect(authorizationUrl.searchParams.get('state')).toBe(storedValues.state);
    expect(authorizationUrl.searchParams.get('code_challenge_method')).toBe('S256');
    expect(authorizationUrl.searchParams.get('code_challenge')).toBe(
      createHash('sha256').update(storedValues.verifier).digest('base64url'),
    );
    expect(storedValues.return_to).toBe('/editor/components/stage?view=all');
    expect(storedCookie?.[0]).toBe('editor_oauth_flow');
    expect(storedCookie?.[2]).toMatchObject({
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      maxAge: 300,
      path: '/editor/callback',
    });
  });

  it('exchanges code and verifier, stores only the access token, and returns the editor path', async () => {
    const storedValues = {
      state: 'expected-state',
      verifier: 'test-verifier',
      return_to: '/editor/components/callback/record-1',
    };
    cookies.get.mockReturnValue(JSON.stringify(storedValues));
    fetchAmMock
      .mockResolvedValueOnce(discovery())
      .mockResolvedValueOnce(upstreamResponse({ access_token: 'access-token', expires_in: 3600 }));
    const client = createOidcClient(
      makeEvent('https://app.test/editor/callback?code=auth-code&state=expected-state'),
      config,
    );

    const result = await client.token.exchange('auth-code', 'expected-state');

    expect(result).toEqual({
      access_token: 'access-token',
      expires_in: 3600,
      return_to: '/editor/components/callback/record-1',
    });
    expect(cookies.delete).toHaveBeenCalledWith('editor_oauth_flow', {
      path: '/editor/callback',
    });
    expect(cookies.set).toHaveBeenCalledWith('editor_oauth_token', 'access-token', {
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      maxAge: 3600,
      path: '/',
    });
    const tokenRequest = fetchAmMock.mock.calls[1]?.[1] as RequestInit;
    const body = tokenRequest.body as URLSearchParams;
    expect(body.get('grant_type')).toBe('authorization_code');
    expect(body.get('code')).toBe('auth-code');
    expect(body.get('code_verifier')).toBe('test-verifier');
    expect(body.get('client_id')).toBe('public-client');
    expect(body.get('redirect_uri')).toBe(config.redirectUri);
    expect(body.has('refresh_token')).toBe(false);
    expect(body.has('id_token')).toBe(false);
  });

  it('rejects mismatched state without calling AM', async () => {
    cookies.get.mockReturnValue(
      JSON.stringify({ state: 'expected-state', verifier: 'test-verifier', return_to: '/editor' }),
    );
    const client = createOidcClient(makeEvent('https://app.test/editor/callback'), config);

    await expect(client.token.exchange('auth-code', 'wrong-state')).rejects.toMatchObject({
      status: 400,
    });
    expect(fetchAmMock).not.toHaveBeenCalled();
    expect(cookies.set).not.toHaveBeenCalled();
    expect(cookies.delete).toHaveBeenCalledWith('editor_oauth_flow', {
      path: '/editor/callback',
    });
  });

  it('rejects a missing callback code without calling AM', async () => {
    const client = createOidcClient(makeEvent('https://app.test/editor/callback'), config);

    await expect(client.token.exchange('', 'expected-state')).rejects.toMatchObject({
      status: 400,
    });
    expect(fetchAmMock).not.toHaveBeenCalled();
  });

  it('rejects a non-object flow cookie without calling AM', async () => {
    cookies.get.mockReturnValue('null');
    const client = createOidcClient(makeEvent('https://app.test/editor/callback'), config);

    await expect(client.token.exchange('auth-code', 'expected-state')).rejects.toMatchObject({
      status: 400,
    });
    expect(fetchAmMock).not.toHaveBeenCalled();
  });

  it('fails without an auth cookie when token exchange fails', async () => {
    cookies.get.mockReturnValue(
      JSON.stringify({
        state: 'expected-state',
        verifier: 'test-verifier',
        return_to: '/editor',
      }),
    );
    fetchAmMock
      .mockResolvedValueOnce(discovery())
      .mockResolvedValueOnce(upstreamResponse({ error: 'denied' }, { ok: false, status: 400 }));
    const client = createOidcClient(makeEvent('https://app.test/editor/callback'), config);

    await expect(client.token.exchange('auth-code', 'expected-state')).rejects.toMatchObject({
      status: 502,
    });
    expect(cookies.set).not.toHaveBeenCalled();
  });

  it('uses a local fallback when the flow return destination is external', async () => {
    cookies.get.mockReturnValue(
      JSON.stringify({
        state: 'expected-state',
        verifier: 'test-verifier',
        return_to: 'https://attacker.example/phish',
      }),
    );
    fetchAmMock
      .mockResolvedValueOnce(discovery())
      .mockResolvedValueOnce(upstreamResponse({ access_token: 'access-token', expires_in: 3600 }));
    const client = createOidcClient(makeEvent('https://app.test/editor/callback'), config);

    const result = await client.token.exchange('auth-code', 'expected-state');
    expect(result.return_to).toBe('/editor/components/stage');
  });
});
