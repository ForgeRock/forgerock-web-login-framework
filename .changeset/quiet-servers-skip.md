---
'@forgerock/login-widget': patch
---

The compile-time custom component registry and runtime custom bundles now load only in the browser. Server-side rendering never evaluates custom stage or callback code and renders the built-in components instead.
