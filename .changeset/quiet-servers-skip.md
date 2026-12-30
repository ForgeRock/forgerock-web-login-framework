---
'@forgerock/login-widget': patch
---

Custom stages, callbacks, header, and footer wrappers now load only in the browser. The login app server build fails with a message naming the component when a custom component module is included in it.
