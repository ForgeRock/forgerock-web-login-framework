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
`core`, `themes`, `tools/*`.

- `packages/login-widget` — `@forgerock/login-widget`, the published npm package
- `apps/login-app` — SvelteKit dev/docs host app
- `e2e` — Playwright E2E test workspace
- `core/` — private workspace package `framework-core` (shared stores,
  components, journey logic, locales; built to `dist/` and `dist-server/`)

### The `core/` Directory

`core/` is the private workspace package `framework-core` (never published to
npm). It has its own Vite library build producing `dist/` (client) and
`dist-server/` (SSR), and is consumed through those built outputs: the widget
and the app bundle the compiled `core/dist` code into their own outputs. The
only import path customer source may use is the curated `login-framework`
surface (see `custom/components/`); importing the private package directly is
forbidden. The `$core`/`$components`/
`$journey`/`$locales` path aliases still exist for building `core/` itself and
resolving its type sources.

**Path aliases** (defined in `core/tsconfig.json`, mirrored in each consumer's
Vite config):

| Alias         | Resolves To        |
| ------------- | ------------------ |
| `$core`       | `core/`            |
| `$components` | `core/components/` |
| `$journey`    | `core/journey/`    |
| `$locales`    | `core/locales/`    |

**Dependency hoisting:** `core/package.json` declares the runtime deps
`core/` imports (e.g. `@forgerock/protect`, `xss`, `zod`, `qrcode`), pinned at
the versions the package builds against. Some also appear as root
devDependencies or in the declaring workspace of whichever app compiles
`core/` (for example `@forgerock/journey-client` is imported directly by
`apps/login-app` stages and declared there). `public-hoist-pattern` rules in
`.npmrc` cover only `effect` and `@effect/*`. **When adding a new dependency
that `core/` imports, declare it in `core/package.json` and in every workspace
that compiles the importing `core/` code.**

### Public API

`widgetApiFactory` (`packages/login-widget/src/lib/widget.api.ts`) wraps the
`core/` stores into the exported public functions: `configure` (async — must be
awaited at boot before any other API call), `journey`, `user`, `component`, and
`protect`. `index.svelte` re-exports these from its module context.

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
  `qrcode`, `xss`, `zod` — and the compiled `framework-core` (core `dist`)
  code. Neither `vite.config.ts` (ES) nor `vite.config.iife.ts` (IIFE,
  `external: []`) externalizes them; Vite library mode bundles dependencies
  unless a `rollupOptions.external` list opts them out. The published widget
  output has no runtime dependency on the private package.

## Commands

Run from the repository root.

| Command                     | Description                                                      |
| --------------------------- | ---------------------------------------------------------------- |
| `pnpm dev`                  | Build widget, then start the SvelteKit dev app + framework watch |
| `pnpm build:widget`         | Build the framework package, then the widget package             |
| `pnpm build:app`            | Build widget + SvelteKit app                                     |
| `pnpm build:framework-core` | Build the `framework-core` package (dist + dist-server)          |
| `pnpm build:release`        | Full release build (framework + widget + IIFE + types)           |
| `pnpm test`                 | Run Vitest unit tests (watch mode)                               |
| `pnpm test -- --run`        | Run unit tests once (CI mode)                                    |
| `pnpm storybook`            | Launch Storybook on port 6006                                    |
| `pnpm test:storybook`       | Run Storybook interaction tests (requires running Storybook)     |
| `pnpm check:lint`           | Prettier + ESLint check                                          |
| `pnpm check:svelte`         | Run svelte-check on the login-app                                |
| `pnpm format`               | Auto-format with Prettier                                        |
| `pnpm ci:e2e`               | Run Playwright E2E tests                                         |
| `pnpm changeset`            | Create a changeset for release management                        |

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
- `FR_AM_WELLKNOWN_URL`: AM OIDC discovery URL used to validate app configuration

`FR_AM_ADMIN_USERNAME` / `FR_AM_ADMIN_PASSWORD` are CI-only (repository
secrets) for the Component API e2e tests — never needed in a local `.env`.

## Tests and Stories

- **Unit tests** live alongside source in `core/` (e.g.
  `core/_utilities/i18n.utilities.test.ts`). Vitest config is at
  `packages/login-widget/vitest.config.ts` — it sets `test.dir` to `../../core`
  and resolves the same path aliases.
- **Storybook stories** also live alongside source in `core/` as `*.stories.js`
  files with companion `*.story.svelte` components.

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

State and logic live in `core/` as **singleton Svelte stores** — there is no
Redux/RTK and no network-client layer here (network calls are delegated to
`@forgerock/journey-client` and `@forgerock/oidc-client`, which are bundled into
the published output). The widget composes UI on top of those stores, and
`packages/login-widget` packages the result for publishing.

Dependencies flow in one direction — UI and the published package depend on
`core/`, never the reverse:

```
packages/login-widget  ──►  core/  ──►  @forgerock/journey-client
apps/login-app         ──►  core/  ──►  @forgerock/oidc-client
                                         (bundled runtime deps)
```

**Store layer** (`core/`): one singleton store per concern. `style.store.ts`,
`locale.store.ts`, `links.store.ts`, `component.store.ts`,
`oidc/oidc.store.ts`, `oauth/oauth.store.ts`, `user/user.store.ts`,
`journey/journey.store.ts`, `journey/config.store.ts`. Stores own state;
everything else derives from them.

**Journey layer** (`core/journey/`): the authentication flow. Strict internal
hierarchy — `_utilities/` (lowest) → `stages/` and `callbacks/`. **Callbacks
must never import from `stages/`.** Shared logic belongs in
`core/journey/_utilities/`. There is one directory per AM callback type under
`callbacks/` (22 of them: `password`, `kba`, `choice`, `device-profile`,
`ping-protect-evaluation`, `recaptcha-enterprise`, `select-idp`, …).

