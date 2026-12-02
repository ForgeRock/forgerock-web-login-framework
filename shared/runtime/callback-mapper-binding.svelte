<!--

 Copyright © 2026 Ping Identity Corporation. All right reserved.

 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.

 -->

<script lang="ts">
  /**
   * Runtime binding for the `CallbackMapper` placeholder.
   *
   * The real implementation the hosted build substitutes for placeholder
   * references. It adapts the placeholder's contract props onto the journey
   * runtime's mapper: the raw AM callback payload is hydrated into the
   * runtime's callback wrapper via the journey-client factory, and the
   * per-callback metadata view is projected onto the metadata shape the
   * mapper's components read. Submission stays with the stage: the binding
   * contributes no submit control, exactly like the preview stub.
   */

  import { createCallback } from '@forgerock/journey-client/types';

  import CallbackMapper from '$journey/_utilities/callback-mapper.svelte';

  import type { BaseCallback, Callback } from '@forgerock/journey-client/types';

  import type { CallbackMetadata, SelfSubmitFunction } from '$journey/journey.interfaces';
  import type { CallbackMetadataView, PlaceholderCallback } from '$shared/contracts/placeholders';
  import type { Maybe } from '$shared/interfaces';

  /** The single callback payload this invocation maps, from the step loop. */
  export let callback: PlaceholderCallback;
  /** Per-callback positional metadata from the framework. */
  export let callbackMetadata: CallbackMetadataView | undefined = undefined;
  /** Runs the displayed step through the guarded submission lifecycle. */
  export let submit: () => Promise<void> = async () => {};

  const hydratedCallback: BaseCallback = createCallback({
    ...callback.payload,
    type: callback.type,
  } as Callback);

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

<CallbackMapper
  props={{
    callback: hydratedCallback,
    callbackMetadata: mapperMetadata,
    selfSubmitFunction,
    stepMetadata: null,
    style: {},
  }}
/>
