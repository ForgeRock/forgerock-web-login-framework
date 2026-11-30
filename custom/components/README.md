# Custom Components (`/custom/components`)

This directory is the entry point for your custom journey components. Files you create here are **never overwritten by upstream framework updates**, because this is where your customizations live. The one exception is the `login-framework/` directory (the curated import surface: `index.ts`, what your components import, and `storybook.ts`, the story-only helpers): it is framework-owned, so `ping-lf update` refreshes it to match the framework version you update to. Everything else you add is yours, and no update ever touches it.

## Directory structure

```
custom/components/
├── stages/
│   └── <your-stage-name>/
│       ├── <component>.svelte       # required
│       ├── <utility>.ts             # optional
│       ├── <utility>.test.ts        # optional
│       ├── <component>.stories.js   # optional (Storybook)
│       └── <component>.story.svelte # optional (Storybook)
├── callbacks/
│   └── <your-callback-name>/
│       └── (same structure as above)
└── layout/
    ├── header.svelte                # page header wrapper — generated on first build, edit freely
    ├── header.stories.js            # optional (Storybook)
    ├── header.story.svelte          # optional (Storybook)
    ├── footer.svelte                # page footer wrapper — generated on first build, edit freely
    ├── footer.stories.js            # optional (Storybook)
    └── footer.story.svelte          # optional (Storybook)
```

## Component format

Every stage or callback `.svelte` file under `stages/` and `callbacks/` must
begin with an HTML comment block that declares its type and name:

```svelte
<!--
@component
Type: stage
Name: DefaultLogin
-->

<script>
  export let componentStyle;
  export let form;
  export let formEl;
  export let journey;
  export let metadata;
  export let step;
</script>

<main>
  <!-- your custom layout here -->
</main>

<!-- <style> is optional; scoped to this component and takes final precedence -->
```

The `@component` comment is required for stage and callback components. The
framework's Vite plugin reads it to register your component during dev and
build. **A missing or malformed header will fail the build.** (The header and
footer wrappers are not scanned — they carry no `@component` header.)

## Types

| Type       | What it replaces                         | Scope                     |
| ---------- | ---------------------------------------- | ------------------------- |
| `stage`    | The entire form layout for a named stage | One stage only            |
| `callback` | A specific callback type renderer        | Every occurrence globally |

Only `stage` and `callback` are registry component types. The page header and
footer are not registry components — they are fixed wrapper files.

## Page header and footer wrappers

The login app renders two fixed wrapper files around the journey container:

- `layout/header.svelte` — rendered above the journey
- `layout/footer.svelte` — rendered below the journey

Unlike stages and callbacks, there is exactly **one** wrapper per element and no
registry lookup, `@component` header, or selection step.

The wrapper files are **generated on the first build**: the framework's Vite
plugin seeds any missing wrapper at build start and never overwrites one that
exists. `ping-lf init` places them in a new project, and `ping-lf update`
never writes inside `custom/` at all (a project updated from an older
framework version gets any missing wrappers from the same build-time seed on
its next build). They are yours to edit, changes
survive framework upgrades, and a deleted wrapper regenerates with the default
content on the next build or dev-server start. (Of the framework-shipped
files around them, only the `login-framework/` surface directory is refreshed
by an update: it is framework-owned even though it lives in the sandbox, so
`ping-lf update` overwrites your copy to keep the `login-framework` surface
current. This README and the `demo/` examples are copied once by `ping-lf
init` and are yours afterwards; update never touches them.)

Each wrapper receives a single prop:

| Prop          | Type     | Description                                                                                           |
| ------------- | -------- | ----------------------------------------------------------------------------------------------------- |
| `journeyName` | `string` | Journey currently driving the page (e.g. `"Login"`, `"Register"`). `''` means the AM default journey. |

The wrappers mount client-side only: they first render once a journey step
arrives, then stay mounted through step transitions, journey switches, and the
completion redirect. On the default journey (`''`) they still render — show
your default-journey view, never a blank slot.