**Component layer** (`core/components/`): `primitives/` (atomic elements —
`button`, `input`, `label`, `spinner`, …) and `compositions/` (compound
patterns — `dialog`, `checkbox`, `input-floating`, `select-stacked`, …).
Compositions build on primitives.

**Package layer** (`packages/login-widget`): the published artifact. `widget.api.ts`
exposes `widgetApiFactory`; `index.svelte` re-exports the public API. Builds the
ES, IIFE, and type-declaration outputs (see [Widget Build](#widget-build)).

**Component API** (`apps/login-app/src/lib/server/custom-components/`): an
admin-only CRUD + publish API for Custom Components source files, served under
`/api/components/*` with an OpenAPI description at `/api/openapi` and
interactive docs at `/api-docs`. Disabled unless `COMPONENT_API_ENABLED=true`.
Auth validates an AM session (cookie or Bearer) and requires an AM admin role.
Records land as JSON files in `COMPONENT_CONFIG_DIR` (default `/config/config`)
— one `<id>.json` per component — where the platform config-saver pipeline picks
them up; publish writes `bundle.js` to the same directory. Writes are durable:
temp file + fsync + atomic rename (see `writer/`). Internal layout: `api/`
(HTTP handlers, schemas, OpenAPI), `auth/` (session + role + CSRF checks),
`publish/`, `store/` (record repository), `writer/` (atomic file writes).
Config parsing lives in `settings.ts`; the store seam (`store/store.ts`) is the
swap point if storage ever moves off the filesystem.

## Project Structure

```
core/                          # framework-core private workspace package, built to dist/ and dist-server/
├── *.store.ts                 # Singleton Svelte stores (style, locale, links, component)
├── *.config.ts                # Config parsers (captcha.config.ts)
├── interfaces.ts              # Shared type contracts
├── _utilities/                # Pure cross-cutting helpers (i18n, errors, theme)
├── _effects/                  # Cross-cutting side-effects (theme.effects.ts)
├── components/
│   ├── primitives/            # Atomic UI elements
│   ├── compositions/          # Compound UI patterns (dialog, input-floating, …)
│   ├── icons/
│   └── _utilities/
├── journey/                   # Authentication flow
│   ├── journey.store.ts       # Flow state + orchestration
│   ├── config.store.ts
│   ├── journey.svelte         # Flow component
│   ├── journey.interfaces.ts
│   ├── _utilities/            # Shared journey helpers (lowest layer)
│   ├── stages/                # Step groupings (login, otp, qr-code, …)
│   │   ├── _utilities/
│   │   └── _effects/
│   └── callbacks/             # One directory per AM callback type (22)
│       ├── _utilities/
│       └── _effects/
├── oidc/oidc.store.ts         # createOidcClientStore — shared OIDC client
├── oauth/oauth.store.ts
├── user/user.store.ts
├── server/                    # Server-side utilities
└── locales/                   # i18n message catalogs

packages/login-widget/         # @forgerock/login-widget — published package
├── src/lib/index.svelte       # Entry point; module context exports the public API
├── src/lib/widget.api.ts      # widgetApiFactory — wraps core stores into the public API
├── vite.config.ts             # ES build → dist/index.js + dist/widget.css
├── vite.config.iife.ts        # IIFE build → dist/widget.iife.js
├── vitest.config.ts           # test.dir = ../../core
└── scripts/                   # copyTypes.mjs, processTypes.mjs (type post-processing)

apps/login-app/                # SvelteKit dev/docs host app
│   └── src/lib/server/custom-components/   # Component API (CRUD + publish, admin-only)
e2e/tests/                     # Playwright suites (widget, login-app, utilities)

custom/                        # Customer-owned sandbox — framework and CLI updates NEVER write here
└── components/
    ├── callbacks/             # Customer callback components (one dir per component)
    ├── stages/                # Customer stage components (one dir per component)
    ├── layout/                # Page header/footer wrapper files (seeded on first build, customer-edited)
    ├── demo/                  # Reference implementations (committed, not scanned by the registry)
    ├── login-framework/       # The curated surface customer source imports (bare specifier `login-framework`)
    │   ├── index.ts           #   entry point: runtime, type and storybook-free exports
    │   └── storybook.ts       #   story-only helpers (`login-framework/storybook`, exempt files only)
    └── README.md              # Authoring guide
```

**The `custom/` sandbox:** everything under `custom/` is customer-owned code.
`ping-lf init` creates the initial tree; `ping-lf update` writes inside it only
to refresh the framework-owned curated surface
(`custom/components/login-framework/`), so customer components, wrapper
edits, and README changes survive every framework upgrade. Customer source may
import only:

- the curated surface module (the bare specifier `login-framework`),
- relative paths that stay inside `custom/components/` (or `$custom/<path>`),
- bare npm packages (e.g. `svelte`), and
- type-only imports from `@forgerock/journey-client/types`.

A build-time boundary plugin (`core/vite-plugin-custom-imports.ts`) fails the
build on anything else (`$core`, `$journey`, `$components`, `$locales`, the
pre-GA `$login-framework` alias, the surface's storybook-only entry
`login-framework/storybook`, runtime journey-client imports, paths escaping
the sandbox). To add an export to the surface, open a PR extending
`custom/components/login-framework/index.ts` (or `storybook.ts` for a
story-only helper).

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
- `core/journey/callbacks/` must never import from `core/journey/stages/` —
  shared logic lives in `core/journey/_utilities/`.
