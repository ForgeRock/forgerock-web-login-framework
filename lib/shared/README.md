# Shared

The shared artifact for custom login components: the contract module, the
closed placeholder set, and the direction-clean UI surface custom components
import from.

The artifact isolates the framework core from the editor. Custom components
compile against this module, so editor code and customer components never
reach into core; where the surface overlaps, core imports from shared, keeping
the dependency direction one-way.

Like `core/`, this directory is **not** a pnpm workspace package. It is
imported directly via TypeScript path aliases and compiled as part of
whichever consumer imports it.

## Layout

```
shared/
├── contracts/          # Prop contracts, placeholder declarations, public entry (index.ts)
│   ├── index.ts        # The pinned entry surface custom components import from
│   ├── prop-contracts.ts
│   ├── placeholders.ts # The closed placeholder set (v1: CallbackMapper)
│   └── callback-mapper-stub.svelte  # Preview stub for the editor sandbox
├── compiler/           # Hosted-build rewrite pass (placeholder imports → runtime bindings)
├── runtime/            # Runtime bindings + fallback contract (host-side)
├── components/         # Primitives, icons, compositions, locale-strings
├── i18n.utilities.ts   # i18n helpers (interpolate, textToKey, convertStringToKey)
├── locale.store.ts     # Locale/content configuration store
├── interfaces.ts
└── locales/            # i18n message catalogs
```

## Placeholder seam

`CallbackMapper` is declared as a placeholder instead of living in shared: the
mapper is coupled to the journey runtime, and moving it would drag the journey
store and mappers into the artifact. Custom components import the placeholder
handle from the placeholders subpath; the editor compiles it against the
preview stub, and the hosted build rewrites the import to the real runtime
implementation, kept external in the published bundle.

## Path aliases

| Alias     | Resolves To   |
| --------- | ------------- |
| `$shared` | `lib/shared/` |

Consumers also re-point selected `$core/*` and `$components/*` subpaths into
`lib/shared/` (see each consumer's `tsconfig.json` / Vite config).

## Direction rule

`lib/shared/` never imports from `lib/core/`. The artifact's runtime closure
is kept journey-free by `contracts/artifact-closure.test.ts`, and its public
entry surface is pinned by `contracts/artifact-entry.test.ts`.

---

&copy; Copyright 2025-2026 Ping Identity Corporation. All Rights Reserved.
