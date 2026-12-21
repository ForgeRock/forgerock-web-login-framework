/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms of the MIT license. See the LICENSE file for details.
 *
 * */

import { Context, Effect, Layer } from 'effect';

import { introspectionConfig } from './auth.config';
import { authorizeRequest } from './auth.effects';

import type { Effect as EffectResult } from 'effect/Effect';

import type { ComponentAuthError } from './auth.errors';

/** The token subject authenticated and authorized by AM. */
export interface AuthUser {
  readonly uid: string;
}

/** The Component API authentication service. */
export interface AuthService {
  readonly authorize: (request: Request) => EffectResult<AuthUser, ComponentAuthError>;
}

export const Auth = Context.GenericTag<AuthService>('Auth');

/** Component API requests require an AM-authorized Bearer token; cookies are ignored. */
export const AuthLive = (): Layer.Layer<AuthService, never, never> =>
  Layer.effect(
    Auth,
    Effect.map(introspectionConfig, (config) => ({
      authorize: (request) => authorizeRequest(request, config),
    })),
  );
