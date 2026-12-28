# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Cursor, GitHub
Copilot, Gemini, etc.) when working with code in this repository. It follows the
open AGENTS.md convention.

> **Note:** `CLAUDE.md`, `GEMINI.md`, and `.github/copilot-instructions.md` in
> this repository are redirects to AGENTS.md — each uses its tool's native include
> syntax (`@AGENTS.md` for Claude Code, `@./AGENTS.md` for Gemini CLI, a prose
> link for Copilot which has no file-include syntax). Edit AGENTS.md only.

## Project Overview

`@forgerock/login-framework` is the ForgeRock / Ping Identity **web login
widget** — an embeddable, framework-agnostic UI that drives AM (Access
Management) authentication journeys. The published artifact is
`@forgerock/login-widget`: a Svelte-built widget consumable as an ES module, as
a standalone IIFE script-tag bundle, or via typed bindings.

## Monorepo Layout

A **pnpm** monorepo (`pnpm@10.6.0`). Workspaces: `packages/*`, `apps/*`, `e2e`,
`themes`, `tools/*`.

- `packages/login-widget` — `@forgerock/login-widget`, the published npm package
- `apps/login-app` — SvelteKit dev/docs host app
- `e2e` — Playwright E2E test workspace
- `lib/internal/` — framework runtime: stores, journey logic, OAuth (**not** a
  workspace)
- `lib/public/` — public artifact for custom components: contract module,
  real callback mapper/renderers, shared stores, UI primitives/icons/compositions,
  i18n chain, locales (**not** a workspace)
- `custom/components/` — customer-owned `callbacks/` and `stages/`, fixed
  `layout/header.svelte` and `layout/footer.svelte` wrappers, and unscanned `demo/`
  examples

Stages and callbacks are scanned for registration; demos and layout wrappers are
not. The generated registry remains in the framework host lane under
`lib/public/journey/_utilities/registry/`, never in customer source.

### The `lib/` Directories

`lib/internal/` and `lib/public/` are intentionally **not** workspaces — neither
has a `package.json` or a build step of its own. Both are imported via path
aliases and compiled as part of each consumer's build. The dependency
direction is one-way: internal may import from public (where the editor-facing
surface overlaps), public never imports from internal.

**Path aliases** (defined in `lib/internal/tsconfig.json` and
`lib/public/tsconfig.json`, mirrored in each consumer's Vite config):

| Alias                  | Resolves To                |
| ---------------------- | -------------------------- |
| `$internal`            | `lib/internal/`            |
| `$components`          | `lib/internal/components/` |
| `$journey`             | `lib/internal/journey/`    |
| `$public`              | `lib/public/`              |
| `login-framework`      | `lib/public/index.ts`      |
| `$custom`, `$custom/*` | `custom/components/`       |

Exact bare `login-framework` is the only supported framework import for customer
production components. Deep framework imports, internal aliases, and framework
stores are forbidden there. `*.story.svelte`, `*.stories.js`, `*.mock.ts`, and
`*.test.ts` support files may use host-only aliases for fixtures and setup;
production modules must not import those files.

Selected `$internal/*` and `$components/*` subpaths (the editor-facing surface
that moved into the public artifact) are re-pointed into `lib/public/` in
each consumer's config; check the consumer's `tsconfig.json` paths for the
current mapping.

**Dependency hoisting:** `lib/internal/`'s runtime deps (e.g.
`@forgerock/protect`, `xss`, `zod`, `qrcode`) are declared in
`packages/login-widget/package.json`. Some also appear as root devDependencies
or in the declaring workspace of whichever app compiles `lib/` (for example
`@forgerock/journey-client` is imported directly by `apps/login-app` stages and
declared there). `public-hoist-pattern` rules in `.npmrc` cover only `effect`
and `@effect/*`. **When adding a new dependency that `lib/` code imports,
declare it in every workspace that compiles the importing code.**

### Public API

`widgetApiFactory` (`packages/login-widget/src/lib/widget.api.ts`) wraps framework
stores from `lib/internal/` and `lib/public/` into the exported public functions:
`configure` (async, must be awaited at boot before any other API call), `journey`,
`user`, `component`, and `protect`. `index.svelte` re-exports these from its module context.

## Widget Build

- **Entry point:** `packages/login-widget/src/lib/index.svelte` — the
  `<script context="module">` block exports the public API.
- **ES module build:** `vite.config.ts` → `dist/index.js` + `dist/widget.css`.
- **IIFE build:** `vite.config.iife.ts` → `dist/widget.iife.js` (standalone
  script-tag bundle).
