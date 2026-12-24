# E2E Tests

[Playwright](https://playwright.dev/) end-to-end test suite for the ForgeRock Login Widget.

## Prerequisites

Before running E2E tests:

1. **Build the widget**: `pnpm build:widget` (from repo root)
2. **Build the login-app**: `pnpm build:app` (from repo root)
3. **Install Playwright browsers**: `pnpm --filter @forgerock/login-widget-e2e exec playwright install chromium`

On Linux, you also need system dependencies:

```shell
pnpm --filter @forgerock/login-widget-e2e exec playwright install-deps chromium
```

## Running Tests

```shell
# Run all E2E tests (from repo root)
pnpm ci:e2e

# Run with debug mode (opens Playwright inspector)
pnpm --filter @forgerock/login-widget-e2e run ci:e2e:debug
```

### Filtering Tests

```shell
# Run a specific test file
pnpm ci:e2e -- tests/widget/modal/widget-modal.login.test.js

# Run tests matching a pattern
pnpm ci:e2e -- --grep "login"

# Run with visible browser
pnpm ci:e2e -- --headed
```

## Test Structure

```
e2e/
├── tests/
│   ├── utilities/          # Shared test utilities
│   │   ├── admin-user.js
│   │   ├── async-events.js
│   │   ├── demo-user.js
│   │   └── delete-webauthn-device.js
│   ├── login-app/          # Login-app server feature tests
│   │   ├── component-api.test.ts
│   │   ├── component-api-disabled.test.ts
│   │   ├── config-error.test.ts
│   │   ├── idm-theme.test.ts
│   │   ├── locale.test.ts
│   │   ├── privacy-consent.test.ts
│   │   ├── redirect.test.ts
│   │   ├── register.test.ts
│   │   ├── suspend-restart.test.ts
│   │   ├── suspend-restart-default-journey.test.ts
│   │   └── wrappers.test.ts
│   └── widget/
│       ├── inline/         # Inline form factor tests
│       │   ├── widget-inline.test.js
│       │   ├── widget-inline.a11y.test.js
│       │   ├── widget-inline.register.test.js
│       │   ├── widget-inline.webauthn-login.test.js
│       │   └── ... (locale tests, stage attributes, etc.)
│       └── modal/          # Modal form factor tests
│           ├── widget-modal.login.test.js
│           ├── widget-modal.login.a11y.test.js
│           ├── widget-modal.register.test.js
│           ├── widget-modal.qr-code.test.js
│           ├── widget-modal.ping-protect.test.ts
│           └── ... (social login, email suspend, etc.)
├── playwright.config.ts    # Playwright configuration
├── merge.config.ts         # Config for merging sharded reports
└── package.json
```

### Recognize tenant tests

These opt-in tests authenticate with a test tenant and verify that AM returns a
`PingOneRecognizeCallback` with empty terminal input values. They stop at that
node; they do not execute the SDK's biometric flow. Fake camera streams cannot
validate the shipped SDK's anti-injection behavior.

Provide a test tenant with `RECOGNIZE_WELLKNOWN`, `RECOGNIZE_USERNAME`, and
`RECOGNIZE_PASSWORD`. Use only a test account; never use production credentials.
The tenant's OAuth client and CORS configuration must allow the preview origin and
its `/callback` route.

```shell
RECOGNIZE_E2E=true \
RECOGNIZE_WELLKNOWN=https://tenant.example.com/am/oauth2/alpha/.well-known/openid-configuration \
RECOGNIZE_USERNAME=your-test-user \
RECOGNIZE_PASSWORD=your-test-password \
  pnpm --filter @forgerock/login-widget-e2e exec playwright test \
  tests/widget/modal/widget-modal.ping-one-recognize.test.ts --project=chromium
```

The pre-release journey's reCAPTCHA takes time to initialize. Its
`X-Requested-With` tenant bypass is documented in the test.

## CI Configuration

In CI, tests run with **4-shard parallelism** across both macOS and Ubuntu:

- **Matrix**: `os: [macos-latest, ubuntu-latest]` x `shard: [1, 2, 3, 4]`
- **Browser**: Chromium only
- **Retries**: 2 retries in CI, 0 locally
- **Timeout**: 120 seconds per test
- **Reporter**: Blob reports in CI (merged into HTML), dot reporter locally

### Running with Shards Locally

```shell
# Simulate CI shard 1 of 4
pnpm ci:e2e -- --shard=1/4
```

## Environment Variables

Tests connect to a ForgeRock AM instance. The Playwright config provides defaults, but CI uses secrets:

| Variable                   | Description                                               |
| -------------------------- | --------------------------------------------------------- |
| `FR_AM_URL`                | ForgeRock AM base URL                                     |
| `FR_AM_COOKIE_NAME`        | AM session cookie name                                    |
| `FR_REALM_PATH`            | AM realm path                                             |
| `FR_AM_WELLKNOWN_URL`      | AM OIDC discovery URL used to validate app configuration  |
| `PLAYWRIGHT_TEST_BASE_URL` | Override the app URL (default: `http://localhost:3000`)   |
| `RECOGNIZE_E2E`            | Opt in to Recognize tenant node-receipt tests with `true` |
| `RECOGNIZE_WELLKNOWN`      | Recognize test tenant OIDC discovery URL                  |
| `RECOGNIZE_USERNAME`       | Test-only Recognize username                              |
| `RECOGNIZE_PASSWORD`       | Test-only Recognize password                              |

`FR_AM_ADMIN_USERNAME` / `FR_AM_ADMIN_PASSWORD` are **CI-only** repository secrets. `oauth-token.ts` uses them to obtain real user OAuth tokens with authorization code + PKCE, rather than authorizing API calls with AM session cookies. Component API tests also require `FR_OAUTH_CONFIDENTIAL_CLIENT` and `FR_OAUTH_CONFIDENTIAL_CLIENT_SECRET` for server-side introspection. The public client ID, scope, and callback URI used by the preview server and token helper are shared in `e2e/playwright.config.ts`.

The AM defaults are hardcoded in `e2e/playwright.config.ts`
(`openam-sdks.forgeblocks.com`), so the suite runs locally with no environment
setup when those defaults are current.

## Debugging

```shell
# Open Playwright inspector for step-by-step debugging
PWDEBUG=1 pnpm ci:e2e -- tests/widget/modal/widget-modal.login.test.js

# Run headed with slow motion
pnpm ci:e2e -- --headed

# View trace files from failed tests
pnpm exec playwright show-trace e2e/test-results/*/trace.zip
```

---

&copy; Copyright 2022-2025 Ping Identity Corporation. All Rights Reserved.
