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

import { createComponent, listComponents } from '$lib/server/custom-components/api/api';
import { createRecord, listRecords } from './commands.remote';

const { getRequestEventMock } = vi.hoisted(() => ({ getRequestEventMock: vi.fn() }));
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

beforeEach(() => {
  vi.clearAllMocks();
  getRequestEventMock.mockReturnValue({
    request: new Request('https://app.test/_app/remote/example', {
      headers: { 'content-length': '99' },
    }),
    url: new URL('https://app.test/editor/components/stage'),
  });
});

describe('editor commands', () => {
  it('invokes the list handler with the canonical resource and supplied OAuth token', async () => {
    vi.mocked(listComponents).mockReturnValue(succeed(Response.json([])));

    await expect(listRecords({ type: 'stages', token: 'access-token' })).resolves.toEqual([]);

    const request = vi.mocked(listComponents).mock.calls[0]?.[0];
    expect(listComponents).toHaveBeenCalledTimes(1);
    expect(request?.url).toBe('https://app.test/api/components/stages');
    expect(request?.method).toBe('GET');
    expect(request?.headers.get('authorization')).toBe('Bearer access-token');
    expect(request?.headers.get('content-length')).toBeNull();
    expect(request?.body).toBeNull();
  });

  it('replaces the RPC envelope with the Component API JSON body', async () => {
    vi.mocked(createComponent).mockReturnValue(
      succeed(
        Response.json({
          id: '123e4567-e89b-42d3-a456-426614174000',
          src: '<p>source</p>',
          meta: {
            name: 'example',
            displayName: 'Example',
            publish: false,
            fromComponent: '',
            fromJson: '',
            createdDate: '2026-01-01T00:00:00.000Z',
            modifiedDate: '2026-01-01T00:00:00.000Z',
          },
        }),
      ),
    );

    await createRecord({
      type: 'stages',
      token: 'access-token',
      src: '<p>source</p>',
      meta: {
        name: 'example',
        displayName: 'Example',
        publish: false,
        fromComponent: '',
        fromJson: '',
      },
    });

    const request = vi.mocked(createComponent).mock.calls[0]?.[0];
    expect(request?.url).toBe('https://app.test/api/components/stages');
    expect(request?.method).toBe('POST');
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
    vi.mocked(listComponents).mockReturnValue(
      succeed(Response.json({ error: 'AM returned no authorization result' }, { status: 403 })),
    );

    await expect(listRecords({ type: 'stages', token: 'access-token' })).rejects.toMatchObject({
      status: 403,
      body: { message: '{"error":"AM returned no authorization result"}' },
    });
  });
});
