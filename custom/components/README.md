# Custom Components (`custom/components`)

This directory contains customer-owned journey components. Framework updates
leave everything under `custom/` unchanged, including components, layout
wrappers, demos, authoring docs, IDE config, unknown files, and future
directories. Framework-owned rendering code and the curated `login-framework`
entry live under `lib/public/`.

## Directory structure

```text
custom/
├── tsconfig.json
└── components/
    ├── stages/
    │   └── <your-stage-name>/
    │       ├── <component>.svelte
    │       ├── <utility>.ts
    │       ├── <utility>.test.ts
    │       ├── <component>.stories.js
    │       └── <component>.story.svelte
    ├── callbacks/
    │   └── <your-callback-name>/
    │       └── (same structure as above)
    ├── layout/
    │   ├── header.svelte
    │   └── footer.svelte
    └── demo/
        ├── stages/
        ├── callbacks/
        └── layout/
```

Only utility, test, and Storybook support files are optional. Every stage or
callback implementation needs a `.svelte` file. `demo/` contains reference
implementations and is not scanned for registration.

## Component format

Every stage or callback `.svelte` file must begin with an HTML comment block
that declares its type and name:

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

<!-- <style> is optional and scoped to this component -->
```

The framework's Vite plugin reads this header during development and builds. A
missing or malformed header fails the build. Header and footer wrappers are not
scanned and do not use an `@component` header.

## Component types

| Type       | What it replaces                         | Scope                     |
| ---------- | ---------------------------------------- | ------------------------- |
| `stage`    | The entire form layout for a named stage | One stage only            |
| `callback` | A specific callback type renderer        | Every occurrence globally |

Set `Name` to an existing name to override a built-in renderer. Set it to a new
stage name to render for a matching custom AM journey step. A new callback
renderer requires a custom AM node that emits that callback type; the renderer
alone cannot create a server-side callback type. HTML is optional, so logic-only
components such as telemetry callbacks are valid.

## Page header and footer wrappers

The login app renders two fixed wrappers around the journey container:

- `layout/header.svelte` above the journey
- `layout/footer.svelte` below the journey

There is exactly one wrapper per element. They have no registry lookup,
`@component` header, or selection step.

The Vite plugin seeds a missing wrapper at build start and never overwrites an
existing one. `ping-lf init` places both wrappers in a new project. `ping-lf
update` never modifies or adds files under `custom/`, including missing
wrappers. After an update, the next build seeds only missing wrappers. Customer
edits survive rebuilds and updates.

Each wrapper receives one prop:

| Prop          | Type     | Description                                                                                    |
| ------------- | -------- | ---------------------------------------------------------------------------------------------- |
| `journeyName` | `string` | Current journey, such as `"Login"` or `"Register"`. An empty string means the default journey. |

Wrappers mount client-side after the first journey step arrives. They stay
mounted through step transitions, journey switches, and completion redirects.
The default journey also renders the wrappers.

Import the wrapper contract from the curated entry:

```ts
import type { CustomWrapperProps } from 'login-framework';
```

## Stage props

| Prop             | Type                           | Description                                  |
| ---------------- | ------------------------------ | -------------------------------------------- |
| `componentStyle` | `StageProps['componentStyle']` | Current form factor: app, inline, or modal   |
| `form`           | `StageForm`                    | Form feedback and submission controls        |
| `formEl`         | `HTMLFormElement \| null`      | Reference bound to the form DOM element      |
| `journey`        | `JourneyControls`              | Journey navigation and current loading state |
| `metadata`       | `StageMetadata \| null`        | Step and callback metadata                   |
| `step`           | `JourneyStepView`              | Current journey step                         |

Submit through `form.submit()`. Treat `journey.loading` as authoritative for
in-flight submissions. When iterating callbacks, render one `CallbackMapper`
per callback with direct `callback`, `callbackMetadata`, `stepMetadata`, and
`submit` props.

## Callback props

Declare only the props your callback uses. The registry forwards recognized
props declared with `export let`.

| Prop                 | Description                                            |
| -------------------- | ------------------------------------------------------ |
| `callback`           | Callback instance supplied by Journey Client           |
| `callbackMetadata`   | `CallbackMetadataView` for this callback, when present |
| `style`              | Current framework styling configuration                |
| `selfSubmitFunction` | Guarded self-submission callback, when present         |
| `stepMetadata`       | Metadata for the current step                          |

Use callback-specific types from `@forgerock/journey-client/types`. Read and
write callback values through the callback's public methods rather than
mutating its payload.

## Framework imports

Use the exact bare `login-framework` specifier for framework values and types in
production components and wrappers. Do not import internal aliases, framework
stores, or deep framework files.

Storybook, mock, and test support files (`*.story.svelte`, `*.stories.js`,
`*.mock.ts`, and `*.test.ts`) may use host-only aliases for fixtures and setup.
Production modules must not import those files to bypass the author boundary.

```ts
import { Alert, Button, CallbackMapper, captureLinks, Form, interpolate, T } from 'login-framework';

import type {
  CallbackMetadataView,
  CustomWrapperProps,
  JourneyControls,
  JourneyStepView,
  StageForm,
  StageMetadata,
  StageProps,
} from 'login-framework';
```

The complete curated exports are defined in
[`lib/public/index.ts`](../../lib/public/index.ts), with prop contracts in
[`lib/public/prop-contracts.ts`](../../lib/public/prop-contracts.ts).

## Runtime bundles

The build-time registry documented above is one of two delivery paths. The
same components can also be built into an external bundle and loaded at
runtime by the Login App or Widget — without rebuilding the host.

Journey Client conveniences are type-only imports:

```ts
import type { NameCallback } from '@forgerock/journey-client/types';
```

Do not add a runtime `@forgerock/journey-client` import to customer source.

## Registry updates and hot reloads

The Vite plugin watches `custom/components/{stages,callbacks}/` while `pnpm dev`
or Storybook runs. Adding, removing, or renaming a component regenerates
`lib/public/journey/_utilities/registry/custom-registry.ts`. Editing a
registered component or wrapper hot-reloads normally.

The next `pnpm dev`, `pnpm build:widget`, or Storybook start also regenerates
the registry at build start.
