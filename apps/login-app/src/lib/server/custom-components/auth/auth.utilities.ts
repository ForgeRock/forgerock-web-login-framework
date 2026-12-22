/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { Option } from 'effect';
import * as Schema from 'effect/Schema';

import { normalizeRealm, resolveOAuthRealmPath } from '$server/realm/realm.utilities';
import { BearerAuthorizationHeaderSchema } from './auth.schemas';

/**
 *   request = new Request('https://host/api/components/callbacks?fields=id', { method: 'post' })
 *   → returns { resource: 'https://host/api/components/callbacks', action: 'POST' }
 */
export const authorizationContext = (request: Request) => {
  const resource = new URL(request.url);
  return {
    resource: `${resource.origin}${resource.pathname.replace(/\/+$/, '') || '/'}`,
    action: request.method.toUpperCase(),
  };
};

export const isExpectedRealm = (realm: string | undefined, expectedRealm: string): boolean =>
  realm !== undefined && normalizeRealm(realm) === normalizeRealm(expectedRealm);

/** Extracts the OAuth access token; cookies and non-Bearer Authorization headers are ignored. */
export const extractBearerToken = (request: Request): Option.Option<string> =>
  Schema.decodeUnknownOption(BearerAuthorizationHeaderSchema)(
    request.headers.get('authorization'),
  ).pipe(Option.map(([, credential]) => credential));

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
