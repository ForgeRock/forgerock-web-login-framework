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
import { Buffer } from 'node:buffer';

import { type AmUpstreamResponse, fetchAm } from '$server/sessions';
import {
  AuthForbiddenError,
  AuthUnauthenticatedError,
  AuthUnavailableError,
  type ComponentAuthError,
} from './auth.errors';
import {
  authorizationContext,
  extractBearerToken,
  introspectionUrl,
  isExpectedRealm,
} from './auth.utilities';

import type {
  AuthUser,
  IntrospectionConfig,
  IntrospectionResponse,
  IntrospectionWithSubject,
} from './auth.interfaces';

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
          Effect.filterOrElse(
            (result) => result.active === true,
            () => new AuthUnauthenticatedError({ message: 'AM rejected the access token' }),
          ),
          Effect.filterOrElse(
            (result) => isExpectedRealm(result.realm, config.realm),
            () =>
              new AuthUnauthenticatedError({
                message: 'The access token is not for the configured realm',
              }),
          ),
          Effect.filterOrElse(
            (result) => result.client_id === config.publicClientId,
            () =>
              new AuthUnauthenticatedError({
                message: 'The token was not issued to the configured public client',
              }),
          ),
          Effect.filterOrElse(
            (result): result is IntrospectionWithSubject => {
              const subject = result.sub ?? result.user_id;
              return typeof subject === 'string' && subject !== '';
            },
            () => new AuthUnauthenticatedError({ message: 'The token carries no subject' }),
          ),
          Effect.filterOrElse(
            (result) => result.authorization_result !== undefined,
            (result) =>
              new AuthForbiddenError({
                message: 'AM returned no authorization_result for this client and resource',
                uid: result.sub ?? result.user_id,
              }),
          ),
          Effect.filterOrElse(
            ({ authorization_result: decision }) =>
              typeof decision === 'object' &&
              decision !== null &&
              'access' in decision &&
              decision.access === true,
            (result) =>
              new AuthForbiddenError({
                message: 'The access token does not permit this operation',
                uid: result.sub ?? result.user_id,
              }),
          ),
          Effect.map((result) => ({ uid: result.sub ?? result.user_id })),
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
): Effect.Effect<IntrospectionResponse, AuthUnavailableError> =>
  Effect.succeed(config).pipe(
    Effect.filterOrElse(
      (config) =>
        config.amUrl !== '' &&
        config.realm !== '' &&
        config.publicClientId !== '' &&
        config.clientId !== '' &&
        config.clientSecret !== '',
      () => new AuthUnavailableError({ message: 'OAuth introspection is not configured' }),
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
    Effect.filterOrElse(
      (response): response is AmUpstreamResponse => response.kind === 'response',
      (response) =>
        new AuthUnavailableError({ message: response.error.message, cause: response.error }),
    ),
    Effect.filterOrElse(
      (response) => response.ok,
      (response) =>
        new AuthUnavailableError({ message: `AM introspection returned ${response.status}` }),
    ),
    Effect.tryMap({
      try: (response) => JSON.parse(response.body ?? '') as unknown,
      catch: (error) =>
        new AuthUnavailableError({
          message: error instanceof Error ? error.message : String(error),
        }),
    }),
    Effect.filterOrElse(
      (payload): payload is IntrospectionResponse =>
        typeof payload === 'object' && payload !== null && !Array.isArray(payload),
      () => new AuthUnavailableError({ message: 'AM introspection returned invalid JSON' }),
    ),
  );
