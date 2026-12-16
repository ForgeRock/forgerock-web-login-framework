/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { Option } from 'effect';

import { normalizeRealm, resolveOAuthRealmPath } from '$server/realm/realm.utilities';
import { type TokenId, tokenIdSchema } from '$server/schemas';

import type { AuthorizationContext } from './auth.interfaces';

/**
 *   request = new Request('https://host/api/components/callbacks?fields=id', { method: 'post' })
 *   → returns { resource: 'https://host/api/components/callbacks', action: 'POST' }
 */
export const authorizationContext = (request: Request): AuthorizationContext => {
  const resource = new URL(request.url);
  return {
    resource: `${resource.origin}${resource.pathname.replace(/\/+$/, '') || '/'}`,
    action: request.method.toUpperCase(),
  };
};

export const isExpectedRealm = (realm: unknown, expectedRealm: string): boolean =>
  typeof realm === 'string' && normalizeRealm(realm) === normalizeRealm(expectedRealm);

/** Extracts the OAuth access token; cookies and non-Bearer Authorization headers are ignored. */
export const extractBearerToken = (request: Request): Option.Option<TokenId> => {
  const authorization = request.headers.get('authorization');
  if (authorization === null || !authorization.startsWith('Bearer ')) {
    return Option.none();
  }
  const parsed = tokenIdSchema.safeParse(authorization.slice('Bearer '.length).trim());
  return parsed.success ? Option.some(parsed.data) : Option.none();
};

/**
 *   amUrl = 'https://tenant.forgeblocks.com/am', realm = 'alpha'
 *   → returns 'https://tenant.forgeblocks.com/am/oauth2/realms/root/realms/alpha/introspect'
 */
export const introspectionUrl = (amUrl: string, realm: string): string => {
  const baseUrl = amUrl.replace(/\/+$/, '');
  return normalizeRealm(realm) === 'root'
    ? `${baseUrl}/oauth2/introspect`
    : `${baseUrl}${resolveOAuthRealmPath(realm)}/introspect`;
};