- **Type declarations:** `svelte-package` generates types, then
  `scripts/copyTypes.mjs` and `scripts/processTypes.mjs` post-process them into
  `dist/`.
- **Svelte compat mode:** `componentApi: 4` preserves the
  `new Widget({ target })` instantiation pattern for consumers.
- **Bundled runtime deps:** both builds inline all runtime dependencies —
  `@forgerock/journey-client`, `@forgerock/oidc-client`, `@forgerock/protect`,
  `qrcode`, `xss`, `zod`. Neither `vite.config.ts` (ES) nor
  `vite.config.iife.ts` (IIFE, `external: []`) externalizes them; Vite library
  mode bundles dependencies unless a `rollupOptions.external` list opts them out.

## Commands

Run from the repository root.

| Command                   | Description                                                  |
| ------------------------- | ------------------------------------------------------------ |
| `pnpm dev`                | Build widget, then start the SvelteKit dev app               |
| `pnpm build:widget`       | Build the widget package only                                |
| `pnpm build:app`          | Build widget + SvelteKit app                                 |
| `pnpm build:release`      | Full release build (widget + IIFE + types)                   |
| `pnpm test`               | Run Vitest unit tests (watch mode)                           |
| `pnpm test -- --run`      | Run unit tests once (CI mode)                                |
| `pnpm storybook`          | Launch Storybook on port 6006                                |
| `pnpm test:storybook`     | Run Storybook interaction tests (requires running Storybook) |
| `pnpm check:dependencies` | Check circular dependencies with Madge                       |
| `pnpm check:lint`         | Prettier + ESLint check                                      |
| `pnpm check:svelte`       | Run svelte-check on the login-app                            |
| `pnpm format`             | Auto-format with Prettier                                    |
| `pnpm ci:e2e`             | Run Playwright E2E tests                                     |
| `pnpm changeset`          | Create a changeset for release management                    |

### Running a Single Test

```sh
# Unit test — filter is a regex matched against file paths.
# IMPORTANT: `pnpm test --` does NOT pass the filter correctly.
# Use `pnpm exec` in the widget workspace instead:
pnpm --filter @forgerock/login-widget exec vitest run 'i18n'

# E2E test (Playwright — file path relative to e2e/)
pnpm ci:e2e -- tests/widget/modal/widget-modal.login.test.js
```

### E2E Prerequisites

```sh
pnpm build:app
pnpm --filter @forgerock/login-widget-e2e exec playwright install chromium
```

E2E tests and the login-app require AM connection details via `.env` or shell:

- `FR_AM_URL`: ForgeRock AM base URL
- `FR_AM_COOKIE_NAME`: AM session cookie name
- `FR_REALM_PATH`: AM realm path
- `FR_AM_BASE_URL`: optional absolute AM base URL for journey requests without well-known discovery; takes precedence for journeys when both URL settings are present
- `FR_AM_WELLKNOWN_URL`: AM OIDC discovery URL, required for OAuth/OIDC and for journey configuration when `FR_AM_BASE_URL` is unset

`FR_AM_ADMIN_USERNAME` / `FR_AM_ADMIN_PASSWORD` are CI-only (repository
secrets) for the Component API e2e tests — never needed in a local `.env`.

## Tests and Stories

- **Unit tests** live alongside source in `lib/internal/`, `lib/public/`, and
  `custom/components/` (e.g. `lib/public/i18n.utilities.test.ts`). Vitest config
  is at `packages/login-widget/vitest.config.ts` — it includes those test globs
  and resolves the same path aliases.
- **Storybook stories** also live alongside source in `lib/` and
  `custom/components/demo/` as `*.stories.js` files with companion
  `*.story.svelte` components.

## Tech Stack

- **Svelte** (`componentApi: 4` compat mode) + **Tailwind CSS** (compiled away
  at build time).
- **Vite** for builds, **Vitest** for unit tests, **Playwright** for E2E.
- **Storybook** with Svelte integration, **Chromatic** for visual regression.
- **Changesets** for versioning/release management.
- **Husky + lint-staged** pre-commit hooks (Prettier + ESLint on staged files).

## Conventions

