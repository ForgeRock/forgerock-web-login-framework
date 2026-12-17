/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

/** The token subject authenticated and authorized by AM. */
export interface AuthUser {
  readonly uid: string;
}

export interface IntrospectionConfig {
  readonly amUrl: string;
  readonly realm: string;
  readonly publicClientId: string;
  readonly clientId: string;
  readonly clientSecret: string;
}

export interface IntrospectionResponse {
  readonly active?: unknown;
  readonly client_id?: unknown;
  readonly sub?: unknown;
  readonly user_id?: unknown;
  readonly realm?: unknown;
  readonly authorization_result?: unknown;
}

export type IntrospectionWithSubject = IntrospectionResponse &
  ({ readonly sub: string } | { readonly sub?: null | undefined; readonly user_id: string });

export interface AuthorizationContext {
  readonly resource: string;
  readonly action: string;
}
