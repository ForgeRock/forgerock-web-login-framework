import { defineConfig, devices } from '@playwright/test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const AM_URL = 'https://openam-sdks.forgeblocks.com/am';
export const AM_COOKIE_NAME = '5421aeddf91aa20';
export const AM_REALM = 'alpha';

const url = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';
const configErrorUrl = 'http://localhost:3100';
const idmThemeUrl = 'http://localhost:3300';
const defaultJourneyUrl = 'http://localhost:5829';
const baseUrlModeUrl = 'http://localhost:3400';
// FR_AM_URL set to the custom domain itself — separate server because the env
// differs from the shared default-domain server, not for CORS.
const customDomainConfiguredUrl = 'http://localhost:4200';
// Shared location for the Component API file e2e tests; the tests wipe it per run.
export const componentsRepoDir = join(tmpdir(), 'login-app-components-e2e');
export const componentsApiUrl = `${url.replace(/\/$/, '')}/api/components`;
export const componentsRedirectUri = `${new URL(componentsApiUrl).origin}/editor/callback`;
export const componentsPublicClientId = 'WebOAuthClient';
export const componentsOauthScope = 'openid profile email';
// This forgeblocks tenant serves IDM at the tenant root, not under /am — FR_IDM_URL defaults
// to FR_AM_URL, which 404s against /openidm/config/ui/themerealm, so it must be overridden.
const IDM_URL = 'https://openam-sdks.forgeblocks.com';

// When PLAYWRIGHT_TEST_BASE_URL is set, the server is managed externally (e.g. Docker)
const webServer = process.env.PLAYWRIGHT_TEST_BASE_URL
  ? undefined
  : [
      {
        command: 'pnpm --filter @forgerock/login-app run preview -- --host=localhost',
        cwd: '..',
        url,
        ignoreHTTPSErrors: true,
        reuseExistingServer: true,
        env: {
          FR_AM_URL: AM_URL,
          FR_AM_BASE_URL: '',
          FR_AM_COOKIE_NAME: AM_COOKIE_NAME,
          FR_OAUTH_PUBLIC_CLIENT: componentsPublicClientId,
          // Required: AM returns `invalid_scope` when no scope is requested and no default is configured.
          FR_OAUTH_SCOPE: componentsOauthScope,
          FR_REALM_PATH: AM_REALM,
          FR_AM_WELLKNOWN_URL: `${AM_URL}/oauth2/${AM_REALM}/.well-known/openid-configuration`,
          COMPONENT_API_ENABLED: 'true',
          COMPONENT_CONFIG_DIR: join(componentsRepoDir, 'config'),
          FR_OAUTH_CONFIDENTIAL_CLIENT: 'CustomComponentsConfidentialClient',
          FR_OAUTH_CONFIDENTIAL_CLIENT_SECRET:
            process.env.FR_OAUTH_CONFIDENTIAL_CLIENT_SECRET ?? '',
        },
      },
      // Dedicated server with FR_AM_WELLKNOWN_URL missing, so the config-error test can hit
      // the +layout.server.ts env guard without destabilizing the shared webServer's env
      // used by every other test in the suite. FR_AM_URL/FR_AM_COOKIE_NAME/FR_REALM_PATH must
      // stay set: lib/internal/constants.ts throws at module-import time if any of those three are
      // missing, which crashes before +layout.server.ts's guard can render +error.svelte.
      {
        command: 'pnpm --filter @forgerock/login-app run preview --host=localhost --port=3100',
        cwd: '..',
        // `port` (not `url`) for readiness — this server intentionally serves a 500 on every
        // route, and Playwright's `url` readiness check requires a 2xx response to proceed.
        port: 3100,
        ignoreHTTPSErrors: true,
        reuseExistingServer: true,
        env: {
          FR_AM_URL: AM_URL,
          FR_AM_BASE_URL: '',
          FR_AM_COOKIE_NAME: AM_COOKIE_NAME,
          FR_REALM_PATH: AM_REALM,
          FR_OAUTH_PUBLIC_CLIENT: componentsPublicClientId,
          FR_OAUTH_SCOPE: componentsOauthScope,
          // Explicitly blank out rather than omit — SvelteKit's vite plugin backfills unset
          // vars from the root .env file during preview, which would mask this guard.
          FR_AM_WELLKNOWN_URL: '',
          // The config-error server must run with the Component API disabled, but a dev
          // .env with the flag true would backfill in through the vite plugin otherwise.
          COMPONENT_API_ENABLED: 'false',
        },
      },
      // Dedicated preview server with FR_IDM_URL pointed at the tenant root, so the
      // idm-theme test hits the real themerealm endpoint without touching the shared
      // webServer's env (FR_IDM_URL isn't set there, so it defaults to FR_AM_URL/am, which
      // 404s on this tenant). FR_AM_JOURNEY_LOGIN pins theme resolution to TEST_ThemeE2E — a
      // tree dedicated to this test (cloned from Login, same linked theme) so the assertion
      // isn't coupled to whatever theme the production Login journey has at any given time.
      {
        command: 'pnpm --filter @forgerock/login-app run preview --host=localhost --port=3300',
        cwd: '..',
        url: idmThemeUrl,
        ignoreHTTPSErrors: true,
        reuseExistingServer: true,
        env: {
          FR_AM_URL: AM_URL,
          FR_AM_BASE_URL: '',
          FR_AM_COOKIE_NAME: AM_COOKIE_NAME,
          FR_REALM_PATH: AM_REALM,
          FR_OAUTH_PUBLIC_CLIENT: componentsPublicClientId,
          FR_OAUTH_SCOPE: componentsOauthScope,
          FR_AM_WELLKNOWN_URL: `${AM_URL}/oauth2/${AM_REALM}/.well-known/openid-configuration`,
          FR_IDM_URL: IDM_URL,
          FR_AM_JOURNEY_LOGIN: 'TEST_ThemeE2E',
        },
      },
      // Dedicated server with FR_AM_JOURNEY_LOGIN pinned to a NON-default journey
      // (TEST_ThemeE2E), so the default-journey restart test can prove the restart
      // targeted the configured tree rather than the realm default (which happens to
      // be Login — indistinguishable from start(undefined) by rendered output).
      // Port 5829 (not 3400): the AM tenant's CORS policy allowlists specific localhost
      // ports, and 3400 isn't among them — the well-known fetch would be blocked.
      {
        command: 'pnpm --filter @forgerock/login-app run preview --host=localhost --port=5829',
        cwd: '..',
        url: defaultJourneyUrl,
        ignoreHTTPSErrors: true,
        reuseExistingServer: true,
        env: {
          FR_AM_URL: AM_URL,
          FR_AM_BASE_URL: '',
          FR_AM_COOKIE_NAME: AM_COOKIE_NAME,
          FR_REALM_PATH: AM_REALM,
          FR_OAUTH_PUBLIC_CLIENT: componentsPublicClientId,
          FR_OAUTH_SCOPE: componentsOauthScope,
          FR_AM_WELLKNOWN_URL: `${AM_URL}/oauth2/${AM_REALM}/.well-known/openid-configuration`,
          FR_AM_JOURNEY_LOGIN: 'TEST_ThemeE2E',
        },
      },
      // The same-origin /am proxy avoids adding another origin to the tenant CORS allowlist.
      {
        command: 'pnpm --filter @forgerock/login-app run preview --host=localhost --port=3400',
        cwd: '..',
        url: baseUrlModeUrl,
        ignoreHTTPSErrors: true,
        reuseExistingServer: true,
        env: {
          FR_AM_URL: AM_URL,
          FR_AM_BASE_URL: `${baseUrlModeUrl}/am`,
          FR_AM_COOKIE_NAME: AM_COOKIE_NAME,
          FR_REALM_PATH: AM_REALM,
          FR_AM_WELLKNOWN_URL: '',
        },
      },
      // /am/* is proxied with the CD origin's Host so AM answers as the alias.
      {
        command: 'pnpm --filter @forgerock/login-app run preview --host=localhost --port=4200',
        cwd: '..',
        url: customDomainConfiguredUrl,
        ignoreHTTPSErrors: true,
        reuseExistingServer: true,
        env: {
          FR_AM_URL: 'https://id.petrov.ca/am',
          FR_AM_BASE_URL: '',
          FR_AM_COOKIE_NAME: AM_COOKIE_NAME,
          FR_REALM_PATH: AM_REALM,
          FR_AM_WELLKNOWN_URL: `https://id.petrov.ca/am/oauth2/${AM_REALM}/.well-known/openid-configuration`,
        },
      },
    ];
