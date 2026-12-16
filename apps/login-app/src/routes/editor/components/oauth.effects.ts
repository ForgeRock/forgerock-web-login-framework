/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import type { OidcClientConfig, OidcClientStore } from '$internal/oidc/oidc.store';

export type OAuthCallback = Readonly<{ code: string; state: string }>;

export interface EditorOAuthContext {
  readonly store: OidcClientStore;
  readonly config: OidcClientConfig;
}

export const getAccessToken = async (
  { store, config }: EditorOAuthContext,
  callback?: OAuthCallback,
): Promise<string> => {
  const client = await store.getClient();
  if ('error' in client) {
    throw new Error(client.error);
  }

  if (callback) {
    const tokens = await client.token.exchange(callback.code, callback.state);
    if (!('accessToken' in tokens)) {
      throw new Error(JSON.stringify(tokens));
    }
    return tokens.accessToken;
  }

  const tokens = await client.token.get({});
  if (
    'accessToken' in tokens &&
    (tokens.expiryTimestamp === undefined || tokens.expiryTimestamp > Date.now())
  ) {
    return tokens.accessToken;
  }

  const redirectUrl = await client.authorize.url({
    clientId: config.clientId,
    redirectUri: config.redirectUri,
    scope: config.scope ?? 'openid',
    responseType: 'code',
  });
  if (typeof redirectUrl !== 'string') {
    throw new Error(JSON.stringify(redirectUrl));
  }
  sessionStorage.setItem('editor:return-to', window.location.pathname + window.location.search);
  window.location.assign(redirectUrl);
  // The callback page resumes this flow after navigation.
  return new Promise<string>(() => {});
};
