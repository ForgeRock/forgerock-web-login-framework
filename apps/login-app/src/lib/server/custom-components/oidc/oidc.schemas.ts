/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import * as Schema from 'effect/Schema';

export const FALLBACK_TOKEN_MAX_AGE_SECONDS = 300;

export const StoredOAuthFlowSchema = Schema.Struct({
  state: Schema.String,
  verifier: Schema.String,
  return_to: Schema.String,
});

export type StoredOAuthFlow = typeof StoredOAuthFlowSchema.Type;

export const AmOAuthTokenResponseSchema = Schema.Struct({
  access_token: Schema.NonEmptyString,
  expires_in: Schema.optionalWith(Schema.Finite, {
    default: () => FALLBACK_TOKEN_MAX_AGE_SECONDS,
  }),
});

export type AmOAuthTokenResponse = typeof AmOAuthTokenResponseSchema.Type;
