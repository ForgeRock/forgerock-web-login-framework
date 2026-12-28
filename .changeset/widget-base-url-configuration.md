---
'@forgerock/login-widget': minor
---

Add `serverConfig.baseUrl` and top-level `realmPath` configuration for journey requests without well-known discovery. When both URL options are present, `baseUrl` takes precedence for journeys. `wellknown` remains required for OAuth/OIDC tokens, user info, and logout.