Everything you need inside a wrapper comes from
[`login-framework`](#module-imports-available); the shared
`CustomWrapperProps` type is also exported from there.

## Component props

### Stage component props

| Prop             | Type                                                           | Description                        |
| ---------------- | -------------------------------------------------------------- | ---------------------------------- |
| `componentStyle` | `'app' \| 'inline' \| 'modal'`                                 | Current widget form factor         |
| `form`           | `StageFormObject`                                              | Form data and field helpers        |
| `formEl`         | `HTMLFormElement \| null`                                      | Reference to the form DOM element  |
| `journey`        | `StageJourneyObject`                                           | Journey-level metadata and actions |
| `metadata`       | `Maybe<{ callbacks: CallbackMetadata[]; step: StepMetadata }>` | Step and callback metadata         |
| `step`           | `JourneyStep`                                                  | The raw Journey Client step object |

### Callback component props

| Prop                 | Type                        | Description                              |
| -------------------- | --------------------------- | ---------------------------------------- |
| `callback`           | `BaseCallback`              | The specific callback instance           |
| `callbackMetadata`   | `Maybe<CallbackMetadata>`   | Metadata for this callback               |
| `style`              | `StyleSchema`               | Style directives from the widget         |
| `selfSubmitFunction` | `Maybe<SelfSubmitFunction>` | Call to submit the form programmatically |
| `stepMetadata`       | `Maybe<StepMetadata>`       | Metadata for the current step            |

## Rules

- **Override**: set `Name` to an existing stage/callback name (e.g. `DefaultLogin`, `NameCallback`) — your component will be used instead of the core one.
- **Extend**: set `Name` to a brand-new identifier to handle a custom AM stage or custom callback node not built into the framework.
- HTML is **not required** — logic-only components (e.g. telemetry, protect callbacks) are valid.
- Component-level `<style>` is scoped and always wins over theme styles.
- You **cannot** create new server-side callback types from this directory — new callback `Name` values only work when paired with a matching custom AM node.

## Module imports available

Inside your custom component, import everything you need from the **`login-framework`** alias — a centralized set of exports from the login framework for custom components:

```ts
import {
  // UI components
  Stacked,
  Button,
  Alert,
  Form,
  T,
  CallbackMapper,
  // Utilities
  interpolate,
  textToKey,
  convertStringToKey,
  captureLinks,
  styleStore,
  // Types
  type CallbackMetadata,
  type SelfSubmitFunction,
  type StepMetadata,
  type StageFormObject,
  type StageJourneyObject,
  type Maybe,
  type StyleObject,
} from 'login-framework';
```

`login-framework` re-exports a curated subset of the login framework — you never need to reach into internal aliases like `$core`, `$components`, or `$journey` directly. The full list of available exports is documented in [`login-framework/index.ts`](./login-framework/index.ts).

**This is enforced, not just recommended.** The framework's Vite plugin scans every production file under `custom/components/` at build time and fails the build when a file imports an internal alias (`$core`, `$journey`, `$components`, `$locales`), the surface's Storybook-only entry (`login-framework/storybook`), a runtime `@forgerock/journey-client` module (type-only imports from `@forgerock/journey-client/types` are allowed), or anything resolving outside `custom/components/`. Test, mock, and Storybook story files are exempt from the scan and may import `login-framework/storybook`. If the build fails with a forbidden-import error, switch the import to `login-framework` — to request a missing export, open a PR adding it to `login-framework/index.ts`.

### Storybook-only helpers

Story and mock files have a second entry point, `login-framework/storybook`, holding the helpers that only make sense while rendering a component inside Storybook or Vitest:

```ts
import {
  createJourneyStep,
  buildCallbackMetadata,
  buildStepMetadata,
  initCheckValidation,
  initializeLinks,
  initializeStyles,
} from 'login-framework/storybook';
```

A production file importing `login-framework/storybook` fails the build. Keep these imports inside `*.story.svelte`, `*.stories.js`, and `*.mock.ts` files.

Journey Client types (callback classes, `JourneyStep`, etc.) are imported directly from `@forgerock/journey-client/types`:

```ts
import type { NameCallback, JourneyStep } from '@forgerock/journey-client/types';
```

## Hot module reloading note

The framework's Vite plugin watches `custom/components/{stages,callbacks}/`
during `pnpm dev` and regenerates `custom-registry.ts` automatically when you
add, remove, or rename a component file. The plugin is also loaded by
Storybook (`.storybook/main.js`), so generating a component while only
Storybook is running regenerates the registry the same way. Editing an
existing registered component or a wrapper hot-reloads like any other Svelte
file. If neither dev server is running, the next `pnpm dev`, `pnpm
build:widget`, or Storybook start regenerates on build start.
