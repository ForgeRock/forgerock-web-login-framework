<!--

 Copyright © 2026 Ping Identity Corporation. All right reserved.

 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.

 -->

<script lang="ts">
  /**
   * Adapts AM callback payloads onto the real callback mapper. Hydration uses
   * the journey-client factory, and the metadata view supplies the fields its
   * renderers read. Submission stays with the stage, so this component
   * contributes no submit control.
   */

  import { createCallback } from '@forgerock/journey-client';

  import CallbackMapper from '$public/journey/_utilities/callback-mapper.svelte';
  import { hasRequiredCallbackPayload } from '$public/journey/callbacks/_utilities/callback.utilities';

  import type { BaseCallback, Callback } from '@forgerock/journey-client/types';

  import type { CallbackMetadataView, PlaceholderCallback } from '$public/contracts/placeholders';
  import type { Maybe } from '$public/interfaces';
  import type { CallbackMetadata, SelfSubmitFunction } from '$public/journey/journey.interfaces';

  /** The single callback payload this invocation maps, from the step loop. */
  export let callback: PlaceholderCallback;
  /** Per-callback positional metadata from the framework. */
  export let callbackMetadata: CallbackMetadataView | undefined = undefined;
  /** Runs the displayed step through the guarded submission lifecycle. */
  export let submit: () => Promise<void> = async () => {};

  // Hydration follows the callback prop: a stage loop reuses mapper
  // instances across step transitions (non-keyed each block), so a
  // const binding here would render a stale callback after the prop
  // changes. A payload missing fields required by its renderer degrades
  // to the same unknown-callback fallback as the runtime mapper.
  let hydratedCallback: BaseCallback | undefined = undefined;
  let hydrationFailed = false;
  $: hydrate(callback);
  function hydrate(current: PlaceholderCallback) {
    try {
      hydratedCallback = hasRequiredCallbackPayload(current.type, current.payload)
        ? createCallback({ ...current.payload, type: current.type } as Callback)
        : undefined;
      hydrationFailed = hydratedCallback === undefined;
    } catch {
      hydratedCallback = undefined;
      hydrationFailed = true;
    }
  }

  const selfSubmitFunction: Maybe<SelfSubmitFunction> = () => {
    void submit();
  };

  $: mapperMetadata = projectMetadata(callbackMetadata);

  /**
   * Projects the contract's metadata view onto the mapper's metadata shape.
   * The fields the mapper's components read come from the runtime's own
   * derivation (submission readiness, first-invalid marking, autocomplete
   * hints), which the contract view does not carry; they default to
   * "no information" so the components fall back to their neutral behavior.
   */
  function projectMetadata(view: CallbackMetadataView | undefined): Maybe<CallbackMetadata> {
    if (view === undefined) {
      return null;
    }
    return {
      idx: view.idx,
      derived: {
        autocompleteValues: undefined,
        canForceUserInputOptionality: false,
        isFirstInvalidInput: false,
        isReadyForSubmission: false,
        isSelfSubmitting: false,
        isUserInputRequired: view.isUserInputRequired,
      },
    };
  }
</script>

{#if hydratedCallback !== undefined}
  <CallbackMapper
    props={{
      callback: hydratedCallback,
      callbackMetadata: mapperMetadata,
      selfSubmitFunction,
      stepMetadata: null,
      style: {},
    }}
  />
{:else if hydrationFailed}
  <p class="tw_text-base tw_text-secondary-dark dark:tw_text-secondary-light tw_input-spacing">
    Unknown callback encountered: {callback.type}. Please contact support.
  </p>
{/if}
