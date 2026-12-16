/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getAccessToken } from './oauth.effects';

import type { OidcClient } from '@forgerock/oidc-client/types';

import type { OAuthCallback } from './oauth.effects';
import type { OidcClientConfig, OidcClientStore } from '$internal/oidc/oidc.store';

const config: OidcClientConfig = {
  clientId: 'test-client',
  redirectUri: 'https://app.test/callback',
  scope: 'openid profile',
  serverConfig: { wellknown: 'https://am.test/.well-known/openid-configuration' },
};

const tokenGet = vi.fn();
const tokenExchange = vi.fn();
const authorizeUrl = vi.fn();
const client = {
  subscribe: vi.fn(),
  authorize: { url: authorizeUrl, background: vi.fn() },
  token: { get: tokenGet, exchange: tokenExchange, revoke: vi.fn() },
  user: { info: vi.fn(), logout: vi.fn() },
};
const factoryClient = client as unknown as OidcClient;
const store = {
  ...factoryClient,
  getClient: vi.fn(() => Promise.resolve(factoryClient)),
} as unknown as OidcClientStore;

beforeEach(() => {
  vi.clearAllMocks();
  tokenGet.mockResolvedValue({ accessToken: 'cached-token', expiryTimestamp: Date.now() + 60_000 });
  tokenExchange.mockResolvedValue({ accessToken: 'callback-token' });
  authorizeUrl.mockResolvedValue('https://am.test/authorize');
  const location = new URL('https://app.test/editor/components/stage');
  Object.assign(location, { assign: vi.fn() });
  vi.stubGlobal('window', { location });
  vi.stubGlobal('sessionStorage', { setItem: vi.fn() });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('editor OAuth', () => {
  it('reuses the provided store for multiple token reads', async () => {
    await expect(getAccessToken({ store, config })).resolves.toBe('cached-token');
    await expect(getAccessToken({ store, config })).resolves.toBe('cached-token');

    expect(store.getClient).toHaveBeenCalledTimes(2);
    expect(tokenGet).toHaveBeenCalledTimes(2);
    expect(authorizeUrl).not.toHaveBeenCalled();
    expect(tokenExchange).not.toHaveBeenCalled();
  });

  it('starts authorization when the cached token is expired and preserves the return path', async () => {
    tokenGet.mockResolvedValue({ accessToken: 'expired-token', expiryTimestamp: Date.now() - 1 });

    void getAccessToken({ store, config });

    await vi.waitFor(() => expect(authorizeUrl).toHaveBeenCalled());
    expect(authorizeUrl).toHaveBeenCalledWith({
      clientId: config.clientId,
      redirectUri: config.redirectUri,
      scope: config.scope,
      responseType: 'code',
    });
    expect(sessionStorage.setItem).toHaveBeenCalledWith(
      'editor:return-to',
      '/editor/components/stage',
    );
    expect(window.location.assign).toHaveBeenCalledWith('https://am.test/authorize');
  });

  it('exchanges callback code and state for an access token', async () => {
    const callback: OAuthCallback = { code: 'authorization-code', state: 'expected-state' };

    await expect(getAccessToken({ store, config }, callback)).resolves.toBe('callback-token');

    expect(tokenExchange).toHaveBeenCalledWith(callback.code, callback.state);
    expect(tokenGet).not.toHaveBeenCalled();
  });

  it('rejects client initialization errors', async () => {
    vi.mocked(store.getClient).mockResolvedValue({
      error: 'Configuration failed',
      type: 'config_error',
    });

    await expect(getAccessToken({ store, config })).rejects.toThrow('Configuration failed');

    expect(authorizeUrl).not.toHaveBeenCalled();
  });
});
