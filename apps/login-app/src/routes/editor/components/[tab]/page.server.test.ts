/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { beforeEach, describe, expect, it, vi } from 'vitest';

const { listComponentsMock, clearCookieMock } = vi.hoisted(() => ({
  listComponentsMock: vi.fn(),
  clearCookieMock: vi.fn(),
}));

vi.mock('$lib/server/custom-components/api/api', () => ({
  listComponents: listComponentsMock,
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
    params: { tab: 'stage' },
    request: new Request('https://app.test/editor/components/stage'),
    url: new URL('https://app.test/editor/components/stage'),
    cookies: {},
  }) as never;

beforeEach(() => {
  vi.clearAllMocks();
});

describe('editor list server load', () => {
  it('loads records through the guarded handler using the cookie token', async () => {
    const { succeed } = await import('effect/Effect');
    listComponentsMock.mockReturnValue(succeed(Response.json([record])));

    const result = await load(event());
    if (!result) {
      throw new Error('Expected list page data');
    }

    expect(result.failed).toBe(false);
    expect(result.entries).toEqual([{ type: 'stages', record }]);
    const request = listComponentsMock.mock.calls[0]?.[0] as Request;
    expect(request.url).toBe('https://app.test/api/components/stages');
    expect(request.headers.get('authorization')).toBe('Bearer access-token');
  });

  it('clears an unauthorized cookie and redirects back to the list', async () => {
    const { succeed } = await import('effect/Effect');
    listComponentsMock.mockReturnValue(
      succeed(Response.json({ error: 'expired' }, { status: 401 })),
    );

    await expect(load(event())).rejects.toMatchObject({
      status: 303,
      location: '/editor/components/stage',
    });
    expect(clearCookieMock).toHaveBeenCalledOnce();
  });

  it('does not restart OAuth for an AM authorization denial', async () => {
    const { succeed } = await import('effect/Effect');
    listComponentsMock.mockReturnValue(
      succeed(Response.json({ error: 'denied' }, { status: 403 })),
    );

    await expect(load(event())).rejects.toMatchObject({ status: 403 });
    expect(clearCookieMock).not.toHaveBeenCalled();
  });
});
