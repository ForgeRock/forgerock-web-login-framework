---
'@forgerock/login-widget': minor
'@forgerock/login-framework-cli': major
---

Custom component source now lives under `custom/components/{callbacks,stages,layout}`, with demos under `custom/components/demo/`. The app, widget, Storybook, registry, CLI, and MCP use that layout, and exact bare `login-framework` resolves to the curated public artifact.

The CLI reaches `1.0.0` with the GA custom component contract. Framework and CLI updates preserve the complete customer sandbox under `custom/`.

BREAKING!: Existing CLI projects require manual migration: move callback and stage directories into `custom/components/`, consolidate header and footer wrappers under `custom/components/layout/`, and replace `$login-framework` imports with exact bare `login-framework`.
