# Public

The public artifact for custom login components: the contract module, real
callback and stage rendering, and the direction-clean UI surface custom
components import from.

The artifact's own production modules cannot import from `internal/`. Consumer
aliases determine the modules available to custom components, and those
consumers may expose additional host resources. Where the surface overlaps,
internal imports from public, keeping the artifact dependency one-way.

Like `internal/`, this directory is **not** a pnpm workspace package. It is
imported directly through TypeScript path aliases and compiled as part of
whichever consumer imports it.

## Layout

```
public/
├── index.ts            # Curated public entry
├── prop-contracts.ts   # Author-facing prop contracts
├── artifact-entry.test.ts   # Exact curated runtime export check
├── artifact-closure.test.ts # Public dependency and resolution checks
├── journey/
│   ├── callback-mapper.svelte       # Adapter for CallbackView payloads
│   ├── _utilities/
│   │   ├── callback-mapper.svelte   # Raw mapper used by journey stages
│   │   └── registry/               # Generated custom registry host lane
│   ├── callbacks/                  # Real callback renderers, tests, stories, mocks
│   └── stages/                     # Authored stages and their support modules
├── components/         # Primitives, icons, compositions, locale-strings
├── protect/            # Protect store required by Ping Protect callbacks
├── i18n.utilities.ts   # i18n helpers (interpolate, textToKey, convertStringToKey)
├── locale.store.ts     # Locale/content configuration store
├── links.store.ts      # Links configuration store
├── style.store.ts      # Styling configuration store
├── interfaces.ts
└── locales/            # i18n message catalogs
```

## Callback rendering

The `CallbackMapper` export from `index.ts` hydrates `CallbackView`
payloads with journey-client and delegates to the raw mapper under `journey/`.
Built-in stages import the raw mapper directly. Custom stages import the curated
adapter through exact bare `login-framework`. Both paths share the same callback
renderers. Preview fixtures mock journey step data only.

The generated custom registry is host code because populated entries import
customer components outside the artifact.

## Stage rendering

The entry exports all eight authored stages with `Stage`-suffixed names for use
as custom-stage templates. Stage-local utilities and effects live under
`journey/stages/`; journey orchestration and configuration remain internal.

## Path aliases

| Specifier         | Resolves To           |
| ----------------- | --------------------- |
| `login-framework` | `lib/public/index.ts` |
| `$public`         | `lib/public/`         |
| `$custom`         | `custom/components/`  |

Customer source uses exact bare `login-framework`; deep framework specifiers are
not part of the author contract. Consumers also re-point selected `$internal/*`
and `$components/*` subpaths into `lib/public/` (see each consumer's
`tsconfig.json` or Vite config).

## Direction rule

`lib/public/` never imports from `lib/internal/`. The artifact's built-in
runtime closure stays under `public/`, with the generated custom registry
excluded as host code. `artifact-closure.test.ts` enforces this rule.
`artifact-entry.test.ts` pins the complete runtime export set, including
rejecting unexpected additions to the entry.

---

&copy; Copyright 2025-2026 Ping Identity Corporation. All Rights Reserved.
