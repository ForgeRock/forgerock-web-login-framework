# Public

The public artifact for custom login components: the contract module, real
callback rendering, and the direction-clean UI surface custom components import
from.

The artifact isolates framework internals from the editor. Custom components
compile against this module, so editor code and customer components never reach
into internal. Where the surface overlaps, internal imports from public,
keeping the dependency direction one-way.

Like `internal/`, this directory is **not** a pnpm workspace package. It is
imported directly through TypeScript path aliases and compiled as part of
whichever consumer imports it.

## Layout

```
public/
├── contracts/          # Prop contracts, placeholder declarations, public entry (index.ts)
│   ├── index.ts        # The pinned entry surface custom components import from
│   ├── prop-contracts.ts
│   └── placeholders.ts # The closed placeholder declaration set
├── journey/
│   ├── callback-mapper.svelte       # Real preview/runtime callback adapter
│   ├── _utilities/
│   │   ├── callback-mapper.svelte   # Raw mapper used by journey stages
│   │   └── registry/               # Generated custom registry host lane
│   └── callbacks/                  # Real callback renderers, tests, stories, mocks
├── compiler/           # Hosted-build rewrite pass (placeholder imports → runtime bindings)
├── runtime/            # Runtime bindings + fallback contract (host-side)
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

The `CallbackMapper` export from `contracts/index.ts` is the real callback
adapter. Preview resolution and runtime bindings use that same adapter, which
hydrates AM payloads with journey-client and delegates to the raw mapper and
callbacks under `journey/`. Preview fixtures mock journey step data only.

The closed placeholder declaration API and its compiler/runtime lanes remain
available separately from the curated real mapper entry. The generated custom
registry is host code because populated entries import customer components
outside the artifact.

## Path aliases

| Alias     | Resolves To   |
| --------- | ------------- |
| `$public` | `lib/public/` |

Consumers also re-point selected `$internal/*` and `$components/*` subpaths into
`lib/public/` (see each consumer's `tsconfig.json` or Vite config).

## Direction rule

`lib/public/` never imports from `lib/internal/`. The artifact's built-in
runtime closure stays under `public/`, with the generated custom registry
excluded as host code. `contracts/artifact-closure.test.ts` enforces this rule,
and `contracts/artifact-entry.test.ts` pins the public entry surface.

---

&copy; Copyright 2025-2026 Ping Identity Corporation. All Rights Reserved.
