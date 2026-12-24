/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Cookies } from '@sveltejs/kit';

const mockEnv = vi.hoisted(() => {
  const env = {} as Record<string, string | undefined>;
  // $server/constants throws at import time when these are missing
  env.FR_AM_URL = 'https://am.example.com/am';
  env.FR_AM_COOKIE_NAME = 'iPlanetDirectoryPro';
  env.FR_REALM_PATH = 'alpha';
  env.FR_AM_WELLKNOWN_URL =
    'https://am.example.com/am/oauth2/alpha/.well-known/openid-configuration';
  env.FR_OAUTH_PUBLIC_CLIENT = 'WebOAuthClient';
  return env;
});

vi.mock('$env/dynamic/private', () => ({ env: mockEnv }));
// $server/constants reads kit's build state on import
vi.mock('$app/environment', () => ({ building: false }));

const { fetchAmMock } = vi.hoisted(() => ({ fetchAmMock: vi.fn() }));
vi.mock('$server/sessions', () => ({
  fetchAm: fetchAmMock,
  getHttpCookie: (clientCookies: Cookies, name: string) => clientCookies.get(name),
  removeHttpCookie: (clientCookies: Cookies, name: string) =>
    clientCookies.delete(name, {
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      maxAge: 300,
      path: '/',
    }),
}));

import { load } from './+layout.server';

interface LoadOutcome {
  readonly thrown?: boolean;
  readonly status?: number;
  readonly message?: string;
  readonly location?: string;
}

const runLoad = async (authenticated = true, path = '/editor'): Promise<LoadOutcome> => {
  fetchAmMock.mockResolvedValue({
    kind: 'response',
    status: 200,
    ok: true,
    headers: new Headers(),
    body: JSON.stringify({
      issuer: 'https://am.example.com/oauth2',
      authorization_endpoint: 'https://am.example.com/authorize',
      token_endpoint: 'https://am.example.com/access_token',
    }),
  });
  try {
    await load({
      url: new URL(`https://app.test${path}`),
      cookies: {
        get: vi.fn().mockReturnValue(authenticated ? 'access-token' : undefined),
        set: vi.fn(),
        delete: vi.fn(),
      },
      fetch: vi.fn(),
    } as never);
    return {};
  } catch (cause) {
    return {
      thrown: true,
      status: (cause as { status?: number }).status,
      message: (cause as { body?: { message?: string } }).body?.message,
      location: (cause as { location?: string }).location,
    };
  }
};

afterEach(() => {
  delete process.env.COMPONENT_API_ENABLED;
});

describe('editor layout gate', () => {
  it('serves the editor config when the auth cookie exists', async () => {
    process.env.COMPONENT_API_ENABLED = 'true';
    const outcome = await runLoad();
    expect(outcome).toEqual({});
  });

  it('starts OAuth when the auth cookie is missing', async () => {
    process.env.COMPONENT_API_ENABLED = 'true';
    const outcome = await runLoad(false, '/editor/components/stage');

    expect(outcome.status).toBe(303);
    expect(new URL(outcome.location ?? '').origin).toBe('https://am.example.com');
    expect(new URL(outcome.location ?? '').pathname).toBe('/authorize');
  });

  it('does not restart OAuth for the callback route', async () => {
    process.env.COMPONENT_API_ENABLED = 'true';
    const outcome = await runLoad(false, '/editor/callback');

    expect(outcome).toEqual({});
  });

  it('throws 404 when the Component API is disabled', async () => {
    process.env.COMPONENT_API_ENABLED = 'false';
    const outcome = await runLoad();
    expect(outcome.status).toBe(404);
    expect(outcome.message).toBe('Not found');
  });

  it('throws 503 when enablement cannot be resolved', async () => {
    process.env.COMPONENT_API_ENABLED = 'not-a-boolean';
    const outcome = await runLoad();
    expect(outcome.status).toBe(503);
    expect(outcome.message).toBe('Component API is misconfigured');
  });
});
