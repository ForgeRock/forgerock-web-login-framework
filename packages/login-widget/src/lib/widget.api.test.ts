/**
 *
 * Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { WidgetConfigOptions } from './interfaces';

const journeyTerminateMock = vi.fn().mockResolvedValue(undefined);
const oidcMock = vi.fn();
const journeyMock = vi.fn();

vi.mock(
  '@forgerock/oidc-client',
  async (importOriginal: () => Promise<Record<string, unknown>>) => {
    const actual = await importOriginal();
    return {
      ...actual,
      oidc: oidcMock,
    };
  },
);

vi.mock(
  '@forgerock/journey-client',
  async (importOriginal: () => Promise<Record<string, unknown>>) => {
    const actual = await importOriginal();
    return {
      ...actual,
      journey: journeyMock,
    };
  },
);

async function importSubject() {
  const { widgetApiFactory } = await import('./widget.api');
  const { componentApi } = await import('./_utilities/component.utilities');
  return widgetApiFactory(componentApi());
}

const validServerConfig = { wellknown: 'https://example.com/.well-known/openid-configuration' };

const validOidcClient = {
  clientId: 'WebOAuthClient',
  redirectUri: 'https://example.com/callback',
  scope: 'openid profile',
};

function makeOidcClient({
  logout = async () => ({ sessionResponse: null }),
  tokenGet = async () => ({ accessToken: 'fake-token' }),
}: {
  logout?: () => Promise<unknown>;
  tokenGet?: () => Promise<unknown>;
} = {}) {
  return {
    authorize: { url: () => {}, background: () => {} },
    token: { exchange: () => {}, get: tokenGet, revoke: () => {} },
    user: { info: async () => ({}), logout },
  };
}

function readStore<T>(store: { subscribe: (run: (value: T) => void) => () => void }): T {
  let captured!: T;
  store.subscribe((value) => {
    captured = value;
  })();
  return captured;
}

describe('widgetApiFactory', () => {
  beforeEach(() => {
    vi.resetModules();
    journeyTerminateMock.mockClear();
    oidcMock.mockReset();
    // Default: a never-resolving promise so eager oidc() init calls don't throw.
    oidcMock.mockReturnValue(new Promise(() => {}));
    journeyMock.mockReset();
    journeyMock.mockResolvedValue({
      start: vi.fn(),
      next: vi.fn(),
      resume: vi.fn(),
      redirect: vi.fn(),
      terminate: journeyTerminateMock,
    });
  });

  describe('public API surface (2.0.0)', () => {
    it('does not expose the removed `request` API', async () => {
      const api = await importSubject();
      expect('request' in api).toBe(false);
    });

    it('exposes the expected top-level API members', async () => {
      const api = await importSubject();
      expect(Object.keys(api).sort()).toEqual(
        ['component', 'configure', 'getStores', 'journey', 'protect', 'user'].sort(),
      );
    });
  });

  describe('configure() with oidcClient', () => {
    it('accepts an oidcClient config and enables journey() when wellknown is also set', async () => {
      oidcMock.mockResolvedValueOnce(makeOidcClient());
      const api = await importSubject();
      await api.configure({ serverConfig: validServerConfig, oidcClient: validOidcClient });
      expect(() => api.journey()).not.toThrow();
    });

    it('resolves only after the OIDC client is constructed', async () => {
      oidcMock.mockResolvedValueOnce(makeOidcClient());
      const api = await importSubject();
      await api.configure({ serverConfig: validServerConfig, oidcClient: validOidcClient });

      // configure() awaited getClient(), so the client store is already populated
      // and a token fetch resolves rather than reporting "not ready".
      const event = await api.user.tokens().get();
      expect(event.successful).toBe(true);
    });

    it('rejects when the OIDC client fails to construct', async () => {
      oidcMock.mockRejectedValueOnce(new Error('wellknown fetch failed'));
      const api = await importSubject();

      await expect(
        api.configure({ serverConfig: validServerConfig, oidcClient: validOidcClient }),
      ).rejects.toThrow(/wellknown fetch failed/);
    });
  });

  describe('configure() — style is validated', () => {
    // style.store's initialize() safeParses near the end of configure() — after client
    // construction — and on failure resets the store to fallbacks rather than throwing.
    it('ignores an invalid style config and keeps the rest of configure() working', async () => {
      oidcMock.mockResolvedValueOnce(makeOidcClient());
      const api = await importSubject();

      await expect(
        api.configure({
          serverConfig: validServerConfig,
          oidcClient: validOidcClient,
          style: { callbacks: { TextOutputCallback: [{ type: 4, display: 'visible' }] } },
        } as unknown as { serverConfig: { wellknown: string } }),
      ).resolves.toBeUndefined();
    });

    it('accepts a valid textOutput hide rule', async () => {
      oidcMock.mockResolvedValueOnce(makeOidcClient());
      const api = await importSubject();

      await expect(
        api.configure({
          serverConfig: validServerConfig,
          oidcClient: validOidcClient,
          style: { callbacks: { TextOutputCallback: [{ type: '4', display: 'hidden' }] } },
        }),
      ).resolves.toBeUndefined();
    });
  });

  describe('configure() — logger and middleware fan out to both clients', () => {
    it('forwards the top-level logger level to each client as the `logger` param', async () => {
      oidcMock.mockResolvedValueOnce(makeOidcClient());
      const api = await importSubject();
      await api.configure({
        serverConfig: validServerConfig,
        oidcClient: validOidcClient,
        logger: { level: 'debug' },
      });

      expect(journeyMock).toHaveBeenCalledWith(
        expect.objectContaining({ logger: { level: 'debug' } }),
      );
      expect(oidcMock).toHaveBeenCalledWith(
        expect.objectContaining({ logger: { level: 'debug' } }),
      );
    });

    it('forwards a custom logger sink to both clients alongside the level', async () => {
      oidcMock.mockResolvedValueOnce(makeOidcClient());
      const custom = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };
      const api = await importSubject();
      await api.configure({
        serverConfig: validServerConfig,
        oidcClient: validOidcClient,
        logger: { level: 'info', custom },
      });

      expect(journeyMock).toHaveBeenCalledWith(
        expect.objectContaining({ logger: { level: 'info', custom } }),
      );
      expect(oidcMock).toHaveBeenCalledWith(
        expect.objectContaining({ logger: { level: 'info', custom } }),
      );
    });

    it('rejects a logger with a custom sink but no level before constructing any client', async () => {
      const custom = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };
      const api = await importSubject();

      await expect(
        api.configure({
          serverConfig: validServerConfig,
          oidcClient: validOidcClient,
          logger: { custom },
        } as unknown as { serverConfig: { wellknown: string } }),
      ).rejects.toThrow();

      expect(journeyMock).not.toHaveBeenCalled();
      expect(oidcMock).not.toHaveBeenCalled();
    });

    it('forwards top-level middleware to both clients as requestMiddleware', async () => {
      oidcMock.mockResolvedValueOnce(makeOidcClient());
      const middleware = [vi.fn()];
      const api = await importSubject();
      await api.configure({
        serverConfig: validServerConfig,
        oidcClient: validOidcClient,
        middleware,
      });

      expect(journeyMock).toHaveBeenCalledWith(
        expect.objectContaining({ requestMiddleware: middleware }),
      );
      expect(oidcMock).toHaveBeenCalledWith(
        expect.objectContaining({ requestMiddleware: middleware }),
      );
    });

    it('omits the `logger` param from both clients when no logger is set', async () => {
      oidcMock.mockResolvedValueOnce(makeOidcClient());
      const api = await importSubject();
      await api.configure({ serverConfig: validServerConfig, oidcClient: validOidcClient });

      expect(journeyMock).toHaveBeenCalledWith(
        expect.not.objectContaining({ logger: expect.anything() }),
      );
      expect(oidcMock).toHaveBeenCalledWith(
        expect.not.objectContaining({ logger: expect.anything() }),
      );
    });

    // IIFE/plain-JS callers bypass the TS types, so the zod parse is the only guard.
    it('rejects an invalid logger.level before constructing any client', async () => {
      const api = await importSubject();

      await expect(
        api.configure({
          serverConfig: validServerConfig,
          oidcClient: validOidcClient,
          logger: { level: 'verbose' },
        } as unknown as { serverConfig: { wellknown: string } }),
      ).rejects.toThrow();

      expect(journeyMock).not.toHaveBeenCalled();
      expect(oidcMock).not.toHaveBeenCalled();
    });

    it('rejects middleware that is not an array of functions before constructing any client', async () => {
      const api = await importSubject();

      await expect(
        api.configure({
          serverConfig: validServerConfig,
          oidcClient: validOidcClient,
          middleware: ['not-a-fn'],
        } as unknown as { serverConfig: { wellknown: string } }),
      ).rejects.toThrow();

      expect(journeyMock).not.toHaveBeenCalled();
      expect(oidcMock).not.toHaveBeenCalled();
    });
  });

  describe('configure() — OIDC authorize passthrough options', () => {
    it('bridges flat loginHint/acrValues/query onto the silent token.get authorizeOptions', async () => {
      const tokenGet = vi.fn().mockResolvedValue({ accessToken: 'fake-token' });
      oidcMock.mockResolvedValueOnce(makeOidcClient({ tokenGet }));
      const api = await importSubject();
      await api.configure({
        serverConfig: validServerConfig,
        oidcClient: {
          ...validOidcClient,
          loginHint: 'jane.doe',
          acrValues: 'urn:acr:2fa',
          query: { customParam: 'value' },
        },
      });

      await api.user.tokens().get();

      expect(tokenGet).toHaveBeenCalledWith(
        expect.objectContaining({
          authorizeOptions: expect.objectContaining({
            loginHint: 'jane.doe',
            acrValues: 'urn:acr:2fa',
            query: { customParam: 'value' },
          }),
        }),
      );
    });

    it('always sets authorizeOptions from oidcClient when oidcClient is present', async () => {
      const tokenGet = vi.fn().mockResolvedValue({ accessToken: 'fake-token' });
      oidcMock.mockResolvedValueOnce(makeOidcClient({ tokenGet }));
      const api = await importSubject();
      await api.configure({ serverConfig: validServerConfig, oidcClient: validOidcClient });

      await api.user.tokens().get();

      expect(tokenGet.mock.calls[0][0]).toMatchObject({
        authorizeOptions: {
          clientId: validOidcClient.clientId,
          redirectUri: validOidcClient.redirectUri,
          scope: validOidcClient.scope,
        },
      });
    });
  });

  describe('configure() — serverConfig is required', () => {
    it('passes baseUrl and realmPath to journey-client', async () => {
      const api = await importSubject();
      const serverConfig = { baseUrl: 'https://example.com/am' };

      await api.configure({ serverConfig, realmPath: 'alpha' });

      expect(journeyMock).toHaveBeenCalledWith({
        config: { serverConfig, realmPath: 'alpha' },
        requestMiddleware: undefined,
      });
    });

    it('rejects baseUrl-only config with oidcClient before constructing any client', async () => {
      const api = await importSubject();

      await expect(
        api.configure({
          serverConfig: { baseUrl: 'https://example.com/am' },
          oidcClient: validOidcClient,
        }),
      ).rejects.toThrow('serverConfig.wellknown is required when `oidcClient` is configured');

      expect(journeyMock).not.toHaveBeenCalled();
      expect(oidcMock).not.toHaveBeenCalled();
    });

    it('uses only wellknown for OIDC when baseUrl and wellknown are both configured', async () => {
      oidcMock.mockResolvedValueOnce(makeOidcClient());
      const api = await importSubject();

      await api.configure({
        serverConfig: {
          baseUrl: 'https://example.com/am',
          wellknown: validServerConfig.wellknown,
        },
        oidcClient: validOidcClient,
      });

      expect(oidcMock).toHaveBeenCalledWith({
        config: { ...validOidcClient, serverConfig: validServerConfig },
        requestMiddleware: undefined,
      });
    });

    it('rejects when serverConfig.wellknown is missing', async () => {
      const api = await importSubject();

      await expect(
        // Untyped (IIFE) callers can omit serverConfig; the guard must still fire.
        api.configure({ oidcClient: validOidcClient } as unknown as {
          serverConfig: { wellknown: string };
        }),
      ).rejects.toThrow(/serverConfig|wellknown|expected object/i);
    });

    it('rejects a malformed serverConfig.wellknown before constructing any client', async () => {
      const api = await importSubject();

      await expect(
        api.configure({ serverConfig: { wellknown: 'not-a-url' }, oidcClient: validOidcClient }),
      ).rejects.toThrow(/wellknown/i);

      expect(journeyMock).not.toHaveBeenCalled();
      expect(oidcMock).not.toHaveBeenCalled();
    });
  });

  describe('configure() — journeyRestart.fallbackJourney', () => {
    // Resolve the same store instance as the test subject after vi.resetModules().
    async function importFallbackJourneyStore() {
      return (await import('$journey/journey.store')).fallbackJourneyStore;
    }

    it('stores the configured journey for the restart fallback', async () => {
      const api = await importSubject();
      const fallbackJourneyStore = await importFallbackJourneyStore();

      await api.configure({
        serverConfig: validServerConfig,
        journeyRestart: { fallbackJourney: 'Login' },
      });

      const { get } = await import('svelte/store');
      expect(get(fallbackJourneyStore)).toBe('Login');
    });

    it('clears a previously configured default on reconfigure without one', async () => {
      const api = await importSubject();
      const fallbackJourneyStore = await importFallbackJourneyStore();

      await api.configure({
        serverConfig: validServerConfig,
        journeyRestart: { fallbackJourney: 'Login' },
      });
      await api.configure({ serverConfig: validServerConfig });

      const { get } = await import('svelte/store');
      expect(get(fallbackJourneyStore)).toBeUndefined();
    });

    it('leaves the store undefined when fallbackJourney is not configured', async () => {
      const api = await importSubject();
      const fallbackJourneyStore = await importFallbackJourneyStore();

      await api.configure({ serverConfig: validServerConfig });

      const { get } = await import('svelte/store');
      expect(get(fallbackJourneyStore)).toBeUndefined();
    });

    it('keeps existing custom journey link mappings', async () => {
      const api = await importSubject();
      const journeys = {
        login: {
          journey: 'Passwordless',
          match: ['?journey=Passwordless'],
        },
      } satisfies WidgetConfigOptions['journeys'];

      await api.configure({
        serverConfig: validServerConfig,
        journeyRestart: { fallbackJourney: 'Login', autoRestart: false },
        journeys,
      });

      const { configuredJourneysStore } = await import('$journey/config.store');
      const { get: getStore } = await import('svelte/store');
      expect(getStore(configuredJourneysStore).map((item) => item.key)).toEqual([
        'forgotPassword',
        'forgotUsername',
        'login',
        'register',
      ]);
    });
  });

  describe('configure() — journeyRestart.autoRestart', () => {
    // Resolve the same store instance as the test subject after vi.resetModules().
    async function importAutoRestartStore() {
      return (await import('$journey/journey.store')).autoRestartStore;
    }

    it('stores the configured flag for the restart gate', async () => {
      const api = await importSubject();
      const autoRestartStore = await importAutoRestartStore();

      await api.configure({
        serverConfig: validServerConfig,
        journeyRestart: { autoRestart: false },
      });

      const { get } = await import('svelte/store');
      expect(get(autoRestartStore)).toBe(false);
    });

    it('defaults to true when autoRestart is not configured', async () => {
      const api = await importSubject();
      const autoRestartStore = await importAutoRestartStore();

      await api.configure({ serverConfig: validServerConfig });

      const { get } = await import('svelte/store');
      expect(get(autoRestartStore)).toBe(true);
    });

    it('resets to the default on reconfigure without one', async () => {
      const api = await importSubject();
      const autoRestartStore = await importAutoRestartStore();

      await api.configure({
        serverConfig: validServerConfig,
        journeyRestart: { autoRestart: false },
      });
      await api.configure({ serverConfig: validServerConfig });

      const { get } = await import('svelte/store');
      expect(get(autoRestartStore)).toBe(true);
    });

    it('keeps previous restart options when reconfiguration is rejected', async () => {
      const api = await importSubject();
      const fallbackJourneyStore = (await import('$journey/journey.store')).fallbackJourneyStore;
      const autoRestartStore = await importAutoRestartStore();

      await api.configure({
        serverConfig: validServerConfig,
        journeyRestart: { fallbackJourney: 'OldTree', autoRestart: false },
      });

      await expect(
        api.configure({
          serverConfig: validServerConfig,
          journeyRestart: { fallbackJourney: 'NewTree', autoRestart: true },
          journeys: { login: { match: ['invalid'] } },
        }),
      ).rejects.toThrow(/HREF string/);

      const { get } = await import('svelte/store');
      expect(get(fallbackJourneyStore)).toBe('OldTree');
      expect(get(autoRestartStore)).toBe(false);
    });
  });

  describe('user.logout()', () => {
    const initialStoreState = {
      completed: false,
      error: null,
      loading: false,
      successful: false,
      response: null,
    };

    it('resets all stores to initial state after a successful logout', async () => {
      oidcMock.mockResolvedValueOnce(makeOidcClient());
      const api = await importSubject();
      // await configure() guarantees the OIDC client is constructed before logout.
      await api.configure({ serverConfig: validServerConfig, oidcClient: validOidcClient });
      const { oauthStore, userStore, journeyStore } = api.getStores();

      await api.user.logout();

      expect(readStore(oauthStore)).toMatchObject(initialStoreState);
      expect(readStore(userStore)).toMatchObject(initialStoreState);
      expect(readStore(journeyStore)).toMatchObject({
        ...initialStoreState,
        metadata: null,
        step: null,
      });
    });

    it('resets all stores to initial state even when both server calls fail (and re-throws)', async () => {
      journeyTerminateMock.mockRejectedValueOnce(new Error('terminate failed'));
      oidcMock.mockResolvedValueOnce(
        makeOidcClient({
          logout: async () => {
            throw new Error('oidc failed');
          },
        }),
      );
      const api = await importSubject();
      await api.configure({ serverConfig: validServerConfig, oidcClient: validOidcClient });
      const { oauthStore, userStore, journeyStore } = api.getStores();

      await expect(api.user.logout()).rejects.toThrow('terminate failed');

      expect(readStore(oauthStore)).toMatchObject(initialStoreState);
      expect(readStore(userStore)).toMatchObject(initialStoreState);
      expect(readStore(journeyStore)).toMatchObject({
        ...initialStoreState,
        metadata: null,
        step: null,
      });
    });
  });

  describe('user.tokens() / user.info() — { get, subscribe } contract', () => {
    // Guards the 020fdb9 regression: tokens()/info() dropped their `get()` method
    // (returning subscribe-only), which broke the sample app's `user.tokens().get()`
    // hydration/route-validation calls with "get is not a function". The readiness-
    // gate and fetch behaviours are covered at the store level (oauth.store.test.ts /
    // user.store.test.ts) and end-to-end (reload-auth-persistence.spec.js).
    it('tokens() and info() expose both get and subscribe', async () => {
      oidcMock.mockResolvedValueOnce(makeOidcClient());
      const api = await importSubject();
      await api.configure({ serverConfig: validServerConfig, oidcClient: validOidcClient });

      const tokensApi = api.user.tokens();
      const infoApi = api.user.info();
      expect(typeof tokensApi.get).toBe('function');
      expect(typeof tokensApi.subscribe).toBe('function');
      expect(typeof infoApi.get).toBe('function');
      expect(typeof infoApi.subscribe).toBe('function');
    });

    it('tokens().get() and info().get() return a promise', async () => {
      oidcMock.mockResolvedValueOnce(makeOidcClient());
      const api = await importSubject();
      await api.configure({ serverConfig: validServerConfig, oidcClient: validOidcClient });

      // Swallow settlement — this asserts the call shape, not the fetch result.
      const tokensGet = api.user.tokens().get();
      const infoGet = api.user.info().get();
      expect(tokensGet).toBeInstanceOf(Promise);
      expect(infoGet).toBeInstanceOf(Promise);
      await Promise.allSettled([tokensGet, infoGet]);
    });

    // Regression: a repeated get() runs against an already-completed store. Reading
    // that store's value must not crash on Svelte's synchronous subscribe emission
    // (a TDZ "Cannot access 'unsubscribe' before initialization"). Such a crash
    // rejected get(), and the sample app's route guard turned that into a logout.
    it('a repeated get() on an already-completed store settles without crashing', async () => {
      oidcMock.mockResolvedValueOnce(makeOidcClient());
      const api = await importSubject();
      await api.configure({ serverConfig: validServerConfig, oidcClient: validOidcClient });

      // First get() drives the store to `completed`. Second get() hits the
      // already-completed latch, which resolves immediately with the cached value.
      await api.user
        .tokens()
        .get()
        .catch((value) => value);
      const settled = await api.user
        .tokens()
        .get()
        .catch((value) => value);

      expect(settled).not.toBeInstanceOf(ReferenceError);
      expect(settled).toMatchObject({ completed: true, successful: true });
    });

    it('get() rejects with the store value when the fetch errors', async () => {
      oidcMock.mockResolvedValueOnce(
        makeOidcClient({
          tokenGet: async () => ({ error: 'state_error', message: 'No tokens found' }),
        }),
      );
      const api = await importSubject();
      await api.configure({ serverConfig: validServerConfig, oidcClient: validOidcClient });

      // A failed fetch rejects, and the rejection payload is the store value
      // (carrying `error`), not a bare Error.
      const rejected = await api.user
        .tokens()
        .get()
        .then(() => null)
        .catch((value) => value);

      expect(rejected).toMatchObject({
        completed: true,
        successful: false,
        error: { message: 'No tokens found' },
      });
    });
  });

  describe('pre-configuration guards', () => {
    it('journey() throws when called before configure()', async () => {
      const api = await importSubject();
      expect(() => api.journey()).toThrow('Error: missing configuration.');
    });

    it('user.info() throws when called before configure()', async () => {
      const api = await importSubject();
      expect(() => api.user.info()).toThrow('Error: missing configuration.');
    });
  });

  describe('configure() without oidcClient', () => {
    it('reuses the Journey Client for identical config and recreates it after wellknown changes', async () => {
      const api = await importSubject();
      const options = { serverConfig: validServerConfig };

      await api.configure(options);
      await api.configure(options);
      expect(journeyMock).toHaveBeenCalledTimes(1);

      await api.configure({
        serverConfig: { wellknown: 'https://example.com/realm/.well-known/openid-configuration' },
      });
      expect(journeyMock).toHaveBeenCalledTimes(2);
    });

    it('exposes a usable journeyStore — its initial value is observable via subscribe', async () => {
      const api = await importSubject();
      await api.configure({ serverConfig: validServerConfig });
      const { journeyStore } = api.getStores();

      const value = readStore(journeyStore);
      expect(value).toMatchObject({
        completed: false,
        error: null,
        loading: false,
        step: null,
        successful: false,
      });
    });

    it('journeyStore.reset() does not throw — the regression that broke user.logout()', async () => {
      const api = await importSubject();
      await api.configure({ serverConfig: validServerConfig });
      const { journeyStore } = api.getStores();
      expect(() => journeyStore.reset()).not.toThrow();
    });
  });

  describe('configure() — customComponents', () => {
    it('stores a direct bundle URL for the mappers to load', async () => {
      const api = await importSubject();
      await api.configure({
        serverConfig: validServerConfig,
        customComponents: { url: 'https://host/custom/bundle.js' },
      });

      const { customBundleUrlStore } = await import('$public/custom-bundle-url.store');
      const { get } = await import('svelte/store');
      expect(get(customBundleUrlStore)).toBe('https://host/custom/bundle.js');
    });
  });

  /**
   * Unlike the mocked suites above, this block runs the REAL SDK (journey-client's
   * logger) to prove the boundary the mocks stop at: the widget's top-level
   * `logger.level` is wired into the SDK's logger and its level gate governs the
   * SDK's `console.*` output. `vi.doUnmock` + `resetModules` drops the file-level
   * journey mock for these tests, then the outer `beforeEach` re-mocks for anything after.
   *
   * The SDK emits an *error* log at client construction when the wellknown URL is
   * malformed — through the same level gate as debug — so we drive that path. It
   * fires synchronously, before any network access, making the test deterministic.
   */
  describe('configure() — logger.level gates the real SDK logger', () => {
    // Valid `.url()` (passes the widget's zod check) but wrong path suffix, so the
    // real journey client's stricter `isValidWellknownUrl` rejects it and logs.
    const invalidSuffixServerConfig = { wellknown: 'https://example.com/not-the-wellknown-path' };
    let errorSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      vi.doUnmock('@forgerock/journey-client');
      vi.resetModules();
      errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      errorSpy.mockRestore();
    });

    afterAll(() => {
      // Re-establish the file-level mock after this entire describe block completes.
      // The inner beforeEach unmocks for these 2 tests; we must restore for subsequent tests.
      vi.doMock(
        '@forgerock/journey-client',
        async (importOriginal: () => Promise<Record<string, unknown>>) => {
          const actual = await importOriginal();
          return { ...actual, journey: journeyMock };
        },
      );
    });

    it('emits the SDK error log to console.error when logger.level permits it', async () => {
      const api = await importSubject();

      await expect(
        api.configure({ serverConfig: invalidSuffixServerConfig, logger: { level: 'error' } }),
      ).rejects.toThrow(/wellknown/i);

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('Invalid wellknown URL'));
    });

    it('suppresses the SDK error log when logger.level is "none" (still throws)', async () => {
      const api = await importSubject();

      await expect(
        api.configure({ serverConfig: invalidSuffixServerConfig, logger: { level: 'none' } }),
      ).rejects.toThrow(/wellknown/i);

      expect(errorSpy).not.toHaveBeenCalled();
    });
  });
});