- **Commit style:** Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`,
  etc.). Use `pnpm commit` for the interactive prompt.
- **Changesets:** Every PR that changes published package behavior must include a
  changeset (`pnpm changeset`). Not needed for docs, dev-app, E2E, or CI-only
  changes.
- **Pre-commit hooks:** Husky + lint-staged runs Prettier and ESLint on staged
  `.js`, `.svelte`, `.ts` files automatically.
- **Single-test filter caveat:** do not rely on `pnpm test -- <pattern>`; run
  Vitest in the widget workspace (`pnpm --filter ... exec vitest run ...`).

## Architecture Overview

State stores live in `lib/internal/` or `lib/public/` according to their author-facing
surface. There is no Redux/RTK and no network-client layer here; network calls are
delegated to `@forgerock/journey-client` and `@forgerock/oidc-client`, which are
bundled into the published output. The widget composes UI on top of those stores,
and `packages/login-widget` packages the result for publishing.

Dependencies flow in one direction. UI and the published package use both framework
roots as needed, while internal may import from public and public never imports from
internal:

```
packages/login-widget  ──►  lib/internal/  ──►  @forgerock/journey-client
apps/login-app         ──►  lib/internal/  ──►  @forgerock/oidc-client
packages/login-widget  ──►  lib/public/
apps/login-app         ──►  lib/public/
lib/internal/          ──►  lib/public/ (component, callback, stage, and shared-store surface)
                                         (bundled runtime deps)
