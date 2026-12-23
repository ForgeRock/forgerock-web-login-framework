/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getComponentMock, clearCookieMock } = vi.hoisted(() => ({
  getComponentMock: vi.fn(),
  clearCookieMock: vi.fn(),
}));

vi.mock('$lib/server/custom-components/api/api', () => ({
  getComponent: getComponentMock,
}));
vi.mock('$lib/server/custom-components/runtime', async () => {
  const { empty } = await import('effect/Context');
  return { ComponentApiLive: empty() };
});
vi.mock('$lib/server/custom-components/oidc/oidc.effects', () => ({
  removeAccessToken: clearCookieMock,
  requireAccessToken: () => 'access-token',
}));

import { load } from './+page.server';

const record = {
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
};

const event = () =>
  ({
    params: { tab: 'stage', id: record.id },
    request: new Request(`https://app.test/editor/components/stage/${record.id}`),
    url: new URL(`https://app.test/editor/components/stage/${record.id}`),
    cookies: {},
  }) as never;

beforeEach(() => {
  vi.clearAllMocks();
});

describe('editor detail server load', () => {
  it('loads the record through the guarded handler using the cookie token', async () => {
    const { succeed } = await import('effect/Effect');
    getComponentMock.mockReturnValue(succeed(Response.json(record)));

    const result = await load(event());

    expect(result).toMatchObject({ type: 'stages', id: record.id, record });
    const request = getComponentMock.mock.calls[0]?.[0] as Request;
    expect(request.url).toBe(`https://app.test/api/components/stages/${record.id}`);
    expect(request.headers.get('authorization')).toBe('Bearer access-token');
  });

  it('clears an unauthorized cookie and redirects back to the detail page', async () => {
    const { succeed } = await import('effect/Effect');
    getComponentMock.mockReturnValue(succeed(Response.json({ error: 'expired' }, { status: 401 })));

    await expect(load(event())).rejects.toMatchObject({
      status: 303,
      location: `/editor/components/stage/${record.id}`,
    });
    expect(clearCookieMock).toHaveBeenCalledOnce();
  });
});
