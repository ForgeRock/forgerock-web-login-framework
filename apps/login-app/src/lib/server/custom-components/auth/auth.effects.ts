/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import * as Effect from 'effect/Effect';
import * as Option from 'effect/Option';
import * as Schema from 'effect/Schema';
import { Buffer } from 'node:buffer';

import { type AmUpstreamResponse, fetchAm } from '$server/sessions';
import {
  AuthForbiddenError,
  AuthUnauthenticatedError,
  AuthUnavailableError,
  type ComponentAuthError,
} from './auth.errors';
import { IntrospectionConfigSchema, NormalizedIntrospectionResultSchema } from './auth.schemas';
import {
  authorizationContext,
  extractBearerToken,
  introspectionUrl,
  isExpectedRealm,
} from './auth.utilities';

import type { AuthUser } from './auth.interfaces';
import type { IntrospectionConfig, NormalizedIntrospectionResult } from './auth.schemas';

/**
 *   request = a Component API request with an OAuth Bearer token
 *   → AM authenticates the token and authorizes the requested action on its resource
 */
export const authorizeRequest = (
  request: Request,
  config: IntrospectionConfig,
): Effect.Effect<AuthUser, ComponentAuthError> =>
  extractBearerToken(request).pipe(
    Option.match({
      onNone: () =>
        Effect.fail(new AuthUnauthenticatedError({ message: 'An OAuth access token is required' })),
      onSome: (credential) =>
        introspectAccessToken(credential, request, config).pipe(
          Effect.filterOrFail(
            (result) => result.active,
            () => new AuthUnauthenticatedError({ message: 'AM rejected the access token' }),
          ),
          Effect.filterOrFail(
            (result) => isExpectedRealm(result.realm, config.realm),
            () =>
              new AuthUnauthenticatedError({
                message: 'The access token is not for the configured realm',
              }),
          ),
          Effect.filterOrFail(
            (result) => result.client_id === config.publicClientId,
            () =>
              new AuthUnauthenticatedError({
                message: 'The token was not issued to the configured public client',
              }),
          ),
          Effect.filterOrFail(
            (result): result is NormalizedIntrospectionResult & { readonly uid: string } =>
              result.uid !== undefined,
            () => new AuthUnauthenticatedError({ message: 'The token carries no subject' }),
          ),
          Effect.filterOrFail(
            (result) => result.authorization_result !== undefined,
            (result) =>
              new AuthForbiddenError({
                message: 'AM returned no authorization_result for this client and resource',
                uid: result.uid,
              }),
          ),
          Effect.filterOrFail(
            (result) => result.authorization_result?.access === true,
            (result) =>
              new AuthForbiddenError({
                message: 'The access token does not permit this operation',
                uid: result.uid,
              }),
          ),
          Effect.map((result) => ({ uid: result.uid })),
        ),
    }),
  );

/**
 *   credential = the caller's access token, request = the incoming API request
 *   → Effect that yields AM's token validation and resource/action authorization result
 */
const introspectAccessToken = (
  credential: string,
  request: Request,
  config: IntrospectionConfig,
): Effect.Effect<NormalizedIntrospectionResult, AuthUnavailableError> =>
  Schema.decodeUnknown(IntrospectionConfigSchema)(config).pipe(
    Effect.catchTag(
      'ParseError',
      (cause) =>
        new AuthUnavailableError({ message: 'OAuth introspection is not configured', cause }),
    ),
    Effect.flatMap((config) =>
      Effect.promise(() => {
        /** OAuth Basic credentials are individually form-urlencoded, as AM expects. */
        const encode = (value: string) =>
          new URLSearchParams({ value }).toString().slice('value='.length);
        const basicCredentials = Buffer.from(
          `${encode(config.clientId)}:${encode(config.clientSecret)}`,
          'utf8',
        ).toString('base64');
        const { action, resource } = authorizationContext(request);
        return fetchAm(introspectionUrl(config.amUrl, config.realm), {
          method: 'POST',
          headers: {
            accept: 'application/json',
            authorization: `Basic ${basicCredentials}`,
            'content-type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            token: credential,
            authorization_action: action,
            authorization_resource: resource,
          }),
          redirect: 'error',
        });
      }),
    ),
    Effect.filterOrFail(
      (response): response is AmUpstreamResponse => response.kind === 'response',
      (response) =>
        new AuthUnavailableError({ message: response.error.message, cause: response.error }),
    ),
    Effect.filterOrFail(
      (response) => response.ok,
      (response) =>
        new AuthUnavailableError({ message: `AM introspection returned ${response.status}` }),
    ),
    Effect.flatMap((response) =>
      Schema.decodeUnknown(Schema.parseJson(NormalizedIntrospectionResultSchema))(
        response.body ?? '',
      ).pipe(
        Effect.catchTag(
          'ParseError',
          (cause) =>
            new AuthUnavailableError({
              message: 'AM introspection returned an invalid response',
              cause,
            }),
        ),
      ),
    ),
  );
