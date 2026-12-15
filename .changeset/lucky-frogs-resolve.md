---
'@forgerock/login-widget': minor
---

New `customComponents` configure option: pass `url`, the absolute URL of an external custom component bundle. The consumer application decides where that URL comes from, including a login app manifest or its own hosted bundle. The widget does not fetch manifests. Manifest resolution stays outside the widget, including server-side resolution by the login app.

Bundles are ES modules loaded with `import(url)`, resolved by a host import map that pins ONE shared Svelte runtime for the app, the widget, and the custom component bundle. The npm ES module build externalizes `svelte` — hosts get it from their own dependency. Custom Components are not supported in the IIFE script-tag build: the bundle load fails there and the journey proceeds on core components.
