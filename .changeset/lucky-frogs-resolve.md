---
'@forgerock/login-widget': minor
---

New `customComponents` configure option: pass `manifest` (the login app's public manifest endpoint URL, or any endpoint serving the same contract) and the widget fetches the latest published custom component bundle at configure time, so new publishes need no host change or restart. Pass `url` instead to load a bundle directly. Exactly one is required.

Bundles are ES modules loaded with `import(url)`, resolved by a host import map that pins ONE shared Svelte runtime for the app, the widget, and the custom component bundle. The npm ES module build externalizes `svelte` — hosts get it from their own dependency. Custom Components are not supported in the IIFE script-tag build: the bundle load fails there and the journey proceeds on core components.
