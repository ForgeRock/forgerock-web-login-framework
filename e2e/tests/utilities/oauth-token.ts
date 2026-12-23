/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { createHash, randomBytes } from 'node:crypto';

import {
  AM_COOKIE_NAME,
  AM_REALM,
  AM_URL,
  componentsOauthScope,
  componentsPublicClientId,
  componentsRedirectUri,
} from '../../playwright.config';

const realm = process.env.FR_REALM_PATH ?? AM_REALM;
const normalizedRealm = realm.replace(/^o=/i, '').replace(/^\/+|\/+$/g, '');
const realmPath =
  normalizedRealm === '' || normalizedRealm.toLowerCase() === 'root'
    ? '/realms/root'
    : `/realms/root/realms/${encodeURIComponent(normalizedRealm)}`;

/** Obtains a user token through the configured public client and its registered callback. */
export const mintAccessToken = async (
  username: string | undefined,
  password: string | undefined,
): Promise<string> => {
  if (!username || !password) {
    throw new Error('An OAuth test username and password are required');
  }

  const authenticationResponse = await fetch(`${AM_URL}/json${realmPath}/authenticate`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'accept-api-version': 'protocol=1.0,resource=2.1',
      'x-openam-username': username,
      'x-openam-password': password,
    },
  });
  if (!authenticationResponse.ok) {
    throw new Error(`AM authentication failed with HTTP ${authenticationResponse.status}`);
  }
  const session = (await authenticationResponse.json()) as { tokenId?: string };
  if (!session.tokenId) {
    throw new Error('AM authentication returned no session token');
  }

  const verifier = randomBytes(32).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const state = randomBytes(16).toString('hex');
  const authorizationUrl = new URL(`${AM_URL}/oauth2${realmPath}/authorize`);
  authorizationUrl.search = new URLSearchParams({
    response_type: 'code',
    client_id: componentsPublicClientId,
    redirect_uri: componentsRedirectUri,
    scope: componentsOauthScope,
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  }).toString();

  // Keep the registered callback remote; only its authorization response is needed.
  const authorizationResponse = await fetch(authorizationUrl, {
    headers: { cookie: `${AM_COOKIE_NAME}=${session.tokenId}` },
    redirect: 'manual',
  });
  const location = authorizationResponse.headers.get('location');
  if (!location) {
    throw new Error(`OAuth authorization returned HTTP ${authorizationResponse.status}`);
  }
  const callback = new URL(location, authorizationUrl);
  const code = callback.searchParams.get('code');
  if (
    callback.href.split('?')[0] !== componentsRedirectUri ||
    !code ||
    callback.searchParams.get('state') !== state
  ) {
    throw new Error('OAuth authorization did not return a valid callback response');
  }

  const tokenResponse = await fetch(`${AM_URL}/oauth2${realmPath}/access_token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: componentsPublicClientId,
      redirect_uri: componentsRedirectUri,
      code,
      code_verifier: verifier,
    }),
  });
  if (!tokenResponse.ok) {
    throw new Error(`OAuth token exchange failed with HTTP ${tokenResponse.status}`);
  }
  const tokens = (await tokenResponse.json()) as { access_token?: string };
  if (!tokens.access_token) {
    throw new Error('OAuth token exchange returned no access token');
  }
  return tokens.access_token;
};
