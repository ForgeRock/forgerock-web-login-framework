/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { Config, Effect } from 'effect';

import { env } from '$env/dynamic/private';
import { AM_DOMAIN_PATH } from '$server/constants';

import type { IntrospectionConfig } from './auth.schemas';
import type { OidcClientConfig } from '$internal/oidc/oidc.store';

const optionalString = (name: string): Config.Config<string> =>
  Config.string(name).pipe(Config.withDefault(''));

export const introspectionConfig: Effect.Effect<IntrospectionConfig> = Effect.all({
  realm: optionalString('FR_REALM_PATH'),
  publicClientId: optionalString('FR_OAUTH_PUBLIC_CLIENT'),
  clientId: optionalString('FR_OAUTH_CONFIDENTIAL_CLIENT'),
  clientSecret: optionalString('FR_OAUTH_CONFIDENTIAL_CLIENT_SECRET'),
}).pipe(
  Effect.map((config) => ({
    amUrl: AM_DOMAIN_PATH,
    ...config,
  })),
  // Missing credentials must not prevent unrelated login routes from starting.
  Effect.orElseSucceed(() => ({
    amUrl: AM_DOMAIN_PATH,
    realm: '',
    publicClientId: '',
    clientId: '',
    clientSecret: '',
  })),
);

/**
 *   origin = 'https://app.example'
 *   → returns { ..., redirectUri: 'https://app.example/editor/callback' }, without confidential fields
 */
export const publicOAuthConfig = (origin: string): Effect.Effect<OidcClientConfig> =>
  Effect.map(introspectionConfig, ({ publicClientId }) => ({
    clientId: publicClientId,
    redirectUri: `${origin}/editor/callback`,
    scope: env.FR_OAUTH_SCOPE ?? 'openid',
    serverConfig: { wellknown: env.FR_AM_WELLKNOWN_URL ?? '' },
  }));
