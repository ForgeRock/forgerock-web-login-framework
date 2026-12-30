/**
 *
 * Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { describe, expect, expectTypeOf, it, vi } from 'vitest';

import {
  customComponentsConfigSchema,
  journeyRestartConfigSchema,
  loggerConfigSchema,
  middlewareSchema,
  oidcServerConfigSchema,
  serverConfigSchema,
  storageConfigSchema,
} from './widget.schemas';

describe('widget.schemas — journeyRestartConfigSchema', () => {
  it('parses fallbackJourney and autoRestart', () => {
    expect(
      journeyRestartConfigSchema.parse({ fallbackJourney: 'Login', autoRestart: false }),
    ).toEqual({
      fallbackJourney: 'Login',
      autoRestart: false,
    });
  });

  it('rejects invalid or unknown options', () => {
    expect(() => journeyRestartConfigSchema.parse({ autoRestart: 'false' })).toThrow();
    expect(() => journeyRestartConfigSchema.parse({ enabled: false })).toThrow();
  });

  it.each(['', '   '])('rejects an empty fallbackJourney: %j', (fallbackJourney) => {
    expect(() => journeyRestartConfigSchema.parse({ fallbackJourney })).toThrow();
  });
});

describe('widget.schemas — serverConfigSchema', () => {
  it('parses a valid wellknown URL', () => {
    expect(
      serverConfigSchema.parse({
        wellknown: 'https://example.com/.well-known/openid-configuration',
      }),
    ).toMatchObject({ wellknown: 'https://example.com/.well-known/openid-configuration' });
  });

  it('parses a valid baseUrl without wellknown', () => {
    expect(serverConfigSchema.parse({ baseUrl: 'https://example.com/am' })).toEqual({
      baseUrl: 'https://example.com/am',
    });
  });

  it('parses baseUrl and wellknown together', () => {
    const config = {
      baseUrl: 'https://example.com/am',
      wellknown: 'https://example.com/.well-known/openid-configuration',
    };
    expect(serverConfigSchema.parse(config)).toEqual(config);
  });

  it('rejects when both baseUrl and wellknown are missing', () => {
    expect(() => serverConfigSchema.parse({})).toThrow(/required/i);
  });

  it('rejects a non-URL baseUrl even when wellknown is valid', () => {
    expect(() =>
      serverConfigSchema.parse({
        baseUrl: 'not-a-url',
        wellknown: 'https://example.com/.well-known/openid-configuration',
      }),
    ).toThrow(/baseUrl/i);
  });

  it.each(['javascript:alert(1)', 'file:///tmp/am', 'ftp://example.com/am'])(
    'rejects a non-HTTP(S) baseUrl: %s',
    (baseUrl: string) => {
      expect(() => serverConfigSchema.parse({ baseUrl })).toThrow(/baseUrl/i);
    },
  );

  it('rejects a non-URL wellknown', () => {
    expect(() => serverConfigSchema.parse({ wellknown: 'not-a-url' })).toThrow(/wellknown/i);
  });

  it('rejects an unknown key (strict)', () => {
    expect(() =>
      serverConfigSchema.parse({
        wellknown: 'https://example.com/.well-known/openid-configuration',
        timeout: 3000,
      }),
    ).toThrow();
  });
});

describe('widget.schemas - oidcServerConfigSchema', () => {
  const wellknown = 'https://example.com/.well-known/openid-configuration';

  it.each([{ wellknown }, { baseUrl: 'https://example.com/am', wellknown }])(
    'narrows wellknown to a required string',
    (config) => {
      const parsed = oidcServerConfigSchema.parse(config);

      expectTypeOf(parsed.wellknown).toEqualTypeOf<string>();
      expect(parsed.wellknown).toBe(wellknown);
    },
  );

  it('rejects baseUrl-only config at the wellknown path', () => {
    const result = oidcServerConfigSchema.safeParse({ baseUrl: 'https://example.com/am' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({
          message: 'serverConfig.wellknown is required when `oidcClient` is configured',
          path: ['wellknown'],
        }),
      );
    }
  });
});

describe('widget.schemas — loggerConfigSchema', () => {
  it('parses each valid log level', () => {
    for (const level of ['none', 'error', 'warn', 'info', 'debug'] as const) {
      expect(loggerConfigSchema.parse({ level }).level).toBe(level);
    }
  });

  it('parses a custom sink alongside the level', () => {
    const custom = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };
    expect(loggerConfigSchema.parse({ level: 'debug', custom })).toMatchObject({
      level: 'debug',
      custom,
    });
  });

  it('requires level when logger is set — an empty object is rejected', () => {
    expect(() => loggerConfigSchema.parse({})).toThrow();
  });

  it('requires level even when only a custom sink is given', () => {
    const custom = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };
    expect(() => loggerConfigSchema.parse({ custom })).toThrow();
  });

  it('rejects an unknown log level', () => {
    expect(() => loggerConfigSchema.parse({ level: 'verbose' })).toThrow();
  });

  it('rejects a non-object custom sink', () => {
    expect(() => loggerConfigSchema.parse({ level: 'error', custom: 'nope' })).toThrow();
  });

  // Guards against silent drift — a mistyped or stale key is a hard error.
  it('rejects an unknown key (strict)', () => {
    expect(() => loggerConfigSchema.parse({ level: 'error', logLevel: 'error' })).toThrow();
  });
});

describe('widget.schemas — middlewareSchema', () => {
  it('parses an array of functions', () => {
    const middleware = [vi.fn(), vi.fn()];
    expect(middlewareSchema.parse(middleware)).toStrictEqual(middleware);
  });

  it('parses an empty array', () => {
    expect(() => middlewareSchema.parse([])).not.toThrow();
  });

  it('rejects a non-array', () => {
    expect(() => middlewareSchema.parse(vi.fn())).toThrow();
  });

  it('rejects an array containing a non-function', () => {
    expect(() => middlewareSchema.parse([vi.fn(), 'not-a-fn'])).toThrow();
  });
});

describe('widget.schemas — storageConfigSchema', () => {
  it('parses localStorage with name and optional prefix', () => {
    expect(storageConfigSchema.parse({ type: 'localStorage', name: 'tokens' })).toMatchObject({
      type: 'localStorage',
      name: 'tokens',
    });

    expect(
      storageConfigSchema.parse({ type: 'localStorage', name: 'tokens', prefix: 'myApp' }),
    ).toMatchObject({ type: 'localStorage', name: 'tokens', prefix: 'myApp' });
  });

  it('parses sessionStorage with name and optional prefix', () => {
    expect(
      storageConfigSchema.parse({ type: 'sessionStorage', name: 'tokens', prefix: 'myApp' }),
    ).toMatchObject({ type: 'sessionStorage', name: 'tokens', prefix: 'myApp' });
  });

  it('parses a custom storage sink', () => {
    const custom = { get: () => null, set: () => undefined, remove: () => undefined };
    expect(storageConfigSchema.parse({ type: 'custom', name: 'tokens', custom })).toMatchObject({
      type: 'custom',
      custom,
    });
  });

  it('rejects browser storage missing name', () => {
    expect(() => storageConfigSchema.parse({ type: 'sessionStorage' })).toThrow();
  });

  it('rejects custom storage missing sink', () => {
    expect(() => storageConfigSchema.parse({ type: 'custom', name: 'tokens' })).toThrow();
  });

  it('rejects a bad discriminant', () => {
    expect(() => storageConfigSchema.parse({ type: 'localStorag', name: 'tokens' })).toThrow();
  });

  it('rejects a missing type discriminant', () => {
    expect(() => storageConfigSchema.parse({ name: 'tokens', prefix: 'myApp' })).toThrow();
  });
});

describe('widget.schemas — customComponentsConfigSchema', () => {
  it('parses a bundle URL', () => {
    expect(customComponentsConfigSchema.parse({ url: 'https://host/custom/bundle.js' })).toEqual({
      url: 'https://host/custom/bundle.js',
    });
  });

  it('rejects a non-URL', () => {
    expect(() => customComponentsConfigSchema.parse({ url: 'not-a-url' })).toThrow();
  });

  it('rejects the manifest option', () => {
    expect(() =>
      customComponentsConfigSchema.parse({ manifest: 'https://host/api/components/manifest' }),
    ).toThrow();
  });

  it('rejects a missing URL', () => {
    expect(() => customComponentsConfigSchema.parse({})).toThrow();
  });

  it('rejects an unknown key (strict)', () => {
    expect(() =>
      customComponentsConfigSchema.parse({
        url: 'https://host/custom/bundle.js',
        version: '1',
      }),
    ).toThrow();
  });
});
