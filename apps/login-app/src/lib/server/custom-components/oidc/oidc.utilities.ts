/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import * as Either from 'effect/Either';
import * as Schema from 'effect/Schema';

import { AmOAuthTokenResponseSchema, StoredOAuthFlowSchema } from './oidc.schemas';

import type { TokenRequestOptions } from '@forgerock/oidc-client/types';

import type { AmOAuthTokenResponse, StoredOAuthFlow } from './oidc.schemas';

export const DEFAULT_RETURN_TO = '/editor/components/stage';

/** storedString = '{"state":"s","verifier":"v","return_to":"/editor"}' → parsed values; invalid cookie → undefined. */
export const getStoredAuthUrlValues = (storedString: string): StoredOAuthFlow | undefined =>
  Schema.decodeUnknownEither(Schema.parseJson(StoredOAuthFlowSchema))(storedString).pipe(
    Either.getOrUndefined,
  );

/** state = 's' → { code, config, verifier }; mismatched state → undefined. */
export const validateValues = ({
  code,
  config,
  state,
  storedValues,
}: Pick<TokenRequestOptions, 'code' | 'config'> & {
  state: string;
  storedValues: StoredOAuthFlow | undefined;
}): Required<Pick<TokenRequestOptions, 'code' | 'config' | 'verifier'>> | undefined => {
  if (!storedValues || storedValues.state !== state) {
    return undefined;
  }
  return { code, config, verifier: storedValues.verifier };
};

/** payload = { access_token, expires_in } → same fields with a finite expiry, or undefined if invalid. */
export const parseTokenResponse = (payload: unknown): AmOAuthTokenResponse | undefined =>
  Schema.decodeUnknownEither(AmOAuthTokenResponseSchema)(payload).pipe(Either.getOrUndefined);

/** value = '/editor/components/stage?view=all' → same local path; external URL → DEFAULT_RETURN_TO */
export const returnPath = (value: string): string => {
  try {
    const target = new URL(value, 'https://editor.invalid');
    if (
      target.origin !== 'https://editor.invalid' ||
      (target.pathname !== '/editor' && !target.pathname.startsWith('/editor/'))
    ) {
      return DEFAULT_RETURN_TO;
    }
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return DEFAULT_RETURN_TO;
  }
};
