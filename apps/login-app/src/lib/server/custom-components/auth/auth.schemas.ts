/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import * as Schema from 'effect/Schema';

export const IntrospectionConfigSchema = Schema.Struct({
  amUrl: Schema.NonEmptyString,
  realm: Schema.NonEmptyString,
  publicClientId: Schema.NonEmptyString,
  clientId: Schema.NonEmptyString,
  clientSecret: Schema.NonEmptyString,
});

export type IntrospectionConfig = typeof IntrospectionConfigSchema.Type;

export const BearerAuthorizationHeaderSchema = Schema.TemplateLiteralParser(
  'Bearer ',
  Schema.NonEmptyTrimmedString,
);

const AmIntrospectionResponseSchema = Schema.Struct({
  active: Schema.Boolean,
  realm: Schema.optional(Schema.String),
  client_id: Schema.optional(Schema.String),
  sub: Schema.optional(Schema.String),
  user_id: Schema.optional(Schema.String),
  authorization_result: Schema.optional(Schema.Struct({ access: Schema.optional(Schema.Boolean) })),
});

/**
 *   AM response with sub or user_id = 'admin-user-id'
 *   → decoded response with uid = 'admin-user-id'
 */
export const NormalizedIntrospectionResultSchema = Schema.transform(
  AmIntrospectionResponseSchema,
  Schema.Struct({
    active: Schema.Boolean,
    realm: Schema.optional(Schema.String),
    client_id: Schema.optional(Schema.String),
    uid: Schema.optional(Schema.NonEmptyString),
    authorization_result: Schema.optional(
      Schema.Struct({ access: Schema.optional(Schema.Boolean) }),
    ),
  }),
  {
    strict: true,
    decode: ({ sub, user_id, ...response }) => ({ ...response, uid: sub ?? user_id }),
    encode: ({ uid, ...response }) => ({ ...response, sub: uid }),
  },
);

export type NormalizedIntrospectionResult = typeof NormalizedIntrospectionResultSchema.Type;
