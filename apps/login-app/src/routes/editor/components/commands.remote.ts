/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

/**
 * All editor operations use commands so the OAuth token stays in a POST body,
 * not a query URL. Each command invokes the Component API handler in-process.
 */

import { error } from '@sveltejs/kit';
import { Effect, Schema } from 'effect';

import { command, getRequestEvent } from '$app/server';
import {
  createComponent,
  deleteComponent,
  getComponent,
  listComponents,
  publishComponent,
  updateComponent,
} from '$lib/server/custom-components/api/api';
import { ComponentRecordSchema } from '$lib/server/custom-components/api/api.schemas';
import { ComponentApiLive } from '$lib/server/custom-components/runtime';

import type {
  ComponentMetaSchema,
  ComponentType,
} from '$lib/server/custom-components/api/api.schemas';

export type ComponentRecord = typeof ComponentRecordSchema.Type;
export type ClientComponentMeta = typeof ComponentMetaSchema.Type;

type TokenInput = { readonly token: string };

export const listRecords = command(
  'unchecked',
  async (input: TokenInput & { type: ComponentType }): Promise<readonly ComponentRecord[]> => {
    const response = await Effect.runPromise(
      Effect.provide(
        listComponents(handlerRequest('GET', `/${input.type}`, input.token), input.type),
        ComponentApiLive,
      ),
    );
    if (response.status === 404) {
      return [];
    }
    return decodeResponse(response, Schema.Array(ComponentRecordSchema));
  },
);

export const getRecord = command(
  'unchecked',
  async (
    input: TokenInput & { type: ComponentType; id: string },
  ): Promise<ComponentRecord | null> => {
    const response = await Effect.runPromise(
      Effect.provide(
        getComponent(
          handlerRequest('GET', `/${input.type}/${input.id}`, input.token),
          input.type,
          input.id,
        ),
        ComponentApiLive,
      ),
    );
    if (response.status === 404) {
      return null;
    }
    return decodeResponse(response, ComponentRecordSchema);
  },
);

export const createRecord = command(
  'unchecked',
  async (
    input: TokenInput & { type: ComponentType; src: string; meta: ClientComponentMeta },
  ): Promise<ComponentRecord> => {
    const response = await Effect.runPromise(
      Effect.provide(
        createComponent(
          handlerRequest('POST', `/${input.type}`, input.token, {
            src: input.src,
            meta: input.meta,
          }),
          input.type,
        ),
        ComponentApiLive,
      ),
    );
    return decodeResponse(response, ComponentRecordSchema);
  },
);

export const updateRecord = command(
  'unchecked',
  async (
    input: TokenInput & {
      type: ComponentType;
      id: string;
      src: string;
      meta: ComponentRecord['meta'];
    },
  ): Promise<ComponentRecord> => {
    const { createdDate: _createdDate, modifiedDate: _modifiedDate, ...clientMeta } = input.meta;
    const response = await Effect.runPromise(
      Effect.provide(
        updateComponent(
          handlerRequest('PUT', `/${input.type}/${input.id}`, input.token, {
            src: input.src,
            meta: clientMeta,
          }),
          input.type,
          input.id,
        ),
        ComponentApiLive,
      ),
    );
    return decodeResponse(response, ComponentRecordSchema);
  },
);

export const deleteRecord = command(
  'unchecked',
  async (input: TokenInput & { type: ComponentType; id: string }): Promise<null> => {
    const response = await Effect.runPromise(
      Effect.provide(
        deleteComponent(
          handlerRequest('DELETE', `/${input.type}/${input.id}`, input.token),
          input.type,
          input.id,
        ),
        ComponentApiLive,
      ),
    );
    return decodeResponse(response, Schema.Null);
  },
);

export const publishBundle = command(
  'unchecked',
  async (input: TokenInput & { code: string }): Promise<null> => {
    const response = await Effect.runPromise(
      Effect.provide(
        publishComponent(handlerRequest('POST', '/publish', input.token, { code: input.code })),
        ComponentApiLive,
      ),
    );
    return decodeResponse(response, Schema.Null);
  },
);

const decodeResponse = async <A, I>(
  response: Response,
  schema: Schema.Schema<A, I>,
): Promise<A> => {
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

/**   path = '/stages', token = <OAuth token>  →  in-memory Request('…/api/components/stages', Bearer token); no HTTP is sent. */
const handlerRequest = (
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  token: string,
  body?: unknown,
): Request => {
  const event = getRequestEvent();
  const headers = new Headers(event.request.headers);
  headers.delete('content-length');
  headers.set('authorization', `Bearer ${token}`);
  return new Request(new URL(`/api/components${path}`, event.url), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
};
