/**
 * Storybook helpers for custom components.
 *
 * These are convenience wrappers for use inside `*.story.svelte` and
 * `*.mock.ts` files. They are not part of the runtime API surface, so they
 * live behind this second entry point of the curated surface: the import
 * boundary fails any production file under `custom/components/` importing
 * `login-framework/storybook` (stories, mocks, and test files are exempt
 * from the boundary and may import it).
 *
 * This file is part of the framework-owned curated surface and is refreshed
 * by `ping-lf update` alongside `login-framework/index.ts`. To request a new
 * Storybook helper, open a PR adding it to this file.
 */

/**
 * Builds a `JourneyStep` from a raw AM `Step` payload. Use inside `.mock.ts`
 * files to produce the `step` value passed to a custom callback or stage story.
 */
export { createJourneyStep } from '$journey/_utilities/step.utilities';

/**
 * Builds the per-callback metadata array a stage component expects. Pair with
 * `initCheckValidation()` when constructing the metadata for a story.
 */
export { buildCallbackMetadata, buildStepMetadata } from '$journey/_utilities/metadata.utilities';

/**
 * Returns a no-op `checkValidation` function suitable for `buildCallbackMetadata`
 * inside Storybook (where there is no real journey to validate against).
 */
export { initCheckValidation } from '$journey/_utilities/step.utilities';

/** Initialise the in-page links store. Call inside a story before rendering a stage. */
export { initialize as initializeLinks } from '$core/links.store';

/** Initialise the widget style store. Call inside a story before rendering a stage. */
export { initialize as initializeStyles } from '$core/style.store';
