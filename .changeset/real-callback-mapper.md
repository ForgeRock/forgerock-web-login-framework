---
'@forgerock/login-widget': patch
---

Preview and runtime callback rendering now use the same real mapper from the public artifact. The adapter forwards style, callback metadata, and step metadata. Callback self-submission only advances self-submittable steps.