```

**Store layer**: one singleton store per concern. `lib/internal/` holds
`component.store.ts`, `oidc/oidc.store.ts`, `oauth/oauth.store.ts`,
`user/user.store.ts`, `journey/journey.store.ts`, and `journey/config.store.ts`.
`lib/public/` holds `locale.store.ts`, `style.store.ts`, `links.store.ts`,
`custom-bundle-url.store.ts`, and `protect/protect.store.ts`. Stores own state; everything else derives from them.

**Journey layer**: orchestration, journey stores, shared journey helpers, and stage
routing live in `lib/internal/journey/`. The real mapper, its 22 callback renderer
directories, and every authored stage live in `lib/public/journey/`. **Callbacks must
never import from `stages/`.** Helpers required by public callbacks live under
`lib/public/journey/callbacks/_utilities/` or `lib/public/journey/_utilities/`.

**Component layer**: `lib/public/components/` holds the editor-facing surface
(`primitives/` — atomic elements `button`, `input`, `label`, `spinner`, …;
`icons/`; and the custom-component compositions `checkbox`, `input-floating`,
`input-stacked`, `radio`, `select-floating`, `select-stacked`), while
`lib/internal/components/` keeps the journey-runtime compositions (e.g. `dialog`).
Compositions build on primitives.

**Package layer** (`packages/login-widget`): the published artifact. `widget.api.ts`
exposes `widgetApiFactory`; `index.svelte` re-exports the public API. Builds the
ES, IIFE, and type-declaration outputs (see [Widget Build](#widget-build)).

**Component API** (`apps/login-app/src/lib/server/custom-components/`): an
admin-only CRUD + publish API for Custom Components source files, served under
`/api/components/*` with an OpenAPI description at `/api/openapi` and
interactive docs at `/api-docs`. Disabled unless `COMPONENT_API_ENABLED=true`.
Auth for protected Component API routes accepts OAuth Bearer tokens, introspects
them in the configured realm using a confidential client, and requires AM
authorization for the requested resource and method. Session cookies and
machine-account tokens are not accepted for those routes.
One route is public (no auth, served regardless of the flag):
`/api/components/manifest` — the runtime resource manifest whose
`customBundleUrl` is the bundle location recorded by the last publish.
Publish writes the bundle into `COMPONENT_CONFIG_DIR` and records an
app-origin URL; serving that URL at the app is platform/deployment territory
(a GCS bucket once bucket delivery lands), not an app route.
Hosts bootstrap through it before any AM session exists. Served no-cache: it
is the one mutable pointer. Records
land as JSON files in `COMPONENT_CONFIG_DIR` (default `/config/config`)
— one `<id>.json` per component — where the platform config-saver pipeline
picks them up. Writes are durable: temp file + fsync + atomic rename (see
`writer/`). Internal layout: `api/` (HTTP handlers, schemas, OpenAPI),
`auth/` (OAuth introspection + authorization), `publish/`, `store/` (record
repository), `writer/` (atomic file writes).
Editor uses server-managed authorization-code + PKCE and an HttpOnly access-token
cookie. Server loaders use the cookie to fetch protected data; native commands
resolve it to a Bearer header and invoke the guarded handlers in-process. Component
feature and storage settings live in `settings.ts`; public OAuth bootstrap and
confidential introspection settings live in `auth/auth.config.ts`. The store seam
(`store/store.ts`) is the swap point if storage ever moves off the filesystem.

## Project Structure

```
lib/internal/                      # Framework runtime — NOT a workspace, compiled per consumer
├── *.store.ts                 # Internal singleton Svelte stores (component, journey, auth)
├── *.config.ts                # Config parsers (captcha.config.ts)
├── _utilities/                # Pure cross-cutting helpers
├── _effects/                  # Cross-cutting side-effects (theme.effects.ts)
├── components/
│   └── compositions/          # Internal-resident compositions (dialog)
├── journey/                   # Authentication flow orchestration
│   ├── journey.store.ts       # Flow state + orchestration
│   ├── config.store.ts
│   ├── journey.svelte         # Flow component
│   └── _utilities/            # Shared journey helpers and stage routing
├── oidc/oidc.store.ts         # createOidcClientStore — shared OIDC client
├── oauth/oauth.store.ts
├── user/user.store.ts
└── server/                    # Server-side utilities

lib/public/                    # Public artifact — NOT a workspace, compiled per consumer
├── index.ts                   # Curated public artifact entry
├── prop-contracts.ts          # Author-facing prop contracts
├── artifact-entry.test.ts     # Exact curated runtime export test
├── artifact-closure.test.ts   # Public dependency-direction and resolution tests
├── journey/
│   ├── callback-mapper.svelte # Real preview/runtime callback adapter
│   ├── _utilities/            # Raw mapper, step fixtures, generated registry host lane
│   ├── journey.interfaces.ts  # Shared journey/callback type contracts
│   ├── callbacks/             # Real callback renderers with colocated tests/stories
│   │   ├── _utilities/
│   │   └── _effects/
│   └── stages/                # Authored stage components with colocated tests/stories
│       ├── _utilities/
│       └── _effects/
├── components/
│   ├── primitives/            # Atomic UI elements (editor-facing surface)
│   ├── compositions/          # Custom-component compositions (checkbox, select-stacked, …)
│   ├── icons/
│   └── _utilities/            # locale-strings, server-strings
├── protect/protect.store.ts   # Protect store required by public callbacks
├── i18n.utilities.ts          # i18n helpers (interpolate, textToKey, convertStringToKey)
├── locale.store.ts            # Locale/content configuration store
├── links.store.ts             # Links configuration store
├── style.store.ts             # Styling configuration store
├── interfaces.ts              # Shared type contracts
└── locales/                   # i18n message catalogs

custom/                        # Customer author sandbox — NOT a workspace
├── tsconfig.json              # Exact login-framework IDE resolution
└── components/
    ├── README.md              # Component authoring guide
    ├── callbacks/             # Scanned custom callback components
    ├── stages/                # Scanned custom stage components
    ├── layout/                # Fixed header.svelte and footer.svelte wrappers
    └── demo/                  # Unscanned reference components and stories

packages/login-widget/         # @forgerock/login-widget — published package
├── src/lib/index.svelte       # Entry point; module context exports the public API
├── src/lib/widget.api.ts      # widgetApiFactory — wraps internal stores into the public API
├── vite.config.ts             # ES build → dist/index.js + dist/widget.css
├── vite.config.iife.ts        # IIFE build → dist/widget.iife.js
├── vitest.config.ts           # includes the lib/ test globs
└── scripts/                   # copyTypes.mjs, processTypes.mjs (type post-processing)

apps/login-app/                # SvelteKit dev/docs host app
│   └── src/lib/server/custom-components/   # Component API (CRUD + publish, admin-only)
e2e/tests/                     # Playwright suites (widget, login-app, utilities)
```

## Internal File Conventions

Architecture is encoded in file names — a constraint mechanism, not cosmetic.
Tests and stories are colocated with the source they cover.

| File suffix                       | Responsibility                                        |
| --------------------------------- | ----------------------------------------------------- |
| `*.store.ts`                      | Singleton Svelte store — owns a slice of widget state |
| `*.config.ts`                     | Configuration parsing into typed values               |
| `*.effects.ts`                    | Side-effectful logic (theme, webauthn, captcha)       |
| `*.utilities.ts`                  | Pure helpers and transformations — no side-effects    |
| `*.interfaces.ts`                 | Type contracts — no runtime code                      |
| `*.svelte`                        | UI components (stages, callbacks, primitives)         |
| `*.test.ts`                       | Vitest unit tests, colocated with source              |
| `*.stories.js` + `*.story.svelte` | Storybook stories, colocated with source              |

**Key rules:**

- Side-effectful logic belongs in `*.effects.ts` — never in `*.utilities.ts`
  (utilities must be pure and stateless).
- `*.interfaces.ts` files have no runtime code — `type` and `interface` only.
- Stores are singletons; derive computed values from store state rather than
  copying it.
- `lib/public/journey/callbacks/` must never import from `lib/public/journey/stages/`.
  Shared callback logic lives in `lib/public/journey/callbacks/_utilities/` or
  `lib/public/journey/_utilities/`.
- `lib/public/` never imports from `lib/internal/` (enforced by
  `lib/public/artifact-closure.test.ts`).
