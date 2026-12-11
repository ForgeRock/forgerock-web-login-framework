---
'@forgerock/login-widget': minor
'@forgerock/login-framework-cli': minor
---

Custom component source now lives under `custom/components/{callbacks,stages,layout}`, with demos under `custom/components/demo/`. The app, widget, Storybook, registry, and CLI use that layout, and exact bare `login-framework` resolves to the curated `lib/public/index.ts` entry. Existing projects must move their callback and stage directories, consolidate the header and footer wrappers under `custom/components/layout/`, and replace `$login-framework` imports with exact bare `login-framework`. The curated entry now includes wrapper props and journey-link capture, while callback rendering inherits the current widget style when no override is supplied.
