/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { Data } from 'effect';

/** No credential, or a token rejected by AM. */
export class AuthUnauthenticatedError extends Data.TaggedError('AuthUnauthenticatedError')<{
  readonly message: string;
}> {}

/** A valid token that does not authorize the requested operation. */
export class AuthForbiddenError extends Data.TaggedError('AuthForbiddenError')<{
  readonly message: string;
  readonly uid?: string;
}> {}

/** AM could not validate the token or its introspection endpoint could not be reached. */
export class AuthUnavailableError extends Data.TaggedError('AuthUnavailableError')<{
  readonly message: string;
  readonly cause?: unknown;
}> {}

export type ComponentAuthError =
  | AuthUnauthenticatedError
  | AuthForbiddenError
  | AuthUnavailableError;
