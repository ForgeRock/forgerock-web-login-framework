# Internal

The framework runtime: stores, journey logic, OAuth, and the callback/stage
machinery, consumed by both `packages/login-widget` and `apps/login-app`.

The editor-facing surface (contracts, UI primitives, icons, compositions,
i18n chain, locale strings) lives in [`lib/public`](../public/README.md);
internal imports from public where the surface overlaps, never the reverse.

## Why Not a Workspace?

The `lib/internal/` directory is **not** a pnpm workspace package. Instead, it is
imported directly via TypeScript path aliases. This avoids the overhead of a
separate build step — internal modules are compiled as part of whichever consumer
imports them (the widget build or the SvelteKit app).

## Path Aliases

Defined in `lib/internal/tsconfig.json` and mirrored in each consumer's build
configuration:

| Alias           | Resolves To                 | Description                                           |
| --------------- | --------------------------- | ----------------------------------------------------- |
| `$internal`     | `lib/internal/`             | Root-level internal modules (stores, config)          |
| `$internal/*`   | `lib/internal/*`            | Any file within internal                              |
| `$components`   | `lib/internal/components/`  | Remaining internal Svelte UI components (e.g. dialog) |
| `$components/*` | `lib/internal/components/*` | Any internal component file                           |
| `$journey`      | `lib/internal/journey/`     | Journey/authentication flow logic                     |
| `$journey/*`    | `lib/internal/journey/*`    | Any journey module                                    |

Selected `$internal/*` and `$components/*` subpaths (the editor surface that
moved into the public artifact) are re-pointed into `lib/public/` in each
consumer's config.

## Key Modules

```
lib/internal/
├── _effects/            # Cross-cutting side-effects (theme, webauthn, captcha)
├── _utilities/          # Shared utility functions
├── components/
│   └── compositions/    # Internal-resident compositions (dialog)
├── journey/             # Journey/authentication flow logic
│   ├── _utilities/      # Data analysis, metadata, step utilities, mapper
│   ├── stages/          # Step groupings (login, otp, qr-code, …)
│   ├── callbacks/       # One directory per AM callback type
│   ├── config.store.ts  # Journey configuration store
│   ├── journey.store.ts # Flow state + orchestration
│   └── ...
├── oauth/               # OAuth store and logic
├── oidc/                # OIDC client store
├── protect/             # Protect store
├── server/              # Server interaction utilities
├── user/                # User info and token stores
├── captcha.config.ts    # Captcha config parser
├── component.store.ts   # Widget component lifecycle store
├── constants.ts         # Shared constants
├── links.store.ts       # Links configuration store
├── style.store.ts       # Styling configuration store
└── tsconfig.json        # TypeScript config with path aliases
```

## Type Declarations

The `.d.ts` files alongside `.ts` files are generated type declarations. They
provide type information to consumers without requiring a build step for the
internal module itself.

## Build Behavior

- **Widget build**: Internal modules are bundled into the widget's `dist/` output.
  The widget's Vite config resolves the path aliases and includes internal source
  during compilation.
- **Login-app**: SvelteKit resolves the aliases via its Vite config and
  compiles internal modules as part of the app build.
- Internal is **not** independently built or published.

---

&copy; Copyright 2022-2026 Ping Identity Corporation. All Rights Reserved.
