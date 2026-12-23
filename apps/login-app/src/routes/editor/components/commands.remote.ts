/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

/** Each command invokes the Component API handler in-process using the server-readable OAuth cookie. */

import { error } from '@sveltejs/kit';
import { Effect, Schema } from 'effect';

import { command, getRequestEvent } from '$app/server';
import {
  createComponent,
  deleteComponent,
  publishComponent,
  updateComponent,
} from '$lib/server/custom-components/api/api';
import { ComponentRecordSchema } from '$lib/server/custom-components/api/api.schemas';
import { requireAccessToken } from '$lib/server/custom-components/oidc/oidc.effects';
import { ComponentApiLive } from '$lib/server/custom-components/runtime';

import type {
  ComponentMetaSchema,
  ComponentType,
} from '$lib/server/custom-components/api/api.schemas';
import type { AuthService } from '$lib/server/custom-components/auth/auth';
import type { ComponentLogger } from '$lib/server/custom-components/log';
import type { PublishService } from '$lib/server/custom-components/publish/publish';
import type { ComponentStoreApi } from '$lib/server/custom-components/store/store';

export type ComponentRecord = typeof ComponentRecordSchema.Type;
export type ClientComponentMeta = typeof ComponentMetaSchema.Type;

type HandlerServices = ComponentStoreApi | AuthService | PublishService | ComponentLogger;

/** handler = a Component API Effect, schema = the response schema → decoded result. */
const run = async <Value, Encoded>(
  handler: Effect.Effect<Response, never, HandlerServices>,
  schema: Schema.Schema<Value, Encoded>,
): Promise<Value> => {
  const response = await Effect.runPromise(Effect.provide(handler, ComponentApiLive));
  return decodeResponse(response, schema);
};

export const createRecord = command(
  'unchecked',
  async (input: {
    type: ComponentType;
    src: string;
    meta: ClientComponentMeta;
  }): Promise<ComponentRecord> =>
    run(
      createComponent(
        handlerRequest('POST', `/${input.type}`, { src: input.src, meta: input.meta }),
        input.type,
      ),
      ComponentRecordSchema,
    ),
);

export const updateRecord = command(
  'unchecked',
  async (input: {
    type: ComponentType;
    id: string;
    src: string;
    meta: ComponentRecord['meta'];
  }): Promise<ComponentRecord> => {
    const { createdDate: _createdDate, modifiedDate: _modifiedDate, ...clientMeta } = input.meta;
    return run(
      updateComponent(
        handlerRequest('PUT', `/${input.type}/${input.id}`, {
          src: input.src,
          meta: clientMeta,
        }),
        input.type,
        input.id,
      ),
      ComponentRecordSchema,
    );
  },
);

export const deleteRecord = command(
  'unchecked',
  async (input: { type: ComponentType; id: string }): Promise<null> =>
    run(
      deleteComponent(handlerRequest('DELETE', `/${input.type}/${input.id}`), input.type, input.id),
      Schema.Null,
    ),
);

export const publishBundle = command(
  'unchecked',
  async (code: string): Promise<null> =>
    run(publishComponent(handlerRequest('POST', '/publish', { code })), Schema.Null),
);

/** schema = ComponentRecordSchema, response = <200> with a record body → validated record. */
const decodeResponse = async <Value, Encoded>(
  response: Response,
  schema: Schema.Schema<Value, Encoded>,
): Promise<Value> => {
  const text = await response.text();
  if (!response.ok) {
    error(response.status, text || 'Component API request failed');
  }
  try {
    return Schema.decodeUnknownSync(schema)(text === '' ? null : JSON.parse(text));
  } catch {
    error(500, 'Unexpected response from the Component API');
  }
};

/** path = '/stages', method = 'POST' → canonical Request with cookie token as Bearer; no HTTP is sent. */
const handlerRequest = (
  method: 'POST' | 'PUT' | 'DELETE',
  path: string,
  body?: unknown,
): Request => {
  const event = getRequestEvent();
  const token = requireAccessToken(event.cookies);
  const headers = new Headers(event.request.headers);
  // The command envelope's length does not describe this reconstructed body.
  headers.delete('content-length');
  headers.set('authorization', `Bearer ${token}`);
  return new Request(new URL(`/api/components${path}`, event.url), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
};