export default defineConfig({
  webServer,
  use: {
    headless: true,
    baseURL: `${url}/e2e/`,
    ignoreHTTPSErrors: true,
    trace: 'retain-on-failure',
  },
  retries: process.env.CI ? 2 : 0,
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 1 : undefined,
  testDir: 'tests',
  timeout: 120 * 1000,
  reporter: process.env.GITHUB_ACTIONS ? 'blob' : 'dot',
  projects: [
    {
      name: 'chromium',
      grep: /webauthn/,
      use: {
        ...devices['Desktop Chrome'],
        // ...devices['Desktop Edge'],
      },
    },
    {
      name: 'chromium',
      grepInvert: /webauthn/,
      testIgnore:
        /config-error|idm-theme|default-journey|component-api-disabled|custom-domain|base-url/,
      use: {
        ...devices['Desktop Chrome'],
        // ...devices['Desktop Edge'],
      },
    },
    {
      name: 'custom-domain',
      testMatch: /custom-domain/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: `${customDomainConfiguredUrl}/`,
      },
    },
    {
      name: 'base-url',
      testMatch: /base-url/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: `${baseUrlModeUrl}/`,
      },
    },
    {
      name: 'config-error',
      testMatch: /config-error|component-api-disabled/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: `${configErrorUrl}/e2e/`,
      },
    },
    {
      name: 'idm-theme',
      testMatch: /idm-theme/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: `${idmThemeUrl}/e2e/`,
      },
    },
    {
      name: 'default-journey',
      testMatch: /default-journey/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: `${defaultJourneyUrl}/e2e/`,
      },
    },
    // {
    // name: 'firefox',
    // grepInvert: /webauthn/,
    // use: { ...devices['Desktop Firefox'] }, },
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'], ...devices['iPad (gen 7)'] },
    // },
  ],
});
