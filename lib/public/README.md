# Public

The public artifact for custom login components: the contract module, the
closed placeholder set, and the direction-clean UI surface custom components
import from.

The artifact isolates the framework internal from the editor. Custom components
compile against this module, so editor code and customer components never
reach into internal; where the surface overlaps, internal imports from public, keeping
the dependency direction one-way.

Like `internal/`, this directory is **not** a pnpm workspace package. It is
imported directly via TypeScript path aliases and compiled as part of
whichever consumer imports it.

## Layout

```
public/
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

`CallbackMapper` is declared as a placeholder instead of living in public: the
mapper is coupled to the journey runtime, and moving it would drag the journey
store and mappers into the artifact. Custom components import the placeholder
handle from the placeholders subpath; the editor compiles it against the
preview stub, and the hosted build rewrites the import to the real runtime
implementation, kept external in the published bundle.

## Path aliases

| Alias     | Resolves To   |
| --------- | ------------- |
| `$public` | `lib/public/` |

Consumers also re-point selected `$internal/*` and `$components/*` subpaths into
`lib/public/` (see each consumer's `tsconfig.json` / Vite config).

## Direction rule

`lib/public/` never imports from `lib/internal/`. The artifact's runtime closure
is kept journey-free by `contracts/artifact-closure.test.ts`, and its public
entry surface is pinned by `contracts/artifact-entry.test.ts`.

---

&copy; Copyright 2025-2026 Ping Identity Corporation. All Rights Reserved.
