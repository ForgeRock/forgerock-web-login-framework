/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import {
  buildAuthorizeParams,
  generateAndStoreAuthUrlValues,
  initWellknownQuery,
} from '@forgerock/sdk-oidc';
import { createChallenge } from '@forgerock/sdk-utilities';
import { error } from '@sveltejs/kit';
import * as Schema from 'effect/Schema';

import { fetchAm, getHttpCookie, removeHttpCookie } from '$server/sessions';
import { type AmOAuthTokenResponse, FALLBACK_TOKEN_MAX_AGE_SECONDS } from './oidc.schemas';
import {
  getStoredAuthUrlValues,
  parseTokenResponse,
  returnPath,
  validateValues,
} from './oidc.utilities';

import type { OauthTokens, OidcConfig } from '@forgerock/oidc-client/types';
import type { Cookies, RequestEvent } from '@sveltejs/kit';

import type { AmUpstream } from '$server/sessions';

type OAuthTokenResult = AmOAuthTokenResponse & {
  readonly return_to: string;
};

const ACCESS_COOKIE = 'editor_oauth_token';
const FLOW_COOKIE = 'editor_oauth_flow';
const FLOW_PATH = '/editor/callback';
const FLOW_MAX_AGE_SECONDS = 300;

export const createOidcClient = ({ cookies, url }: RequestEvent, config: OidcConfig) => ({
  authorize: {
    url: async (): Promise<string> => {
      const wellknown = await fetchWellknown(config);
      const [authorizeUrlOptions] = generateAndStoreAuthUrlValues({
        clientId: config.clientId,
        redirectUri: config.redirectUri,
        responseType: 'code',
        scope: config.scope ?? 'openid',
      });
      const challenge = await createChallenge(authorizeUrlOptions.verifier);
      const return_to = returnPath(`${url.pathname}${url.search}`);

      cookies.set(FLOW_COOKIE, JSON.stringify({ ...authorizeUrlOptions, return_to }), {
        httpOnly: true,
        sameSite: 'lax',
        secure: url.protocol === 'https:',
        maxAge: FLOW_MAX_AGE_SECONDS,
        path: FLOW_PATH,
      });

      const requestParams = buildAuthorizeParams({
        ...authorizeUrlOptions,
        challenge,
      });
      const authorizationUrl = new URL(wellknown.authorization_endpoint);
      authorizationUrl.search = requestParams.toString();
      return authorizationUrl.toString();
    },
  },
  token: {
    get: async (): Promise<Pick<OauthTokens, 'accessToken'> | undefined> => {
      const token = getHttpCookie(cookies, ACCESS_COOKIE);
      return token ? { accessToken: token } : undefined;
    },
    exchange: async (code: string, state: string): Promise<OAuthTokenResult> => {
      const storedString = cookies.get(FLOW_COOKIE);
      cookies.delete(FLOW_COOKIE, { path: FLOW_PATH });
      if (!code || !state || !storedString) {
        error(400, 'OAuth callback state is missing');
      }
      const storedValues = getStoredAuthUrlValues(storedString);
      if (!storedValues) {
        error(400, 'OAuth callback state is invalid');
      }
      const requestOptions = validateValues({ code, config, state, storedValues });
      if (!requestOptions) {
        error(400, 'OAuth callback state does not match');
      }

      const wellknown = await fetchWellknown(config);
      const body = new URLSearchParams({
        grant_type: 'authorization_code',
        code: requestOptions.code,
        client_id: requestOptions.config.clientId,
        redirect_uri: requestOptions.config.redirectUri,
      });
      body.append('code_verifier', requestOptions.verifier);
      const response = await fetchAm(wellknown.token_endpoint, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/x-www-form-urlencoded',
        },
        body,
      });
      const data = readJson(response, 'OAuth token exchange failed');
      const tokens = parseTokenResponse(data);
      if (!tokens) {
        error(502, 'OAuth token exchange returned no access token');
      }

      const expiresIn = Math.floor(tokens.expires_in);
      cookies.set(ACCESS_COOKIE, tokens.access_token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: url.protocol === 'https:',
        maxAge: expiresIn > 0 ? expiresIn : FALLBACK_TOKEN_MAX_AGE_SECONDS,
        path: '/',
      });
      return { ...tokens, return_to: returnPath(storedValues.return_to) };
    },
  },
});

export const requireAccessToken = (cookies: Cookies): string => {
  const token = getHttpCookie(cookies, ACCESS_COOKIE);
  if (!token) {
    error(401, 'Editor sign-in is required');
  }
  return token;
};

export const removeAccessToken = (cookies: Cookies): void => {
  removeHttpCookie(cookies, ACCESS_COOKIE);
};

const readJson = (response: AmUpstream, message: string): unknown => {
  if (response.kind === 'failure' || !response.ok) {
    error(502, message);
  }
  try {
    return Schema.decodeUnknownSync(Schema.parseJson())(response.body ?? '');
  } catch {
    error(502, message);
  }
};

const fetchWellknown = async (config: OidcConfig) => {
  const result = await initWellknownQuery(config.serverConfig.wellknown).applyQuery(
    async (request) => {
      const response = await fetchAm(request.url, {
        headers: request.headers,
      });
      return { data: readJson(response, 'OIDC discovery failed') };
    },
  );
  if ('error' in result) {
    error(502, 'OIDC discovery failed');
  }
  return result.data;
};
