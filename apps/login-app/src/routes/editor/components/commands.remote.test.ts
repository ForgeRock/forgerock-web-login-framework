/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { succeed } from 'effect/Effect';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createComponent } from '$lib/server/custom-components/api/api';
import { createRecord } from './commands.remote';

const { getRequestEventMock, getCookieMock } = vi.hoisted(() => ({
  getRequestEventMock: vi.fn(),
  getCookieMock: vi.fn(),
}));
vi.mock('$app/server', () => ({
  // Svelte's remote-module loader checks this marker on every command.
  command: (_schema: unknown, handler: (...args: never[]) => unknown) =>
    Object.assign(handler, { __: { type: 'command' } }),
  getRequestEvent: getRequestEventMock,
}));
vi.mock('$lib/server/custom-components/api/api', () => ({
  createComponent: vi.fn(),
  deleteComponent: vi.fn(),
  getComponent: vi.fn(),
  listComponents: vi.fn(),
  publishComponent: vi.fn(),
  updateComponent: vi.fn(),
}));
vi.mock('$lib/server/custom-components/runtime', async () => {
  const { empty } = await import('effect/Context');
  return { ComponentApiLive: empty() };
});

const createInput = {
  type: 'stages' as const,
  src: '<p>source</p>',
  meta: {
    name: 'example',
    displayName: 'Example',
    publish: false,
    fromComponent: '',
    fromJson: '',
  },
};

const record = {
  id: '123e4567-e89b-42d3-a456-426614174000',
  src: '<p>source</p>',
  meta: {
    ...createInput.meta,
    createdDate: '2026-01-01T00:00:00.000Z',
    modifiedDate: '2026-01-01T00:00:00.000Z',
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  getCookieMock.mockReturnValue('access-token');
  getRequestEventMock.mockReturnValue({
    request: new Request('https://app.test/_app/remote/example', {
      headers: { 'content-length': '99' },
    }),
    url: new URL('https://app.test/editor/components/stage'),
    cookies: { get: getCookieMock },
  });
});

describe('editor commands', () => {
  it('invokes the create handler with the canonical resource and cookie token', async () => {
    vi.mocked(createComponent).mockReturnValue(succeed(Response.json(record)));

    await expect(createRecord(createInput)).resolves.toEqual(record);

    const request = vi.mocked(createComponent).mock.calls[0]?.[0];
    expect(createComponent).toHaveBeenCalledTimes(1);
    expect(request?.url).toBe('https://app.test/api/components/stages');
    expect(request?.method).toBe('POST');
    expect(request?.headers.get('authorization')).toBe('Bearer access-token');
    expect(request?.headers.get('content-length')).toBeNull();
  });

  it('replaces the RPC envelope with the Component API JSON body', async () => {
    vi.mocked(createComponent).mockReturnValue(succeed(Response.json(record)));

    await createRecord(createInput);

    const request = vi.mocked(createComponent).mock.calls[0]?.[0];
    await expect(request?.json()).resolves.toEqual({
      src: '<p>source</p>',
      meta: {
        name: 'example',
        displayName: 'Example',
        publish: false,
        fromComponent: '',
        fromJson: '',
      },
    });
  });

  it('preserves the existing API error response text', async () => {
    vi.mocked(createComponent).mockReturnValue(
      succeed(Response.json({ error: 'AM returned no authorization result' }, { status: 403 })),
    );

    await expect(createRecord(createInput)).rejects.toMatchObject({
      status: 403,
      body: { message: '{"error":"AM returned no authorization result"}' },
    });
  });

  it('rejects the command without invoking a handler when the cookie is missing', async () => {
    getCookieMock.mockReturnValue(undefined);

    await expect(createRecord(createInput)).rejects.toMatchObject({ status: 401 });
    expect(createComponent).not.toHaveBeenCalled();
  });
});
