# [1.3.0](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.1...v1.3.0) (2024-06-05)

## 2.3.0

### Minor Changes

- [#634](https://github.com/ForgeRock/forgerock-web-login-framework/pull/634) [`649df6f`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/649df6f8dfeb3b5d5c2c0aafdcfc2bffe35beaf4) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Custom component source now lives under `custom/components/{callbacks,stages,layout}`, with demos under `custom/components/demo/`. The app, widget, Storybook, registry, CLI, and MCP use that layout, and exact bare `login-framework` resolves to the curated public artifact.

  The CLI reaches `1.0.0` with the GA custom component contract. Framework and CLI updates preserve the complete customer sandbox under `custom/`.

  BREAKING!: Existing CLI projects require manual migration: move callback and stage directories into `custom/components/`, consolidate header and footer wrappers under `custom/components/layout/`, and replace `$login-framework` imports with exact bare `login-framework`.

- [#601](https://github.com/ForgeRock/forgerock-web-login-framework/pull/601) [`4876ec5`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/4876ec58517162d655c5b6d1bb0e72eaf91a0d69) Thanks [@vatsalparikh](https://github.com/vatsalparikh)! - Add `journeyRestart.fallbackJourney` and `journeyRestart.autoRestart` to `configure()` for customizing restart behavior after start or resume failures.

- [#623](https://github.com/ForgeRock/forgerock-web-login-framework/pull/623) [`f0e8cfc`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/f0e8cfc3f4ab0ac66d96290a5cdced38d22cb27b) Thanks [@vatsalparikh](https://github.com/vatsalparikh)! - New `customComponents` configure option: pass `url`, the absolute URL of an external custom component bundle. The consumer application decides where that URL comes from, including a login app manifest or its own hosted bundle. The widget does not fetch manifests. Manifest resolution stays outside the widget, including server-side resolution by the login app.

  Bundles are ES modules loaded with `import(url)`, resolved by a host import map that pins ONE shared Svelte runtime for the app, the widget, and the custom component bundle. The npm ES module build externalizes `svelte` — hosts get it from their own dependency. Custom Components are not supported in the IIFE script-tag build: the bundle load fails there and the journey proceeds on core components.

- [#635](https://github.com/ForgeRock/forgerock-web-login-framework/pull/635) [`bb76c50`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/bb76c504c4d0855d6c052b9a13935c51d825c86c) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Add `serverConfig.baseUrl` and top-level `realmPath` configuration for journey requests without well-known discovery. When both URL options are present, `baseUrl` takes precedence for journeys. `wellknown` remains required for OAuth/OIDC tokens, user info, and logout.

### Patch Changes

- [#629](https://github.com/ForgeRock/forgerock-web-login-framework/pull/629) [`8025105`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/80251053125a0b9c4a5c11cac953edbada26ea35) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Align public stage prop contracts with the values supplied by the journey host.

- [#629](https://github.com/ForgeRock/forgerock-web-login-framework/pull/629) [`8025105`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/80251053125a0b9c4a5c11cac953edbada26ea35) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Preview and runtime callback rendering now use the same real mapper from the public artifact. Callback hydration deep-clones payloads so renderer mutations cannot change caller-owned data. The adapter forwards style, callback metadata, and step metadata. Callback self-submission only advances self-submittable steps.

- [#629](https://github.com/ForgeRock/forgerock-web-login-framework/pull/629) [`8025105`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/80251053125a0b9c4a5c11cac953edbada26ea35) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Publish resolvable type declarations: the strings schema type import points at the public locale store types shipped under dist/public/. Generated declaration namespaces now use internal/public; no runtime behavior changes.

- [#613](https://github.com/ForgeRock/forgerock-web-login-framework/pull/613) [`e936345`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/e9363457981f2ee070731778bbb46449b76f0560) Thanks [@vatsalparikh](https://github.com/vatsalparikh)! - Clear stale selection for choice, kba, confirmation, terms-conditions callbacks between consecutive steps

## 2.2.0

### Minor Changes

- [#594](https://github.com/ForgeRock/forgerock-web-login-framework/pull/594) [`e4948ff`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/e4948ffc55d1bb55653ba459c5dc985140fe8672) Thanks [@vatsalparikh](https://github.com/vatsalparikh)! - Fix journey restart after a failed suspended-journey resume (IAM-12006): a failed resume (e.g. expired suspend email link) now restarts into the correct journey — resolved from the URL or remembered per-browser (journey name and query params, persisted via `@forgerock/storage`) — instead of `start(undefined)`, which started the AM realm's default.

- [#565](https://github.com/ForgeRock/forgerock-web-login-framework/pull/565) [`bdc9c39`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/bdc9c39834548c7e4f845b2cce7b9fd240227ef5) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Add Page Node theme support. Parses a Page Node `themeId` out of the AM `stage` attribute (both the key=value and JSON shapes), adds `themeCatalog` to `configuration({ style })` keyed by IDM theme `_id`, and applies the resolved page theme over the base theme on the widget root — falling through to the base theme when the id is absent, unresolved, or no catalog was supplied. Logo height now also flows through the theme CSS var bridge via `--fr-logo-height`.

- [#602](https://github.com/ForgeRock/forgerock-web-login-framework/pull/602) [`92c979f`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/92c979f9ad69b1b4b391c69d36b3440a682107a7) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Add custom page header and footer wrappers to the login app. The app renders two fixed, user-editable files (`experimental/custom/header/header.svelte` and `experimental/custom/footer/footer.svelte`) around the journey container. Each wrapper mounts client-side only (after the first journey step, latched for the session) and receives a single `journeyName` prop — the journey currently driving the page, where `''` means the AM default journey — so wrappers can render per-journey views.

  The wrappers are generated on the first build: the framework's Vite plugin seeds any missing wrapper at build start (and on every dev-server start) and never overwrites one that exists. In `@forgerock/login-framework-cli`, `init` places the wrapper files in new projects and `update` backfills only the ones that are missing, so edits survive framework upgrades; the `generate header`/`generate footer` commands and their MCP tools are removed (headers/footers are wrapper files you edit directly, not scaffolded components). The header/footer registry types are removed in favor of the wrappers; the CLI no longer generates `custom-registry.ts` from `generate`, `init`, or `update` (or their MCP tool equivalents): the framework's Vite plugin is the single registry generator.

- [#580](https://github.com/ForgeRock/forgerock-web-login-framework/pull/580) [`bccd6db`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/bccd6dbf50faceb54ab1d2416694c35f8314830c) Thanks [@vatsalparikh](https://github.com/vatsalparikh)! - Add a `style.callbacks` option to `configure()` that carries per-callback style rules, keyed by AM callback type name — a rule list of plain string dictionaries like `{ TextOutputCallback: [{ type: '4', display: 'hidden' }] }` hides script-type output (`TextOutputCallback` with `messageType` 4), whose source the widget prints to the screen because it never executes it. Rules are passed through to the callback renderer rather than strongly typed, so new callback types can adopt the map without schema changes. Informational, warning, and error messages are unaffected.

### Patch Changes

- [#571](https://github.com/ForgeRock/forgerock-web-login-framework/pull/571) [`5a1bef8`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/5a1bef8c8eab7e45b35eb5e5280d940a1f981520) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Fix dark-mode styling on admin invite screens and keep the privacy-policy checkbox out of the tab order until a jurisdiction is selected:

  - Animated checkbox label content no longer breaks inline links out of the grid layout.
  - The privacy-policy stage's checkbox block is hidden (`tw_invisible`) until the jurisdiction select has a value, so Tab skips it.

- [#615](https://github.com/ForgeRock/forgerock-web-login-framework/pull/615) [`d761afc`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/d761afc61c9379ea2694d8b38ca51a9f8ad1c48a) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Forward the upstream AM cookie's `Max-Age` / `Expires` attributes through the Login2 app's AM proxy (authenticate route), so the browser keeps the session for as long as AM intends instead of forcing a session cookie. The `Domain` attribute remains omitted, keeping the cookie host-only for the tenant's browser.

- [#599](https://github.com/ForgeRock/forgerock-web-login-framework/pull/599) [`1a03049`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/1a03049af66560b3f115e6578db062a655393fe1) Thanks [@vatsalparikh](https://github.com/vatsalparikh)! - Honor terminal login failures: when AM resolves a destination for the journey's failure outcome (`detail.failureUrl` in the `LoginFailure` payload), the widget now completes the journey as failed instead of restarting it, letting the host app act on the failure (for example to honor `gotoOnFail`). Bare failures (wrong password) keep restarting as before.

  The login app also fixes its failure redirect: the `gotoOnFail` param is validated on the failure path (AM's `validateGoto` accepts an empty session token), the `successURL` response key is parsed with the correct casing, and a param that is not in the Validation Service no longer wins over AM's resolved failure URL — an unlisted param falls through to the payload's failure URL (e.g. a journey Failure URL node) instead of AM's default success URL.

- [#619](https://github.com/ForgeRock/forgerock-web-login-framework/pull/619) [`729e80f`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/729e80fe9fae082bfeadbc6190e386a1e61dcd08) Thanks [@ryanbas21](https://github.com/ryanbas21)! - Include Svelte as a production dependency so framework-agnostic TypeScript consumers can resolve the widget's published component declarations and instantiate `new Widget({ target, props })` without adding Svelte themselves.

- [#603](https://github.com/ForgeRock/forgerock-web-login-framework/pull/603) [`34e49f3`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/34e49f34bc1f73c55ef4301f58b4afe558155631) Thanks [@livstowe](https://github.com/livstowe)! - Add generic fallback button for custom IdPs in SelectIdP callback

- [#608](https://github.com/ForgeRock/forgerock-web-login-framework/pull/608) [`4dd3cee`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/4dd3ceee63fe3d1c2fe7b1db66c40cd14ad58ea1) Thanks [@livstowe](https://github.com/livstowe)! - Keep generic Next buttons active so invalid submissions reveal accessible field validation without advancing the journey.

- [#582](https://github.com/ForgeRock/forgerock-web-login-framework/pull/582) [`0a3b7ad`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/0a3b7adb8b3ce1f172eb80f84dcd0ea31c1fe2b0) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Move logo theming from inline `style` attributes to root-level CSS custom properties, so every themed value flows through one mechanism:

  - New `applyLogoVars` effect writes consumer logo config (`configure({ style: { logo } })`) as `--fr-logo-light-fallback`, `--fr-logo-dark-fallback`, `--fr-logo-height`, and `--fr-logo-width` on the widget root, re-applied after every theme pass.
  - `.dialog-logo` / `.dialog-logo_dark` consume the fallback chain from the default theme CSS; the light/dark primary slots (`--logo-light` / `--logo-dark`) stay owned by the IDM/page-node theme, which now wins over static config.
  - Inline logo `style` blocks (and `encodeCssUrl` usage) removed from the dialog composition, the login/generic stages, and the login-app admin-invite stages.
  - Logo width can now be configured via `style.logo.width` (new `--fr-logo-width` var); the default height fallback is `72px`.
  - Invalid logo URLs (`style.logo.light` / `style.logo.dark`) are now dropped by config validation the same way as IDM theme logo URLs; valid values are `https://` URLs, `data:image/` URIs, or root-relative paths (leading `/`). A dropped value now also logs a console warning naming the config path and the rejected value, so consumers get a diagnostic when a previously-accepted logo URL form is rejected.
  - Height and width of `0` are honored as configured (`0px`) rather than falling back to the default, matching the IDM theme `logoHeight` convention.
  - Stage-rendered logos keep the pre-var inline defaults: 200px width when no width is configured, and the dialog header logo keeps stretching to the header height. Modal dialogs rendered without a header keep filling their container: the no-header logo falls back to `100%` of its `tw_h-32` container when no height is configured.

- [#578](https://github.com/ForgeRock/forgerock-web-login-framework/pull/578) [`095a5b2`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/095a5b28790e48b3b7c32ea45655f2ba782f395e) Thanks [@vatsalparikh](https://github.com/vatsalparikh)! - Add a localized Start Over action to the default OTP stage.

- [#615](https://github.com/ForgeRock/forgerock-web-login-framework/pull/615) [`d761afc`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/d761afc61c9379ea2694d8b38ca51a9f8ad1c48a) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Add a 2s upstream timeout to the Login2 app's AM proxy routes (authenticate, authorize, end-session, sessions, revoke, tokens, userinfo). A hung AM connection now fails fast with a 504 instead of pinning the SvelteKit request open, matching the existing session-validation timeout. The timeout covers the full upstream exchange, connection and response headers through the body, and the proxy routes now relay the upstream status code instead of always returning 200. An AM endpoint that cannot be reached at all (DNS failure, refused connection, TLS error) returns a 502 with an `upstream_unavailable` error body, and the synthesized timeout response now carries a JSON content-type.

- [#502](https://github.com/ForgeRock/forgerock-web-login-framework/pull/502) [`4200def`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/4200def82506c07fd7a3f1cd66ba29828b3be778) Thanks [@livstowe](https://github.com/livstowe)! - Remove the unused `APP_DOMAIN` export from `core/constants.ts`. It had no importers in the widget, the dev app, or the E2E suites; `AM_DOMAIN` (extracted from `FR_AM_URL`) remains the supported way to derive the AM host. No runtime behavior changes.

- [#608](https://github.com/ForgeRock/forgerock-web-login-framework/pull/608) [`4dd3cee`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/4dd3ceee63fe3d1c2fe7b1db66c40cd14ad58ea1) Thanks [@livstowe](https://github.com/livstowe)! - Keep idle form buttons active with accessible validation feedback; preserve required consent, complete invite codes, and busy duplicate-submission guards.

## 2.1.0

### Minor Changes

- [#539](https://github.com/ForgeRock/forgerock-web-login-framework/pull/539) [`70d9d4d`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/70d9d4db0f62ae466df9cf4d2ee3236ee90dccc2) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Add LinkedIn and Microsoft Entra ID as OOTB identity providers in the SelectIdP callback.

  - LinkedIn: matches `buttonDisplayName` containing `'LinkedIn'`, renders branded button with `#0077b5` background and the LinkedIn "in" logo.
  - Microsoft/Entra ID: matches `buttonDisplayName` containing `'Microsoft'`, renders branded button with `#0072c6` background and the 4-color Microsoft squares logo.
  - Dark mode variants for both providers follow the existing pattern (white background, brand-color text).
  - Unknown providers continue to render nothing — no change to existing fallback behavior.

### Patch Changes

- [#569](https://github.com/ForgeRock/forgerock-web-login-framework/pull/569) [`758d6fe`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/758d6fe0ee3512618f4e6e93763261312f94c9c8) Thanks [@vatsalparikh](https://github.com/vatsalparikh)! - Fix silent token renewal to use explicit PKCE authorize+exchange flow:

  - Removes hardcoded `backgroundRenew: true` from `token.get()`. The widget no longer passes that option to the OIDC client.
  - Adds `background()` and `exchange()` to the OAuth store. After a journey completes, the widget calls `authorize.background()` to obtain an auth code, stores it transiently, then calls `token.exchange()` to exchange it for tokens. Previously this was handled opaquely inside the SDK via `backgroundRenew`.
  - `OAuthTokenStoreValue` gains `code: string | null` and `state: string | null` fields that carry the auth code between the two steps. Both are `null` in all other states.
  - `initialize()` now receives the full `oidcClient` config (instead of `GetTokensOptions`) so `authorizeOptions` (`clientId`, `redirectUri`, `scope`, `loginHint`, `acrValues`, `query`) are forwarded correctly to both `authorize.background()` and `token.get()`.

- [#563](https://github.com/ForgeRock/forgerock-web-login-framework/pull/563) [`14e6c66`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/14e6c66eab5ff0595273e88e7dc7c13f10de9edc) Thanks [@vatsalparikh](https://github.com/vatsalparikh)! - Restore v1.3.0 config parity and expose OIDC passthrough options:

  - `logger` — forwarded to both clients. `logger.level` gates verbosity (replaces the removed `logLevel`); `logger.custom` redirects log output to your own sink.
  - `middleware` — request middleware forwarded to both clients (v2 `(req, action, next) => void` shape).
  - `serverConfig` — replaces the flat `wellknown` string; now `{ wellknown: string }` to match SDK shape. Pass `serverConfig: { wellknown: '<url>' }`.
  - `storage` — top-level token storage config; a `type` discriminated union of `'localStorage'`/`'sessionStorage'` (required `name`, optional `prefix`) or `'custom'` (required `name` and `{ get, set, remove }` sink).
  - `oidcClient.oauthThreshold` — token refresh threshold (ms).
  - `oidcClient.par` — use Pushed Authorization Requests.
  - `oidcClient.loginHint`, `oidcClient.acrValues`, `oidcClient.query` — bridged onto the silent token-renewal request (`token.get`).

## 2.0.0

### Major Changes

- [#552](https://github.com/ForgeRock/forgerock-web-login-framework/pull/552) [`6758e54`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/6758e540ebd4a739d00db6e817442c254d0a5fa4) Thanks [@vatsalparikh](https://github.com/vatsalparikh)! - Migrate OAuth/OIDC, user info, and logout from `@forgerock/javascript-sdk` to `@forgerock/oidc-client`, and Ping Protect from `@forgerock/ping-protect` to `@forgerock/protect`. `@forgerock/javascript-sdk` is no longer a dependency.

  The synchronous `configuration()` export is replaced by an async `configure()`. Call and `await` it once with your settings — the two-step `configuration().set(...)` pattern is removed.

- [#468](https://github.com/ForgeRock/forgerock-web-login-framework/pull/468) [`89ae057`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/89ae057d5b203499e3a3266289dde9eea7ce14a5) Thanks [@vatsalparikh](https://github.com/vatsalparikh)! - Migrate the journey flow implementation from `@forgerock/javascript-sdk` to `@forgerock/journey-client`.

### Minor Changes

- [#478](https://github.com/ForgeRock/forgerock-web-login-framework/pull/478) [`3d52dfc`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/3d52dfc92ae66a8ef2d51fa39e15cce77586415e) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Add invisible reCAPTCHA v2, invisible hCaptcha, and reCAPTCHA Enterprise support.

  - Support invisible mode for both Google reCAPTCHA v2 and hCaptcha via `await configure({ captcha: { mode: 'invisible' } })`.
  - Add `ReCaptchaEnterpriseCallback` handler for AM journeys using the Enterprise CAPTCHA node — renders visible checkbox or score-based invisible flow automatically from callback data.
  - Add `resolveGrecaptcha()` helper that prefers `window.grecaptcha.enterprise` and falls back to classic `window.grecaptcha`, keeping existing consumers with migrated keys working without changes.
  - Show inline `<Alert type="error">` on CAPTCHA failure or expiry for invisible modes.
  - Fix `renderCaptcha` to accept an optional `elementId` param to avoid DOM id collisions between classic and Enterprise components.

- [#458](https://github.com/ForgeRock/forgerock-web-login-framework/pull/458) [`b0db37f`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/b0db37f0d7cda840b4748e977e71247cb54bd8d6) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Add support for custom callback and stage components.

- [#450](https://github.com/ForgeRock/forgerock-web-login-framework/pull/450) [`2265fd7`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/2265fd7f77cea57cb0b77f701a4c16e80a9d44f1) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Add `TextInputCallback` support in the login widget callback renderer.

  - Map and render `TextInputCallback` using existing text input composition patterns.
  - Include callback metadata handling so steps treat `TextInputCallback` as required user input.
  - Add Storybook coverage and Playwright E2E coverage for submit flow and TextInput edge cases.

- [#470](https://github.com/ForgeRock/forgerock-web-login-framework/pull/470) [`b2bec85`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/b2bec85a8187ef4d4621e5215cf779d8faf52763) Thanks [@vatsalparikh](https://github.com/vatsalparikh)! - Autofill with passkeys for Webauthn journeys

- [#520](https://github.com/ForgeRock/forgerock-web-login-framework/pull/520) [`9355ed1`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/9355ed1e6aea497b47c02c23beb7e80fe00bb440) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Add IDM theming support. Consumers can now pass a `theme` object to `await configure({ style: { theme } })` to apply design tokens as CSS custom properties on the widget root. Supports `primaryColor`, `secondaryColor`, `backgroundColor`, `linkColor`, `linkActiveColor`, `fontFamily`, `buttonBorderRadius`, `cardBorderRadius`, `cardBgColor`, `inputBgColor`, `inputBorderColor`, `inputLabelColor`, `inputTextColor`, `inputFocusRingColor`, `selectAccentColor`, `selectHoverBgColor`, `cardTextColor`, `bodyTextColor`, `buttonTextColor`, `buttonFocusRingColor`, `logo`, `logoHeight`, and `primaryOffColor`. The Login App SSR layer fetches theme values from the IDM `/openidm/config/ui/themerealm` endpoint automatically.

- [#516](https://github.com/ForgeRock/forgerock-web-login-framework/pull/516) [`ad1b599`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/ad1b599dfd2ac2ca586670c2dc3c52c502241591) Thanks [@vatsalparikh](https://github.com/vatsalparikh)! - Add dedicated stage for PingOne AIC admin registration flow (welcome, OTP verify, privacy policy, invalid invite).

- [#400](https://github.com/ForgeRock/forgerock-web-login-framework/pull/400) [`5f8b168`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/5f8b16811d3a4fd79f7b7f11501a8c6b34f0c119) Thanks [@ryanbas21](https://github.com/ryanbas21)! - Migrate to Svelte 5, pnpm monorepo architecture, and fix published type declarations

  - Upgrade Svelte from v3/v4 to v5 with backward-compatible legacy mode
  - Restructure project into pnpm workspaces: `packages/login-widget`, `apps/login-app`, `e2e/`, `core/`
  - Fix published type declarations by namespacing core types under `dist/core/` with correct relative paths
  - Upgrade Storybook from v7 to v10
  - Replace Rollup with Vite for all builds
  - Overhaul CI pipeline for pnpm strict dependency isolation

- [#471](https://github.com/ForgeRock/forgerock-web-login-framework/pull/471) [`e574fab`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/e574fab429b8137900350d6d74b285b7b32cf670) Thanks [@ryanbas21](https://github.com/ryanbas21)! - Upgrade `zod` from `3.22.4` to `^4.3.6` and `xss` from `1.0.14` to `^1.0.15`.

  - Migrate `core/sdk.config.ts` config schema to Zod v4: replace the removed
    `z.function().args().returns()` schema form with `z.custom<Fn>()` for the
    `callbackFactory`, `middleware`, and `tokenStore` function validators;
    collapse the `z.nativeEnum(CallbackType)` validator (which was part of the
    removed `z.function().args()` chain) into `z.custom<CallbackFactoryFn>()`; collapse
    `{ invalid_type_error, required_error }` into the unified `error`
    callback.
  - Migrate `core/_utilities/i18n.utilities.ts` to the two-argument
    `z.record(keySchema, valueSchema)` form required by v4.
  - The inferred public config surface (`z.infer<typeof partialConfigSchema>`)
    is preserved; no behavior change at runtime.

- [#549](https://github.com/ForgeRock/forgerock-web-login-framework/pull/549) [`df7c4db`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/df7c4db7ba80215c7982f671df141b644a92bfe0) Thanks [@vatsalparikh](https://github.com/vatsalparikh)! - WebAuthn: consume Ping SDK 2.1 API and honor AM-configured autocomplete values on the username input.

### Patch Changes

- [#542](https://github.com/ForgeRock/forgerock-web-login-framework/pull/542) [`d9c12ab`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/d9c12ab4f039e4883aa7c338141b6b6dc02874ff) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Fix Alert:Info visual regression (green background in light mode, black background in dark mode) caused by additive CSS `calc()` lightness offsets becoming active once `--tw-colors-*` custom properties were injected by the IDM theming feature. Replaced the three broken additive expressions with multiplicative `calc(var(--l) * factor)` that replicates the `color` library's relative `lighten`/`darken` math correctly for any token value.

- [#446](https://github.com/ForgeRock/forgerock-web-login-framework/pull/446) [`16d48f3`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/16d48f3a93dc34733e9b6fc410ff50630890ed11) Thanks [@SteinGabriel](https://github.com/SteinGabriel)! - Fix English locale copy: authenticator typo and grammar wording updates.

- [#489](https://github.com/ForgeRock/forgerock-web-login-framework/pull/489) [`eef8b31`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/eef8b31b713b5f88f06375d76970ad87235bc6ac) Thanks [@vatsalparikh](https://github.com/vatsalparikh)! - Add dedicated MFA enrollment and recovery codes stages for multi-factor setup journeys, including a new `mfa-enrollment.svelte` stage that handles the MFA setup text-output callback script and a `recovery-codes.svelte` stage that displays one-time recovery codes after MFA registration.

- [#543](https://github.com/ForgeRock/forgerock-web-login-framework/pull/543) [`46fa2c7`](https://github.com/ForgeRock/forgerock-web-login-framework/commit/46fa2c70ff0820b7146c29ef27eed6ec9bb01a2f) Thanks [@vatsalparikh](https://github.com/vatsalparikh)! - Adopt journey-client 2.1: import types from the package instead of deriving them, include login failure type and remove resume() URL-parsing.

### Bug Fixes

- **add loglevel to widget config:** widget config to support loglevel option ([db864e9](https://github.com/forgerock/forgerock-web-login-framework/commit/db864e9964018f0aa3e51cea90c126f2e8800d86))
- **update-zod-config:** zod-config-literals ([37bfde6](https://github.com/forgerock/forgerock-web-login-framework/commit/37bfde63d226c53f2888dcfaad7e6e9ef24eaeba))

### Features

- adds virtual authenticators ([ec73811](https://github.com/forgerock/forgerock-web-login-framework/commit/ec73811bb763df41137afb6c461a51b8a961b93b))
- **ping-protect:** implement-ping-protect ([27993c6](https://github.com/forgerock/forgerock-web-login-framework/commit/27993c600836da0dc8e9a2b9030c875a264c4927))
- **recoverycodes:** add-devicename-to-recoverycodes-page ([3b728a3](https://github.com/forgerock/forgerock-web-login-framework/commit/3b728a37b4cbd6c7573f375b435fe67a62f3fc13))

# [1.3.0-beta.2](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.3.0-beta.1...v1.3.0-beta.2) (2024-05-28)

### Bug Fixes

- **update-zod-config:** zod-config-literals ([37bfde6](https://github.com/forgerock/forgerock-web-login-framework/commit/37bfde63d226c53f2888dcfaad7e6e9ef24eaeba))

# [1.3.0-beta.1](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.1...v1.3.0-beta.1) (2024-05-28)

### Bug Fixes

- **add loglevel to widget config:** widget config to support loglevel option ([db864e9](https://github.com/forgerock/forgerock-web-login-framework/commit/db864e9964018f0aa3e51cea90c126f2e8800d86))

### Features

- adds virtual authenticators ([ec73811](https://github.com/forgerock/forgerock-web-login-framework/commit/ec73811bb763df41137afb6c461a51b8a961b93b))
- **ping-protect:** implement-ping-protect ([27993c6](https://github.com/forgerock/forgerock-web-login-framework/commit/27993c600836da0dc8e9a2b9030c875a264c4927))
- **recoverycodes:** add-devicename-to-recoverycodes-page ([3b728a3](https://github.com/forgerock/forgerock-web-login-framework/commit/3b728a37b4cbd6c7573f375b435fe67a62f3fc13))

# [1.3.0-beta.1](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.1...v1.3.0-beta.1) (2024-05-22)

### Features

- adds virtual authenticators ([ec73811](https://github.com/forgerock/forgerock-web-login-framework/commit/ec73811bb763df41137afb6c461a51b8a961b93b))
- **ping-protect:** implement-ping-protect ([27993c6](https://github.com/forgerock/forgerock-web-login-framework/commit/27993c600836da0dc8e9a2b9030c875a264c4927))
- **recoverycodes:** add-devicename-to-recoverycodes-page ([3b728a3](https://github.com/forgerock/forgerock-web-login-framework/commit/3b728a37b4cbd6c7573f375b435fe67a62f3fc13))

# [1.3.0-beta.1](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.1...v1.3.0-beta.1) (2024-05-22)

### Features

- adds virtual authenticators ([ec73811](https://github.com/forgerock/forgerock-web-login-framework/commit/ec73811bb763df41137afb6c461a51b8a961b93b))
- **ping-protect:** implement-ping-protect ([27993c6](https://github.com/forgerock/forgerock-web-login-framework/commit/27993c600836da0dc8e9a2b9030c875a264c4927))
- **recoverycodes:** add-devicename-to-recoverycodes-page ([3b728a3](https://github.com/forgerock/forgerock-web-login-framework/commit/3b728a37b4cbd6c7573f375b435fe67a62f3fc13))

# [1.3.0-beta.1](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.1...v1.3.0-beta.1) (2024-05-22)

### Features

- adds virtual authenticators ([ec73811](https://github.com/forgerock/forgerock-web-login-framework/commit/ec73811bb763df41137afb6c461a51b8a961b93b))
- **ping-protect:** implement-ping-protect ([27993c6](https://github.com/forgerock/forgerock-web-login-framework/commit/27993c600836da0dc8e9a2b9030c875a264c4927))
- **recoverycodes:** add-devicename-to-recoverycodes-page ([3b728a3](https://github.com/forgerock/forgerock-web-login-framework/commit/3b728a37b4cbd6c7573f375b435fe67a62f3fc13))

# [1.3.0-beta.1](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.1...v1.3.0-beta.1) (2024-05-22)

### Features

- adds virtual authenticators ([ec73811](https://github.com/forgerock/forgerock-web-login-framework/commit/ec73811bb763df41137afb6c461a51b8a961b93b))
- **ping-protect:** implement-ping-protect ([27993c6](https://github.com/forgerock/forgerock-web-login-framework/commit/27993c600836da0dc8e9a2b9030c875a264c4927))
- **recoverycodes:** add-devicename-to-recoverycodes-page ([3b728a3](https://github.com/forgerock/forgerock-web-login-framework/commit/3b728a37b4cbd6c7573f375b435fe67a62f3fc13))

# [1.3.0-beta.1](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.1...v1.3.0-beta.1) (2024-05-22)

### Features

- adds virtual authenticators ([ec73811](https://github.com/forgerock/forgerock-web-login-framework/commit/ec73811bb763df41137afb6c461a51b8a961b93b))
- **ping-protect:** implement-ping-protect ([27993c6](https://github.com/forgerock/forgerock-web-login-framework/commit/27993c600836da0dc8e9a2b9030c875a264c4927))
- **recoverycodes:** add-devicename-to-recoverycodes-page ([3b728a3](https://github.com/forgerock/forgerock-web-login-framework/commit/3b728a37b4cbd6c7573f375b435fe67a62f3fc13))

# [1.3.0-beta.1](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.1...v1.3.0-beta.1) (2024-05-21)

### Features

- adds virtual authenticators ([ec73811](https://github.com/forgerock/forgerock-web-login-framework/commit/ec73811bb763df41137afb6c461a51b8a961b93b))
- **ping-protect:** implement-ping-protect ([27993c6](https://github.com/forgerock/forgerock-web-login-framework/commit/27993c600836da0dc8e9a2b9030c875a264c4927))
- **recoverycodes:** add-devicename-to-recoverycodes-page ([3b728a3](https://github.com/forgerock/forgerock-web-login-framework/commit/3b728a37b4cbd6c7573f375b435fe67a62f3fc13))

# [1.2.1](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.1.0...v1.2.1) (2024-01-09)

### Bug Fixes

- accessible-fields-when-data-is-unchanged ([9f8c32e](https://github.com/forgerock/forgerock-web-login-framework/commit/9f8c32e8293035c659150e69c474b4d902703426))
- **css:** fix base css with link specificity issue ([e7d69bf](https://github.com/forgerock/forgerock-web-login-framework/commit/e7d69bf3675d175628afe284bc3d94c07ff370ab))
- **e2e-defaults:** improve e2e test usage convention and default redirect url ([e988eb1](https://github.com/forgerock/forgerock-web-login-framework/commit/e988eb14cd616d490ffca9e930f2b0df6f82685f))
- **e2e:** move-e2e-to-sdks-tenant ([7d151d4](https://github.com/forgerock/forgerock-web-login-framework/commit/7d151d479a5d028862281bb248bbe6032fd6e06b))
- **fixing-types:** journey-type-updates ([899d0ba](https://github.com/forgerock/forgerock-web-login-framework/commit/899d0ba7705ac586c6734bf6c30543fbbe1964fd))
- **message-node:** render-next-msg-node ([c13bf93](https://github.com/forgerock/forgerock-web-login-framework/commit/c13bf934d338cbdcfa7c35ffddd63850e832000e))
- **tests:** repair tests from tenant migration ([13f41bb](https://github.com/forgerock/forgerock-web-login-framework/commit/13f41bb50fd3909721f9c9d20a0a44f043a1ed00))
- **widget-api:** fix oauth and user disablement in journey config ([c527d38](https://github.com/forgerock/forgerock-web-login-framework/commit/c527d3806258a18e9b4a6b387e74b6e4951948d9))
- **zod:** improve the use of zod for configuration strictness ([25c330b](https://github.com/forgerock/forgerock-web-login-framework/commit/25c330b17a3289cccf8dd459f0ae71a05fd3f32a))

### Features

- **css-variables:** build initial "design tokens" for run-time customization ([d6107d8](https://github.com/forgerock/forgerock-web-login-framework/commit/d6107d8bf3a3fdfcb7151cabdeb8534557c30e57))
- **LAW:** improve rendering of TextOutputCallback's types ([0d6af68](https://github.com/forgerock/forgerock-web-login-framework/commit/0d6af682b675777af3554fafed62710bc6611020))
- **passwords-config:** add config for show password display UI ([bea26aa](https://github.com/forgerock/forgerock-web-login-framework/commit/bea26aa03aad70abf46281ab75ca8ec5396e8a4e))
- **passwords-config:** add config for show password display UI ([0c8221a](https://github.com/forgerock/forgerock-web-login-framework/commit/0c8221a3076c6f297036241e5f69a2ed712e338c))
- **recaptcha:** support-recaptcha-v2 ([3364d0f](https://github.com/forgerock/forgerock-web-login-framework/commit/3364d0f381e3cbeb07adad1ac89085cca4528fe7))
- **recaptchav3:** implement v3 for recaptcha in LAW ([7b83545](https://github.com/forgerock/forgerock-web-login-framework/commit/7b83545dc8c191e7c4a3caa0cc9eb3324b1c234c))
- **stage:** add new QR Code stage for MFA device registration ([b70bd31](https://github.com/forgerock/forgerock-web-login-framework/commit/b70bd3121474ee71ac37ebd385b17df5dc74fdab))

# [1.2.0-beta.13](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.0-beta.12...v1.2.0-beta.13) (2023-12-15)

### Features

- **passwords-config:** add config for show password display UI ([bea26aa](https://github.com/forgerock/forgerock-web-login-framework/commit/bea26aa03aad70abf46281ab75ca8ec5396e8a4e))
- **passwords-config:** add config for show password display UI ([0c8221a](https://github.com/forgerock/forgerock-web-login-framework/commit/0c8221a3076c6f297036241e5f69a2ed712e338c))

# [1.2.0-beta.12](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.0-beta.11...v1.2.0-beta.12) (2023-12-15)

### Bug Fixes

- **tests:** repair tests from tenant migration ([13f41bb](https://github.com/forgerock/forgerock-web-login-framework/commit/13f41bb50fd3909721f9c9d20a0a44f043a1ed00))

# [1.2.0-beta.11](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.0-beta.10...v1.2.0-beta.11) (2023-12-13)

### Bug Fixes

- **fixing-types:** journey-type-updates ([899d0ba](https://github.com/forgerock/forgerock-web-login-framework/commit/899d0ba7705ac586c6734bf6c30543fbbe1964fd))

# [1.2.0-beta.10](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.0-beta.9...v1.2.0-beta.10) (2023-12-12)

### Bug Fixes

- **e2e:** move-e2e-to-sdks-tenant ([7d151d4](https://github.com/forgerock/forgerock-web-login-framework/commit/7d151d479a5d028862281bb248bbe6032fd6e06b))

### Features

- **recaptchav3:** implement v3 for recaptcha in LAW ([7b83545](https://github.com/forgerock/forgerock-web-login-framework/commit/7b83545dc8c191e7c4a3caa0cc9eb3324b1c234c))

# [1.2.0-beta.9](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.0-beta.8...v1.2.0-beta.9) (2023-11-13)

### Bug Fixes

- **message-node:** render-next-msg-node ([c13bf93](https://github.com/forgerock/forgerock-web-login-framework/commit/c13bf934d338cbdcfa7c35ffddd63850e832000e))

# [1.2.0-beta.8](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.0-beta.7...v1.2.0-beta.8) (2023-10-26)

### Features

- **stage:** add new QR Code stage for MFA device registration ([b70bd31](https://github.com/forgerock/forgerock-web-login-framework/commit/b70bd3121474ee71ac37ebd385b17df5dc74fdab))

# [1.2.0-beta.7](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.0-beta.6...v1.2.0-beta.7) (2023-10-19)

### Bug Fixes

- **e2e-defaults:** improve e2e test usage convention and default redirect url ([e988eb1](https://github.com/forgerock/forgerock-web-login-framework/commit/e988eb14cd616d490ffca9e930f2b0df6f82685f))

# [1.2.0-beta.6](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.0-beta.5...v1.2.0-beta.6) (2023-10-19)

### Features

- **recaptcha:** support-recaptcha-v2 ([3364d0f](https://github.com/forgerock/forgerock-web-login-framework/commit/3364d0f381e3cbeb07adad1ac89085cca4528fe7))

# [1.2.0-beta.5](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.0-beta.4...v1.2.0-beta.5) (2023-10-10)

### Bug Fixes

- **zod:** improve the use of zod for configuration strictness ([25c330b](https://github.com/forgerock/forgerock-web-login-framework/commit/25c330b17a3289cccf8dd459f0ae71a05fd3f32a))

# [1.2.0-beta.4](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.0-beta.3...v1.2.0-beta.4) (2023-10-05)

### Bug Fixes

- **css:** fix base css with link specificity issue ([e7d69bf](https://github.com/forgerock/forgerock-web-login-framework/commit/e7d69bf3675d175628afe284bc3d94c07ff370ab))
- **widget-api:** fix oauth and user disablement in journey config ([c527d38](https://github.com/forgerock/forgerock-web-login-framework/commit/c527d3806258a18e9b4a6b387e74b6e4951948d9))

# [1.2.0-beta.3](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.0-beta.2...v1.2.0-beta.3) (2023-10-05)

### Features

- **css-variables:** build initial "design tokens" for run-time customization ([d6107d8](https://github.com/forgerock/forgerock-web-login-framework/commit/d6107d8bf3a3fdfcb7151cabdeb8534557c30e57))

# [1.2.0-beta.2](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.2.0-beta.1...v1.2.0-beta.2) (2023-09-19)

### Bug Fixes

- accessible-fields-when-data-is-unchanged ([9f8c32e](https://github.com/forgerock/forgerock-web-login-framework/commit/9f8c32e8293035c659150e69c474b4d902703426))

# [1.2.0-beta.1](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.1.0...v1.2.0-beta.1) (2023-09-13)

### Features

- **LAW:** improve rendering of TextOutputCallback's types ([0d6af68](https://github.com/forgerock/forgerock-web-login-framework/commit/0d6af682b675777af3554fafed62710bc6611020))

# [1.2.0](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.1.0...v1.2.0) (2023-09-12)

### Features

- **LAW:** improve rendering of TextOutputCallback's types ([0d6af68](https://github.com/forgerock/forgerock-web-login-framework/commit/0d6af682b675777af3554fafed62710bc6611020))

# [1.1.0](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.2...v1.1.0) (2023-07-27)

### Features

- **callbacks:** add-webauthn-support ([26af184](https://github.com/forgerock/forgerock-web-login-framework/commit/26af18457b466f161288e64070a317ceba50f0b0))
- **callbacks:** device-profile-node addition ([a41fa12](https://github.com/forgerock/forgerock-web-login-framework/commit/a41fa129080ae957d803b4d40b254452d25055bb))

# [1.1.0-beta.2](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.1.0-beta.1...v1.1.0-beta.2) (2023-06-22)

### Features

- **callbacks:** add-webauthn-support ([26af184](https://github.com/forgerock/forgerock-web-login-framework/commit/26af18457b466f161288e64070a317ceba50f0b0))

# [1.1.0-beta.1](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.2...v1.1.0-beta.1) (2023-06-12)

### Features

- **callbacks:** device-profile-node addition ([a41fa12](https://github.com/forgerock/forgerock-web-login-framework/commit/a41fa129080ae957d803b4d40b254452d25055bb))

## [1.0.2](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.1...v1.0.2) (2023-04-18)

### Bug Fixes

- **files:** files in package.json means it only updates whats in there ([bdc23ae](https://github.com/forgerock/forgerock-web-login-framework/commit/bdc23ae6c8030b84aea9e92db83a72bee442263a))
- **license:** fix license file ([846d4e9](https://github.com/forgerock/forgerock-web-login-framework/commit/846d4e92c6d9776aa87282eaef65f86593af031b))
- **types:** add new types file to type correction script ([2f93c6b](https://github.com/forgerock/forgerock-web-login-framework/commit/2f93c6b40932df0f69f225c39d7b843d6c614e6b))

## [1.0.2-beta.3](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.2-beta.2...v1.0.2-beta.3) (2023-04-18)

### Bug Fixes

- **types:** add new types file to type correction script ([2f93c6b](https://github.com/forgerock/forgerock-web-login-framework/commit/2f93c6b40932df0f69f225c39d7b843d6c614e6b))

## [1.0.2-beta.2](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.2-beta.1...v1.0.2-beta.2) (2023-04-17)

### Bug Fixes

- **files:** files in package.json means it only updates whats in there ([bdc23ae](https://github.com/forgerock/forgerock-web-login-framework/commit/bdc23ae6c8030b84aea9e92db83a72bee442263a))

## [1.0.2-beta.1](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.1...v1.0.2-beta.1) (2023-04-17)

### Bug Fixes

- **license:** fix license file ([846d4e9](https://github.com/forgerock/forgerock-web-login-framework/commit/846d4e92c6d9776aa87282eaef65f86593af031b))

## [1.0.1](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0...v1.0.1) (2023-04-12)

### Bug Fixes

- **readme:** fix-readme ([46f4a04](https://github.com/forgerock/forgerock-web-login-framework/commit/46f4a04387a13557a4ce3c5e8666513748363a19))

# 1.0.0 (2023-04-11)

### Bug Fixes

- **add env in release:** we need to pass env var in release ([5162f4c](https://github.com/forgerock/forgerock-web-login-framework/commit/5162f4c8dc3bbcf5b7fec019dea87354a184a3b8))
- **add-back-css:** css was removed ona ccident ([ba024f3](https://github.com/forgerock/forgerock-web-login-framework/commit/ba024f338a978c60a965230d95defdc95c7a4b3b))
- addresses bugs fixes reported in beta testing and doc changes for new api ([10c4b05](https://github.com/forgerock/forgerock-web-login-framework/commit/10c4b05579bb5c5921567fdedc95a5bef4a9aa7b))
- **animations:** improve checkbox and radio animations ([46017da](https://github.com/forgerock/forgerock-web-login-framework/commit/46017daac6f63f9f05a845475af2850b71f7cb38))
- **api:** fix locale api crashing on unsupported locale ([4ddf2c2](https://github.com/forgerock/forgerock-web-login-framework/commit/4ddf2c253503b38eec3d421f520b1a6f3d62cf89))
- **build:** fix build, type and test issues ([bee9d8f](https://github.com/forgerock/forgerock-web-login-framework/commit/bee9d8f997f4713ab76cbaa21f2f1db8160c3fe8))
- **ci:** fix ci semantic release ([fde147f](https://github.com/forgerock/forgerock-web-login-framework/commit/fde147f027afaf109a74695097515fdf2ff15306))
- **circular-deps:** stage and callbacks had circular deps ([46cfea9](https://github.com/forgerock/forgerock-web-login-framework/commit/46cfea904da28cd20ecf0e222e4b1a77acf7a38e))
- **configuration:** improve handling and reporting of missing configuration ([a611623](https://github.com/forgerock/forgerock-web-login-framework/commit/a611623d7c33b0af18483ccad81a8725e461be65))
- **confirm-input:** make confirm input required when password is filled ([0c8325c](https://github.com/forgerock/forgerock-web-login-framework/commit/0c8325cd2e0a9959c3a88b2e4aa8abd6e931456b))
- **david-feedback:** fix two issue caught by David ([8eca36e](https://github.com/forgerock/forgerock-web-login-framework/commit/8eca36eda76993cb5161fae48997dada0f7bbcea))
- **docs:** force-release ([c0b7219](https://github.com/forgerock/forgerock-web-login-framework/commit/c0b7219352aeb12276f15df676b961a8f4a55d80))
- **e2e:** fix inline e2e to use login, not registration ([6a5af0f](https://github.com/forgerock/forgerock-web-login-framework/commit/6a5af0f3c6262926fbf3b6df346b040bb88cbeac))
- **env to release step:** add env to release step build ([c1bb60b](https://github.com/forgerock/forgerock-web-login-framework/commit/c1bb60bc44e712131e10ac7a662b612880d7091d))
- **feedback:** address ryan's PR feedback ([2186f8a](https://github.com/forgerock/forgerock-web-login-framework/commit/2186f8a9b433c6b7ab234f434991749a31901877))
- **fix-release:** release semantic is now on 18 so we are moving the engine to support 18 ([0340f01](https://github.com/forgerock/forgerock-web-login-framework/commit/0340f012613a531e982d19bf34af795db1d1ad13))
- fixes journey persistence, authorize throwing error, font issue ([6923699](https://github.com/forgerock/forgerock-web-login-framework/commit/69236995211c61b14aad3e1220fe156fc64bdaa5))
- **fixing release:** commit the correct assets hopefully ([1df4f27](https://github.com/forgerock/forgerock-web-login-framework/commit/1df4f279debc05952de7eb936b04a5be4bf9dd65))
- **index.svelte:** bind http client to request ([460a826](https://github.com/forgerock/forgerock-web-login-framework/commit/460a8269834be31e044fe1239db628b0c28d856b))
- **journey:** improve journey typings ([51c8a86](https://github.com/forgerock/forgerock-web-login-framework/commit/51c8a8661e0756b50fefee916d16c2bee7171e5d))
- **journeys:** fix stages, journey restarts & config, policy display, remove restart after logout ([ac0c9aa](https://github.com/forgerock/forgerock-web-login-framework/commit/ac0c9aaccf0359c36614a6199af7a64cfa9615e2))
- links were required which makes zod throw an error in prod! ([125be19](https://github.com/forgerock/forgerock-web-login-framework/commit/125be19abe9876e18bce7d56d84879bfd611d856))
- **lint:** fixing lint and prettier issues ([c697d0f](https://github.com/forgerock/forgerock-web-login-framework/commit/c697d0f14dc09888a66a7f74626d6678a833ab3c))
- **locale:** switch from dynamic imports to page endpoints ([0797d75](https://github.com/forgerock/forgerock-web-login-framework/commit/0797d75a1991862aebd987c0eb3a44c61b63abc0))
- **login-failure:** handle 500 failures within login store ([90fb461](https://github.com/forgerock/forgerock-web-login-framework/commit/90fb461e2598f929e4b418c9794f8b085e433e54))
- **move-readme-with-sh:** move the readme file in exec prepare step ([6640112](https://github.com/forgerock/forgerock-web-login-framework/commit/6640112e7c86879b18e25018bb28b98e689df1ad))
- **package.json:** fix-export-syntax ([a421492](https://github.com/forgerock/forgerock-web-login-framework/commit/a4214926531424013c151169727bb59bd7661a1b))
- **package/package.json:** we lost the package.json in package dir ([4790dd1](https://github.com/forgerock/forgerock-web-login-framework/commit/4790dd11925c8d629fe6bd5b36781ef19328824b))
- **password:** fix password confirmation reset and validation failures ([5b7d039](https://github.com/forgerock/forgerock-web-login-framework/commit/5b7d039ed8feb7eb7053b6818425c9a32b0e667c))
- **password:** fix password confirmation reset and validation failures ([181c67e](https://github.com/forgerock/forgerock-web-login-framework/commit/181c67e475f712a131383317707f3760af2d099d))
- **policies:** fixing the policy rendering and logic ([569f8b1](https://github.com/forgerock/forgerock-web-login-framework/commit/569f8b11cc6277903f5105230cd63aecbcf9fb5f))
- **readme:** address feedback from SDKS-2070 ([c83c768](https://github.com/forgerock/forgerock-web-login-framework/commit/c83c768e28023a70f3997e1e10d172be30387188))
- **readme:** improve README.md for beta testing ([bf13af6](https://github.com/forgerock/forgerock-web-login-framework/commit/bf13af6074f0b1eaa49be6ee1b2a890a2579845b))
- **release-process:** husky breaks ci commits so we should disable it ([604783b](https://github.com/forgerock/forgerock-web-login-framework/commit/604783ba2f9cf5347079379bd4277707d1619bbc))
- **release:** fix semantic release github by using this branch while the merge happens ([6591d84](https://github.com/forgerock/forgerock-web-login-framework/commit/6591d84b17af5b969bb93f16881ec04bc50413d1))
- **root:** update publishing to add readme and changelog ([568ee71](https://github.com/forgerock/forgerock-web-login-framework/commit/568ee71245737a15b4ecb6637271e671e4cc8a4f))
- **ssr:** temporarily remove initialization of journey on server ([c231256](https://github.com/forgerock/forgerock-web-login-framework/commit/c231256c9ba33bdcadcdaedc58f77d8a7218eee0))
- **storybook:** fix step components in storybook ([2a6df62](https://github.com/forgerock/forgerock-web-login-framework/commit/2a6df6259179921f4523db6c4f9c33c287df8736))
- **style-e2e:** fix style for kba and fix e2e tests ([4d55431](https://github.com/forgerock/forgerock-web-login-framework/commit/4d55431a60ecdffea196dc8eb2c14d5f9c290e6c))
- **style:** reworking application of headers and footers of widget ([1aa8306](https://github.com/forgerock/forgerock-web-login-framework/commit/1aa8306366127e38145fb6e69298da160349cd0e))
- **style:** reworking application of headers and footers of widget ([bca81ca](https://github.com/forgerock/forgerock-web-login-framework/commit/bca81ca7286612c1ebe73151f8788ebdbda1d92a))
- **tests:** fix i18n bugs breaking e2e ([a852c04](https://github.com/forgerock/forgerock-web-login-framework/commit/a852c04cc7444d57c37890323bc4daa982d94290))
- **types.ts:** rename the types file where we missed it and fix release ([6071603](https://github.com/forgerock/forgerock-web-login-framework/commit/6071603026ed2134da036c14de0be1d416708fe1))
- **types:** fix runtime and compile-time type bugs in widget API ([3ee678d](https://github.com/forgerock/forgerock-web-login-framework/commit/3ee678d512cfd2f2de76b158f3493edd8428759f))
- **types:** use Maybe as Ryan suggested ([1d78fa7](https://github.com/forgerock/forgerock-web-login-framework/commit/1d78fa77fc3596e123958fb31eee2905059c96a1))
- **typings-buttons:** fixed a few typings and changed custom css for button ([26059fc](https://github.com/forgerock/forgerock-web-login-framework/commit/26059fcecb4d9440e7bcb60df6e6102ae81a3e77))
- **update-rollup:** es only locally, cjs in CI for release ([40a2f55](https://github.com/forgerock/forgerock-web-login-framework/commit/40a2f55887c9c5b7ed7eef47339c035d6c766afe))
- **validations:** policy validation and error messaging ([306d2db](https://github.com/forgerock/forgerock-web-login-framework/commit/306d2dbc14e03db4a144bd5437756c4246ca5a5d))
- **widget-css:** add css as export ([084854d](https://github.com/forgerock/forgerock-web-login-framework/commit/084854dfb8a8b4cce42800753caf6377ff8956c9))
- **widget-journey-callback:** decrease coupling between components ([7bc3c4e](https://github.com/forgerock/forgerock-web-login-framework/commit/7bc3c4e60eed5c61b8fe96baeeddb58e5aefb8a5))
- **widget:** update-package-lock ([ac58f93](https://github.com/forgerock/forgerock-web-login-framework/commit/ac58f938a3ac7810cf0e6806d43f54493a19216f))

### Features

- add support to e2e for social login and otp ([11c4153](https://github.com/forgerock/forgerock-web-login-framework/commit/11c41530878e28fe44023e147905ec73fd3f5b04))
- **animated:** add focus indicator for animated radio and checkbox ([939d8b1](https://github.com/forgerock/forgerock-web-login-framework/commit/939d8b117e4b46e5c6f8809a7deba99128d2d9bc))
- **callbacks:** add hidden-value callback and radio option for choice ([090e35c](https://github.com/forgerock/forgerock-web-login-framework/commit/090e35c2df50fd7e0aac1a9eb499418ebc28b70d))
- **callbacks:** add social login providers ([b93edf7](https://github.com/forgerock/forgerock-web-login-framework/commit/b93edf7adb08eff698ae1009b280e663175ec8d1))
- **callbacks:** add social login support ([651e691](https://github.com/forgerock/forgerock-web-login-framework/commit/651e691228446c65d55746420bc9113a65c4d5b4))
- **callbacks:** added support for confirmation, choice and password with stage metadata ([3a296d7](https://github.com/forgerock/forgerock-web-login-framework/commit/3a296d7c666d8e902a3b18ab830a31a734b06d6f))
- **callbacks:** adjust T&C callback to address Friday's feedback ([6b54121](https://github.com/forgerock/forgerock-web-login-framework/commit/6b54121ad877d4f97c3c41ab56cfbfaa5b4b9656))
- **callbacks:** display link to terms and conditions ([419eab0](https://github.com/forgerock/forgerock-web-login-framework/commit/419eab09fee6bf826212ab1ddf221b63363ed65e))
- **callbacks:** text-output and confirmation callback complete ([5476f4e](https://github.com/forgerock/forgerock-web-login-framework/commit/5476f4eba986cd0b975b63728be365d547395a24))
- **checkbox:** add animated checkbox composition ([c5cc218](https://github.com/forgerock/forgerock-web-login-framework/commit/c5cc2181e3e583050abfe673c2c981b4fa961e1c))
- **close-style:** add autoClose event and fix CSS for KBA ([d8f55f8](https://github.com/forgerock/forgerock-web-login-framework/commit/d8f55f8e2dea864969f5da038d4341d88f0706d2))
- **components:** start simple component development ([4dc8d2c](https://github.com/forgerock/forgerock-web-login-framework/commit/4dc8d2c44bd64b31d242f0eca668b3c6db3e5898))
- **config:** add ability to configure widget outside of Widget instantiation ([892a40e](https://github.com/forgerock/forgerock-web-login-framework/commit/892a40e4900650bf435d1062e1f6a6d255445fa4))
- **core:** add primitives, stories, tests, a11y ([e8f94ee](https://github.com/forgerock/forgerock-web-login-framework/commit/e8f94eec0d506d6516097a4274b82f2c5f339e26))
- **default-theme:** create default theme, primitives only ([0e84a29](https://github.com/forgerock/forgerock-web-login-framework/commit/0e84a296c27db35bac44f0f8ca60d2c9f730521b))
- **docs:** add docs site internally to project ([d553a12](https://github.com/forgerock/forgerock-web-login-framework/commit/d553a12099cd0ba8633328ccb913464036b880c5))
- **error-handling:** improve form error handling ([9346305](https://github.com/forgerock/forgerock-web-login-framework/commit/9346305cfeb514a118f3f432ef8e329e1479606e))
- **i18n:** adding internationalization ([2795169](https://github.com/forgerock/forgerock-web-login-framework/commit/2795169a3c78fef0b93b36d12d490753d0073128))
- **i18n:** improve internationalization ([4d95aca](https://github.com/forgerock/forgerock-web-login-framework/commit/4d95aca8eeb3116c3caf5667cfa79915f78fcf0f))
- **journey:** add configurable journeys ([96d83f4](https://github.com/forgerock/forgerock-web-login-framework/commit/96d83f440bf7799f137d7589b285c4cf1f203cfa))
- **journey:** add stage attribute metadata to existing metadata journey state ([55bbb63](https://github.com/forgerock/forgerock-web-login-framework/commit/55bbb63d79304d52764ad31905fd655d13105d39))
- **journeys:** continue configurable journey work ([1b4fb19](https://github.com/forgerock/forgerock-web-login-framework/commit/1b4fb19982690282891d99c77fa219ce7e6880f2))
- **journeys:** fixing configurable journey issues and storybook ([cb3f762](https://github.com/forgerock/forgerock-web-login-framework/commit/cb3f7628f98f8f2a9e3ca2112254a737e12e8990))
- **journeys:** improved types for configured journeys ([86c32ec](https://github.com/forgerock/forgerock-web-login-framework/commit/86c32ec8cbf69f90ad4cb7a4cfb5d245299bce50))
- **kba:** add custom question feature ([8a71aa9](https://github.com/forgerock/forgerock-web-login-framework/commit/8a71aa9f108acf0d7d3f8f64b420ebf3c28cd0cf))
- **logo:** add logo support ([e9e2b18](https://github.com/forgerock/forgerock-web-login-framework/commit/e9e2b18e267c44cec9c0398e06283493af498a8e))
- **notify-slack:** slack notification on semantic-version-release ([d8552a0](https://github.com/forgerock/forgerock-web-login-framework/commit/d8552a03a8cfdf3ce4f484e5de57c2a74ae26c5d))
- **policies:** improve policy handling and IDM validation failure ([59898c2](https://github.com/forgerock/forgerock-web-login-framework/commit/59898c2cee55bf5928898f60d968198b3b1fef24))
- **quality:** improve testing and code quality ([67540b2](https://github.com/forgerock/forgerock-web-login-framework/commit/67540b284851b2b1b6afacb1d6ea7b01721bc613))
- **radio:** add standard and animated radio buttons ([9c16408](https://github.com/forgerock/forgerock-web-login-framework/commit/9c1640899d9a71f4ffd54f1afd43d8f127b8a397))
- **root:** update-package-publishing ([dd4e771](https://github.com/forgerock/forgerock-web-login-framework/commit/dd4e771dded5f7a112f4221296f1f5f07e662151))
- **self-submitting:** add self-submitting form and pollingwait support ([18e213f](https://github.com/forgerock/forgerock-web-login-framework/commit/18e213f0f72f5e4cc3fd86515c27eb3f15185395))
- **semantic-release:** semantic-release-and-ci ([61e6a64](https://github.com/forgerock/forgerock-web-login-framework/commit/61e6a64fbb7366cbbf56c9c3a2079764a5fd4eb5))
- **sessions:** clean up proxy and session mgmt ([8af4101](https://github.com/forgerock/forgerock-web-login-framework/commit/8af410185436b2623ababd97424b0a564daa0fa8))
- **ssr:** improve server-side rendering with initial call on server ([e00c633](https://github.com/forgerock/forgerock-web-login-framework/commit/e00c6339eafdf12f7022100f78d5896034ce4d02))
- **storybook:** add storybook with vite-builder ([b595db6](https://github.com/forgerock/forgerock-web-login-framework/commit/b595db6af7d134aaf3427e8102f102b2db81e2d2))
- **styles:** organize styling approach ([91e3777](https://github.com/forgerock/forgerock-web-login-framework/commit/91e37776a59b1b6c6aacb3c3dd5fa5aa59b8edb0))
- **suspended-id:** add support for suspended id ([d6d53ef](https://github.com/forgerock/forgerock-web-login-framework/commit/d6d53efe8b9d23c00fea5dec378af4449bcf25e3))
- **testing-doc:** add testing doc and improve readme ([bfd36f5](https://github.com/forgerock/forgerock-web-login-framework/commit/bfd36f55916b8b46d5b29aad7fb07ab1dbafdec6))
- text-output-support ([d88e691](https://github.com/forgerock/forgerock-web-login-framework/commit/d88e691d9a415bb22b2e3f5d82cc8acbbdb787aa))
- **theme:** add dark mode & error handling to primitives ([d885ebe](https://github.com/forgerock/forgerock-web-login-framework/commit/d885ebe9c2365163b9b5f77c6b7f8c77de319419))
- **theme:** improve input validation and error reporting ([52ed92c](https://github.com/forgerock/forgerock-web-login-framework/commit/52ed92cc610cdf0965b8fd7a1b46c9ed6a8a2ac3))
- **theme:** improve variable uses for better customization ([91980fc](https://github.com/forgerock/forgerock-web-login-framework/commit/91980fc41580d096e994171645e00251323b3684))
- upgrade-ci ([371e73f](https://github.com/forgerock/forgerock-web-login-framework/commit/371e73fe1cb05661356e9d693992a965f81440ef))
- **validation-stages:** added Zod for data validation and custom stages ([a271100](https://github.com/forgerock/forgerock-web-login-framework/commit/a271100e10529518fbe13ede800f32a3034f0ff5))
- **validation:** input errors from server and keyboard focus ([1d19af8](https://github.com/forgerock/forgerock-web-login-framework/commit/1d19af87bab258a768bf55c75476b0c38b2b3735))
- **vitest:** add vitest and fix storybook config ([2196ae0](https://github.com/forgerock/forgerock-web-login-framework/commit/2196ae0fce19ff47c4e17f743aa57477ae33f209))
- **widget-callbacks:** add inline widget and callbacks from sample apps ([62cb811](https://github.com/forgerock/forgerock-web-login-framework/commit/62cb811e3705bada9fdaeb7ba589bcbabf8ed58f))

# [1.0.0-beta.17](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0-beta.16...v1.0.0-beta.17) (2023-04-05)

### Bug Fixes

- **types.ts:** rename the types file where we missed it and fix release ([6071603](https://github.com/forgerock/forgerock-web-login-framework/commit/6071603026ed2134da036c14de0be1d416708fe1))

# [1.0.0-beta.16](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0-beta.15...v1.0.0-beta.16) (2023-03-30)

### Bug Fixes

- **confirm-input:** make confirm input required when password is filled ([0c8325c](https://github.com/forgerock/forgerock-web-login-framework/commit/0c8325cd2e0a9959c3a88b2e4aa8abd6e931456b))

# [1.0.0-beta.15](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0-beta.14...v1.0.0-beta.15) (2023-03-27)

### Bug Fixes

- **login-failure:** handle 500 failures within login store ([90fb461](https://github.com/forgerock/forgerock-web-login-framework/commit/90fb461e2598f929e4b418c9794f8b085e433e54))

# [1.0.0-beta.14](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0-beta.13...v1.0.0-beta.14) (2023-03-27)

### Bug Fixes

- **configuration:** improve handling and reporting of missing configuration ([a611623](https://github.com/forgerock/forgerock-web-login-framework/commit/a611623d7c33b0af18483ccad81a8725e461be65))

# [1.0.0-beta.13](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0-beta.12...v1.0.0-beta.13) (2023-03-27)

### Bug Fixes

- **password:** fix password confirmation reset and validation failures ([5b7d039](https://github.com/forgerock/forgerock-web-login-framework/commit/5b7d039ed8feb7eb7053b6818425c9a32b0e667c))
- **style:** reworking application of headers and footers of widget ([1aa8306](https://github.com/forgerock/forgerock-web-login-framework/commit/1aa8306366127e38145fb6e69298da160349cd0e))

# [1.0.0-beta.12](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0-beta.11...v1.0.0-beta.12) (2023-03-27)

### Bug Fixes

- **password:** fix password confirmation reset and validation failures ([181c67e](https://github.com/forgerock/forgerock-web-login-framework/commit/181c67e475f712a131383317707f3760af2d099d))

# [1.0.0-beta.11](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0-beta.10...v1.0.0-beta.11) (2023-03-27)

### Bug Fixes

- **style-e2e:** fix style for kba and fix e2e tests ([4d55431](https://github.com/forgerock/forgerock-web-login-framework/commit/4d55431a60ecdffea196dc8eb2c14d5f9c290e6c))
- **style:** reworking application of headers and footers of widget ([bca81ca](https://github.com/forgerock/forgerock-web-login-framework/commit/bca81ca7286612c1ebe73151f8788ebdbda1d92a))

# [1.0.0-beta.10](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0-beta.9...v1.0.0-beta.10) (2023-03-25)

### Bug Fixes

- **index.svelte:** bind http client to request ([460a826](https://github.com/forgerock/forgerock-web-login-framework/commit/460a8269834be31e044fe1239db628b0c28d856b))

# [1.0.0-beta.9](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0-beta.8...v1.0.0-beta.9) (2023-03-21)

### Bug Fixes

- **journeys:** fix stages, journey restarts & config, policy display, remove restart after logout ([ac0c9aa](https://github.com/forgerock/forgerock-web-login-framework/commit/ac0c9aaccf0359c36614a6199af7a64cfa9615e2))

# [1.0.0-beta.8](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0-beta.7...v1.0.0-beta.8) (2023-03-15)

### Bug Fixes

- addresses bugs fixes reported in beta testing and doc changes for new api ([10c4b05](https://github.com/forgerock/forgerock-web-login-framework/commit/10c4b05579bb5c5921567fdedc95a5bef4a9aa7b))

# [1.0.0-beta.7](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0-beta.6...v1.0.0-beta.7) (2023-03-08)

### Bug Fixes

- **add-back-css:** css was removed ona ccident ([ba024f3](https://github.com/forgerock/forgerock-web-login-framework/commit/ba024f338a978c60a965230d95defdc95c7a4b3b))

# [1.0.0-beta.6](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0-beta.5...v1.0.0-beta.6) (2023-03-07)

### Bug Fixes

- **docs:** force-release ([c0b7219](https://github.com/forgerock/forgerock-web-login-framework/commit/c0b7219352aeb12276f15df676b961a8f4a55d80))

# [1.0.0-beta.5](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0-beta.4...v1.0.0-beta.5) (2023-03-07)

### Bug Fixes

- fixes journey persistence, authorize throwing error, font issue ([6923699](https://github.com/forgerock/forgerock-web-login-framework/commit/69236995211c61b14aad3e1220fe156fc64bdaa5))

### Features

- add support to e2e for social login and otp ([11c4153](https://github.com/forgerock/forgerock-web-login-framework/commit/11c41530878e28fe44023e147905ec73fd3f5b04))

# [1.0.0-beta.4](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0-beta.3...v1.0.0-beta.4) (2023-02-22)

### Bug Fixes

- **widget-css:** add css as export ([084854d](https://github.com/forgerock/forgerock-web-login-framework/commit/084854dfb8a8b4cce42800753caf6377ff8956c9))

# [1.0.0-beta.3](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0-beta.2...v1.0.0-beta.3) (2023-02-21)

### Bug Fixes

- **package.json:** fix-export-syntax ([a421492](https://github.com/forgerock/forgerock-web-login-framework/commit/a4214926531424013c151169727bb59bd7661a1b))

# [1.0.0-beta.2](https://github.com/forgerock/forgerock-web-login-framework/compare/v1.0.0-beta.1...v1.0.0-beta.2) (2023-02-16)

### Bug Fixes

- **types:** fix runtime and compile-time type bugs in widget API ([3ee678d](https://github.com/forgerock/forgerock-web-login-framework/commit/3ee678d512cfd2f2de76b158f3493edd8428759f))
- **widget:** update-package-lock ([ac58f93](https://github.com/forgerock/forgerock-web-login-framework/commit/ac58f938a3ac7810cf0e6806d43f54493a19216f))

### Features

- **config:** add ability to configure widget outside of Widget instantiation ([892a40e](https://github.com/forgerock/forgerock-web-login-framework/commit/892a40e4900650bf435d1062e1f6a6d255445fa4))

# 1.0.0-beta.1 (2023-02-07)

### Bug Fixes

- **add env in release:** we need to pass env var in release ([5162f4c](https://github.com/forgerock/forgerock-web-login-framework/commit/5162f4c8dc3bbcf5b7fec019dea87354a184a3b8))
- **animations:** improve checkbox and radio animations ([46017da](https://github.com/forgerock/forgerock-web-login-framework/commit/46017daac6f63f9f05a845475af2850b71f7cb38))
- **api:** fix locale api crashing on unsupported locale ([4ddf2c2](https://github.com/forgerock/forgerock-web-login-framework/commit/4ddf2c253503b38eec3d421f520b1a6f3d62cf89))
- **build:** fix build, type and test issues ([bee9d8f](https://github.com/forgerock/forgerock-web-login-framework/commit/bee9d8f997f4713ab76cbaa21f2f1db8160c3fe8))
- **ci:** fix ci semantic release ([fde147f](https://github.com/forgerock/forgerock-web-login-framework/commit/fde147f027afaf109a74695097515fdf2ff15306))
- **circular-deps:** stage and callbacks had circular deps ([46cfea9](https://github.com/forgerock/forgerock-web-login-framework/commit/46cfea904da28cd20ecf0e222e4b1a77acf7a38e))
- **david-feedback:** fix two issue caught by David ([8eca36e](https://github.com/forgerock/forgerock-web-login-framework/commit/8eca36eda76993cb5161fae48997dada0f7bbcea))
- **e2e:** fix inline e2e to use login, not registration ([6a5af0f](https://github.com/forgerock/forgerock-web-login-framework/commit/6a5af0f3c6262926fbf3b6df346b040bb88cbeac))
- **env to release step:** add env to release step build ([c1bb60b](https://github.com/forgerock/forgerock-web-login-framework/commit/c1bb60bc44e712131e10ac7a662b612880d7091d))
- **feedback:** address ryan's PR feedback ([2186f8a](https://github.com/forgerock/forgerock-web-login-framework/commit/2186f8a9b433c6b7ab234f434991749a31901877))
- **fix-release:** release semantic is now on 18 so we are moving the engine to support 18 ([0340f01](https://github.com/forgerock/forgerock-web-login-framework/commit/0340f012613a531e982d19bf34af795db1d1ad13))
- **fixing release:** commit the correct assets hopefully ([1df4f27](https://github.com/forgerock/forgerock-web-login-framework/commit/1df4f279debc05952de7eb936b04a5be4bf9dd65))
- **journey:** improve journey typings ([51c8a86](https://github.com/forgerock/forgerock-web-login-framework/commit/51c8a8661e0756b50fefee916d16c2bee7171e5d))
- links were required which makes zod throw an error in prod! ([125be19](https://github.com/forgerock/forgerock-web-login-framework/commit/125be19abe9876e18bce7d56d84879bfd611d856))
- **lint:** fixing lint and prettier issues ([c697d0f](https://github.com/forgerock/forgerock-web-login-framework/commit/c697d0f14dc09888a66a7f74626d6678a833ab3c))
- **locale:** switch from dynamic imports to page endpoints ([0797d75](https://github.com/forgerock/forgerock-web-login-framework/commit/0797d75a1991862aebd987c0eb3a44c61b63abc0))
- **move-readme-with-sh:** move the readme file in exec prepare step ([6640112](https://github.com/forgerock/forgerock-web-login-framework/commit/6640112e7c86879b18e25018bb28b98e689df1ad))
- **package/package.json:** we lost the package.json in package dir ([4790dd1](https://github.com/forgerock/forgerock-web-login-framework/commit/4790dd11925c8d629fe6bd5b36781ef19328824b))
- **policies:** fixing the policy rendering and logic ([569f8b1](https://github.com/forgerock/forgerock-web-login-framework/commit/569f8b11cc6277903f5105230cd63aecbcf9fb5f))
- **readme:** address feedback from SDKS-2070 ([c83c768](https://github.com/forgerock/forgerock-web-login-framework/commit/c83c768e28023a70f3997e1e10d172be30387188))
- **readme:** improve README.md for beta testing ([bf13af6](https://github.com/forgerock/forgerock-web-login-framework/commit/bf13af6074f0b1eaa49be6ee1b2a890a2579845b))
- **release-process:** husky breaks ci commits so we should disable it ([604783b](https://github.com/forgerock/forgerock-web-login-framework/commit/604783ba2f9cf5347079379bd4277707d1619bbc))
- **release:** fix semantic release github by using this branch while the merge happens ([6591d84](https://github.com/forgerock/forgerock-web-login-framework/commit/6591d84b17af5b969bb93f16881ec04bc50413d1))
- **root:** update publishing to add readme and changelog ([568ee71](https://github.com/forgerock/forgerock-web-login-framework/commit/568ee71245737a15b4ecb6637271e671e4cc8a4f))
- **ssr:** temporarily remove initialization of journey on server ([c231256](https://github.com/forgerock/forgerock-web-login-framework/commit/c231256c9ba33bdcadcdaedc58f77d8a7218eee0))
- **storybook:** fix step components in storybook ([2a6df62](https://github.com/forgerock/forgerock-web-login-framework/commit/2a6df6259179921f4523db6c4f9c33c287df8736))
- **tests:** fix i18n bugs breaking e2e ([a852c04](https://github.com/forgerock/forgerock-web-login-framework/commit/a852c04cc7444d57c37890323bc4daa982d94290))
- **types:** use Maybe as Ryan suggested ([1d78fa7](https://github.com/forgerock/forgerock-web-login-framework/commit/1d78fa77fc3596e123958fb31eee2905059c96a1))
- **typings-buttons:** fixed a few typings and changed custom css for button ([26059fc](https://github.com/forgerock/forgerock-web-login-framework/commit/26059fcecb4d9440e7bcb60df6e6102ae81a3e77))
- **update-rollup:** es only locally, cjs in CI for release ([40a2f55](https://github.com/forgerock/forgerock-web-login-framework/commit/40a2f55887c9c5b7ed7eef47339c035d6c766afe))
- **validations:** policy validation and error messaging ([306d2db](https://github.com/forgerock/forgerock-web-login-framework/commit/306d2dbc14e03db4a144bd5437756c4246ca5a5d))
- **widget-journey-callback:** decrease coupling between components ([7bc3c4e](https://github.com/forgerock/forgerock-web-login-framework/commit/7bc3c4e60eed5c61b8fe96baeeddb58e5aefb8a5))

### Features

- **animated:** add focus indicator for animated radio and checkbox ([939d8b1](https://github.com/forgerock/forgerock-web-login-framework/commit/939d8b117e4b46e5c6f8809a7deba99128d2d9bc))
- **callbacks:** add hidden-value callback and radio option for choice ([090e35c](https://github.com/forgerock/forgerock-web-login-framework/commit/090e35c2df50fd7e0aac1a9eb499418ebc28b70d))
- **callbacks:** add social login providers ([b93edf7](https://github.com/forgerock/forgerock-web-login-framework/commit/b93edf7adb08eff698ae1009b280e663175ec8d1))
- **callbacks:** add social login support ([651e691](https://github.com/forgerock/forgerock-web-login-framework/commit/651e691228446c65d55746420bc9113a65c4d5b4))
- **callbacks:** added support for confirmation, choice and password with stage metadata ([3a296d7](https://github.com/forgerock/forgerock-web-login-framework/commit/3a296d7c666d8e902a3b18ab830a31a734b06d6f))
- **callbacks:** adjust T&C callback to address Friday's feedback ([6b54121](https://github.com/forgerock/forgerock-web-login-framework/commit/6b54121ad877d4f97c3c41ab56cfbfaa5b4b9656))
- **callbacks:** display link to terms and conditions ([419eab0](https://github.com/forgerock/forgerock-web-login-framework/commit/419eab09fee6bf826212ab1ddf221b63363ed65e))
- **callbacks:** text-output and confirmation callback complete ([5476f4e](https://github.com/forgerock/forgerock-web-login-framework/commit/5476f4eba986cd0b975b63728be365d547395a24))
- **checkbox:** add animated checkbox composition ([c5cc218](https://github.com/forgerock/forgerock-web-login-framework/commit/c5cc2181e3e583050abfe673c2c981b4fa961e1c))
- **close-style:** add autoClose event and fix CSS for KBA ([d8f55f8](https://github.com/forgerock/forgerock-web-login-framework/commit/d8f55f8e2dea864969f5da038d4341d88f0706d2))
- **components:** start simple component development ([4dc8d2c](https://github.com/forgerock/forgerock-web-login-framework/commit/4dc8d2c44bd64b31d242f0eca668b3c6db3e5898))
- **core:** add primitives, stories, tests, a11y ([e8f94ee](https://github.com/forgerock/forgerock-web-login-framework/commit/e8f94eec0d506d6516097a4274b82f2c5f339e26))
- **default-theme:** create default theme, primitives only ([0e84a29](https://github.com/forgerock/forgerock-web-login-framework/commit/0e84a296c27db35bac44f0f8ca60d2c9f730521b))
- **docs:** add docs site internally to project ([d553a12](https://github.com/forgerock/forgerock-web-login-framework/commit/d553a12099cd0ba8633328ccb913464036b880c5))
- **error-handling:** improve form error handling ([9346305](https://github.com/forgerock/forgerock-web-login-framework/commit/9346305cfeb514a118f3f432ef8e329e1479606e))
- **i18n:** adding internationalization ([2795169](https://github.com/forgerock/forgerock-web-login-framework/commit/2795169a3c78fef0b93b36d12d490753d0073128))
- **i18n:** improve internationalization ([4d95aca](https://github.com/forgerock/forgerock-web-login-framework/commit/4d95aca8eeb3116c3caf5667cfa79915f78fcf0f))
- **journey:** add configurable journeys ([96d83f4](https://github.com/forgerock/forgerock-web-login-framework/commit/96d83f440bf7799f137d7589b285c4cf1f203cfa))
- **journey:** add stage attribute metadata to existing metadata journey state ([55bbb63](https://github.com/forgerock/forgerock-web-login-framework/commit/55bbb63d79304d52764ad31905fd655d13105d39))
- **journeys:** continue configurable journey work ([1b4fb19](https://github.com/forgerock/forgerock-web-login-framework/commit/1b4fb19982690282891d99c77fa219ce7e6880f2))
- **journeys:** fixing configurable journey issues and storybook ([cb3f762](https://github.com/forgerock/forgerock-web-login-framework/commit/cb3f7628f98f8f2a9e3ca2112254a737e12e8990))
- **journeys:** improved types for configured journeys ([86c32ec](https://github.com/forgerock/forgerock-web-login-framework/commit/86c32ec8cbf69f90ad4cb7a4cfb5d245299bce50))
- **kba:** add custom question feature ([8a71aa9](https://github.com/forgerock/forgerock-web-login-framework/commit/8a71aa9f108acf0d7d3f8f64b420ebf3c28cd0cf))
- **logo:** add logo support ([e9e2b18](https://github.com/forgerock/forgerock-web-login-framework/commit/e9e2b18e267c44cec9c0398e06283493af498a8e))
- **notify-slack:** slack notification on semantic-version-release ([d8552a0](https://github.com/forgerock/forgerock-web-login-framework/commit/d8552a03a8cfdf3ce4f484e5de57c2a74ae26c5d))
- **policies:** improve policy handling and IDM validation failure ([59898c2](https://github.com/forgerock/forgerock-web-login-framework/commit/59898c2cee55bf5928898f60d968198b3b1fef24))
- **quality:** improve testing and code quality ([67540b2](https://github.com/forgerock/forgerock-web-login-framework/commit/67540b284851b2b1b6afacb1d6ea7b01721bc613))
- **radio:** add standard and animated radio buttons ([9c16408](https://github.com/forgerock/forgerock-web-login-framework/commit/9c1640899d9a71f4ffd54f1afd43d8f127b8a397))
- **root:** update-package-publishing ([dd4e771](https://github.com/forgerock/forgerock-web-login-framework/commit/dd4e771dded5f7a112f4221296f1f5f07e662151))
- **self-submitting:** add self-submitting form and pollingwait support ([18e213f](https://github.com/forgerock/forgerock-web-login-framework/commit/18e213f0f72f5e4cc3fd86515c27eb3f15185395))
- **semantic-release:** semantic-release-and-ci ([61e6a64](https://github.com/forgerock/forgerock-web-login-framework/commit/61e6a64fbb7366cbbf56c9c3a2079764a5fd4eb5))
- **sessions:** clean up proxy and session mgmt ([8af4101](https://github.com/forgerock/forgerock-web-login-framework/commit/8af410185436b2623ababd97424b0a564daa0fa8))
- **ssr:** improve server-side rendering with initial call on server ([e00c633](https://github.com/forgerock/forgerock-web-login-framework/commit/e00c6339eafdf12f7022100f78d5896034ce4d02))
- **storybook:** add storybook with vite-builder ([b595db6](https://github.com/forgerock/forgerock-web-login-framework/commit/b595db6af7d134aaf3427e8102f102b2db81e2d2))
- **styles:** organize styling approach ([91e3777](https://github.com/forgerock/forgerock-web-login-framework/commit/91e37776a59b1b6c6aacb3c3dd5fa5aa59b8edb0))
- **suspended-id:** add support for suspended id ([d6d53ef](https://github.com/forgerock/forgerock-web-login-framework/commit/d6d53efe8b9d23c00fea5dec378af4449bcf25e3))
- **testing-doc:** add testing doc and improve readme ([bfd36f5](https://github.com/forgerock/forgerock-web-login-framework/commit/bfd36f55916b8b46d5b29aad7fb07ab1dbafdec6))
- text-output-support ([d88e691](https://github.com/forgerock/forgerock-web-login-framework/commit/d88e691d9a415bb22b2e3f5d82cc8acbbdb787aa))
- **theme:** add dark mode & error handling to primitives ([d885ebe](https://github.com/forgerock/forgerock-web-login-framework/commit/d885ebe9c2365163b9b5f77c6b7f8c77de319419))
- **theme:** improve input validation and error reporting ([52ed92c](https://github.com/forgerock/forgerock-web-login-framework/commit/52ed92cc610cdf0965b8fd7a1b46c9ed6a8a2ac3))
- **theme:** improve variable uses for better customization ([91980fc](https://github.com/forgerock/forgerock-web-login-framework/commit/91980fc41580d096e994171645e00251323b3684))
- upgrade-ci ([371e73f](https://github.com/forgerock/forgerock-web-login-framework/commit/371e73fe1cb05661356e9d693992a965f81440ef))
- **validation-stages:** added Zod for data validation and custom stages ([a271100](https://github.com/forgerock/forgerock-web-login-framework/commit/a271100e10529518fbe13ede800f32a3034f0ff5))
- **validation:** input errors from server and keyboard focus ([1d19af8](https://github.com/forgerock/forgerock-web-login-framework/commit/1d19af87bab258a768bf55c75476b0c38b2b3735))
- **vitest:** add vitest and fix storybook config ([2196ae0](https://github.com/forgerock/forgerock-web-login-framework/commit/2196ae0fce19ff47c4e17f743aa57477ae33f209))
- **widget-callbacks:** add inline widget and callbacks from sample apps ([62cb811](https://github.com/forgerock/forgerock-web-login-framework/commit/62cb811e3705bada9fdaeb7ba589bcbabf8ed58f))

# [1.0.0-alpha.12](https://github.com/cerebrl/forgerock-web-login-framework/compare/v1.0.0-alpha.11...v1.0.0-alpha.12) (2023-01-30)

### Bug Fixes

- **update-rollup:** es only locally, cjs in CI for release ([40a2f55](https://github.com/cerebrl/forgerock-web-login-framework/commit/40a2f55887c9c5b7ed7eef47339c035d6c766afe))

# [1.0.0-alpha.11](https://github.com/cerebrl/forgerock-web-login-framework/compare/v1.0.0-alpha.10...v1.0.0-alpha.11) (2023-01-26)

### Features

- **notify-slack:** slack notification on semantic-version-release ([d8552a0](https://github.com/cerebrl/forgerock-web-login-framework/commit/d8552a03a8cfdf3ce4f484e5de57c2a74ae26c5d))

# [1.0.0-alpha.10](https://github.com/cerebrl/forgerock-web-login-framework/compare/v1.0.0-alpha.9...v1.0.0-alpha.10) (2023-01-25)

### Bug Fixes

- links were required which makes zod throw an error in prod! ([125be19](https://github.com/cerebrl/forgerock-web-login-framework/commit/125be19abe9876e18bce7d56d84879bfd611d856))

# [1.0.0-alpha.9](https://github.com/cerebrl/forgerock-web-login-framework/compare/v1.0.0-alpha.8...v1.0.0-alpha.9) (2023-01-25)

### Features

- **callbacks:** added support for confirmation, choice and password with stage metadata ([3a296d7](https://github.com/cerebrl/forgerock-web-login-framework/commit/3a296d7c666d8e902a3b18ab830a31a734b06d6f))
- **journey:** add stage attribute metadata to existing metadata journey state ([55bbb63](https://github.com/cerebrl/forgerock-web-login-framework/commit/55bbb63d79304d52764ad31905fd655d13105d39))

# [1.0.0-alpha.8](https://github.com/cerebrl/forgerock-web-login-framework/compare/v1.0.0-alpha.7...v1.0.0-alpha.8) (2023-01-19)

### Bug Fixes

- **release-process:** husky breaks ci commits so we should disable it ([604783b](https://github.com/cerebrl/forgerock-web-login-framework/commit/604783ba2f9cf5347079379bd4277707d1619bbc))
- **root:** update publishing to add readme and changelog ([568ee71](https://github.com/cerebrl/forgerock-web-login-framework/commit/568ee71245737a15b4ecb6637271e671e4cc8a4f))
