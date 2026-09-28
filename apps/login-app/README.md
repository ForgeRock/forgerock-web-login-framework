# Login App

A [SvelteKit](https://kit.svelte.dev/) application used for development, documentation, and E2E test hosting.

## Purpose

This app serves multiple roles:

- **Development**: Provides a live environment for developing and testing the `@forgerock/login-widget` package
- **Documentation**: Hosts rendered documentation pages via [mdsvex](https://mdsvex.pngwn.io/)
- **E2E Test Host**: The Playwright E2E tests run against this app's built output
- **Component API**: Serves the Custom Components CRUD and publish API under `/api/components/*` (disabled unless `COMPONENT_API_ENABLED=true`), with an OpenAPI description at `/api/openapi` and interactive docs at `/api-docs`

The app consumes the widget via a `workspace:*` dependency, meaning it always uses the local version from `packages/login-widget`.

## Running the App

### From the Repository Root (Recommended)

```shell
# Builds the widget first, then starts the dev server
pnpm dev
```

### Directly

```shell
# Build the widget first
pnpm build:widget

# Then start the dev server
pnpm --filter @forgerock/login-app run dev
```

The app runs at `https://localhost:8443` by default.

## Building

```shell
# Build both the widget and app
pnpm build:app

# Or build just the app (widget must already be built)
pnpm --filter @forgerock/login-app run build

# Preview the production build
pnpm --filter @forgerock/login-app run preview
```

## Environment Variables

The app requires environment variables to connect to a ForgeRock AM instance. Set these in a `.env` file at the repository root or in `apps/login-app/.env` (SvelteKit loads the app's own `.env`; Vite's `envDir` points at the repository root), or export them in your shell.

| Variable                              | Required        | Description                                                                                                                                                                                                                                                   |
| ------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FR_AM_URL`                           | Yes             | ForgeRock AM base URL (e.g., `https://openam-sdks.forgeblocks.com/am`). May also be a custom domain: a tenant CDN alias (e.g., `https://id.petrov.ca/am`) or customer-hosted AM. When using discovery, set `FR_AM_WELLKNOWN_URL` to a URL on the same origin. |
| `FR_AM_COOKIE_NAME`                   | Yes             | AM session cookie name                                                                                                                                                                                                                                        |
| `FR_REALM_PATH`                       | Yes             | AM realm path                                                                                                                                                                                                                                                 |
| `FR_AM_BASE_URL`                      | No              | Absolute AM base URL for journey requests. When set, the app skips journey well-known discovery and passes this URL with the resolved `realmPath` to the widget. It takes precedence over `FR_AM_WELLKNOWN_URL` for journeys.                                 |
| `FR_AM_WELLKNOWN_URL`                 | See description | OIDC discovery URL (e.g., `https://openam-sdks.forgeblocks.com/am/oauth2/realms/root/realms/alpha/.well-known/openid-configuration`). Required for OAuth/OIDC, and for journey configuration when `FR_AM_BASE_URL` is unset.                                  |
| `FR_AM_JOURNEY_LOGIN`                 | No              | Default login journey name. Used for IDM theme resolution when no `?journey=` query param is present, and passed to the widget as `journeys.fallbackJourney` for restarting failed suspended flows. Defaults to the AM realm's default journey if unset.                            |
| `FR_OAUTH_PUBLIC_CLIENT`              | With components | Public OAuth client whose access tokens the Component API accepts.                                                                                                                                                                                            |
| `FR_OAUTH_SCOPE`                      | No              | Scopes requested during editor token acquisition. Defaults to `openid` when unset; not used for server introspection.                                                                                                                                         |
| `COMPONENT_API_ENABLED`               | With components | Set to `true` to serve the admin routes under `/api/components/*` (CRUD + publish). Disabled unless opted in; intended for dev tenants only. The public `/api/components/manifest` route is served regardless of this flag.                                   |
| `COMPONENT_CONFIG_DIR`                | With components | Absolute path of the tracked config directory the Component API reads and writes. Defaults to `/config/config`, the path the platform's config-saver watches in deployed tenants.                                                                             |
| `FR_OAUTH_CONFIDENTIAL_CLIENT`        | With components | Confidential client ID used to authenticate introspection requests.                                                                                                                                                                                           |
| `FR_OAUTH_CONFIDENTIAL_CLIENT_SECRET` | With components | Secret for the confidential introspection client; server-only.                                                                                                                                                                                                |

### Component API authentication

Requests use a user's OAuth Bearer token. Register `<app-origin>/editor/callback`
with the public client; `FR_OAUTH_SCOPE` defaults to `openid` when unset.
The editor completes Authorization Code + PKCE on the server and stores the token
in an HttpOnly cookie. Its server loaders and native commands resolve that cookie
into Bearer requests to the same guarded handlers.

The server introspects tokens with the confidential client and requires AM
resource/action authorization. Session cookies and machine-account tokens are
not accepted, and the confidential secret remains server-only.

## Logging

The server writes one JSON line per event through `@forgerock/sdk-logger`: `info` goes to stdout, `warn` and `error` to stderr.

Component API audit lines have the message `[components] audit`. Each carries `action` (`create`, `update`, `delete`, `publish` or `access`) and `outcome` (`succeeded`, `failed` or `denied`), plus `uid` (the token subject) when AM resolved one, and `type`, `id`, `name` or `paths` where they apply. Reads, missing records, client validation errors and requests without a valid token are not logged.

OAuth access tokens, session tokens, cookies, request bodies and component source are never logged. Redirect targets are logged as origin and path only.

Custom page header and footer come from the wrapper files `custom/components/layout/header.svelte` and `custom/components/layout/footer.svelte` (see [custom components](../../custom/components/README.md)). The files are generated on the first build and never overwritten once they exist. They render client-side around the journey and are not configured via environment variables.

## Type Checking

```shell
pnpm check:svelte
```

---

&copy; Copyright 2022-2026 Ping Identity Corporation. All Rights Reserved.
