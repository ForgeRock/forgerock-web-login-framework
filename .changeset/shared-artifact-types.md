---
'@forgerock/login-widget': patch
---

Publish resolvable type declarations: the strings schema type import points at the public locale store types shipped under dist/public/. Generated declaration namespaces now use internal/public; no runtime behavior changes.
