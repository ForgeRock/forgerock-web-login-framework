# Demo Components

This directory contains commented reference implementations of custom stage,
callback, and layout components. Use them as templates for your own components.
The demos are not scanned or registered by the framework.

## How to use

1. Pick the matching template:

   - `stages/custom-login/` replaces an entire stage layout
   - `callbacks/custom-name/` replaces a single callback renderer
   - `layout/header/` demonstrates a branded page header
   - `layout/footer/` demonstrates a branded page footer

2. Copy a stage or callback directory into the correct scanned location:

   ```sh
   cp -r custom/components/demo/stages/custom-login \
         custom/components/stages/my-login

   cp -r custom/components/demo/callbacks/custom-name \
         custom/components/callbacks/my-name
   ```

3. Update the copied component's `@component` header:

   - Change `Name:` to the stage or callback name you want to override or add.
   - Keep `Type:` unchanged.

4. Build the widget or start the development server:

   ```sh
   pnpm build:widget
   ```

The Vite plugin regenerates `custom-registry.ts` automatically on the next
build. A running development or Storybook server also watches the scanned
component directories.

## Layout wrappers

Layout demos are not registry components. Copy the markup and styles you want
from `layout/header/` or `layout/footer/` into the fixed customer-owned files:

- `custom/components/layout/header.svelte`
- `custom/components/layout/footer.svelte`

The wrapper files receive `journeyName` and stay mounted through journey
transitions. Edit those files directly or test their contents in your own
Storybook stories.

## Directory layout

```text
demo/
├── stages/
│   └── custom-login/
│       ├── custom-login.svelte
│       ├── custom-login.mock.ts
│       ├── custom-login.story.svelte
│       └── custom-login.stories.js
├── callbacks/
│   └── custom-name/
│       ├── custom-name.svelte
│       ├── custom-name.mock.ts
│       ├── custom-name.story.svelte
│       └── custom-name.stories.js
└── layout/
    ├── header/
    │   ├── branded-header.svelte
    │   ├── branded-header.story.svelte
    │   └── branded-header.stories.js
    └── footer/
        ├── branded-footer.svelte
        ├── branded-footer.story.svelte
        └── branded-footer.stories.js
```

Only files under `custom/components/stages/` and
`custom/components/callbacks/` are scanned for registry entries. Files under
`demo/` remain reference material.
