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

  import { createCallback } from '@forgerock/journey-client';

  import CallbackMapper from '$journey/_utilities/callback-mapper.svelte';

  import type { BaseCallback, Callback } from '@forgerock/journey-client/types';

  import type { CallbackMetadata, SelfSubmitFunction } from '$journey/journey.interfaces';
  import type { CallbackMetadataView, PlaceholderCallback } from '$shared/contracts/placeholders';
  import type { Maybe } from '$shared/interfaces';

  /** Callback types whose mapped renderer reads the payload's input array. */
  const INPUT_CALLBACK_TYPES: ReadonlySet<string> = new Set([
    'BooleanAttributeInputCallback',
    'ChoiceCallback',
    'DeviceProfileCallback',
    'HiddenValueCallback',
    'KbaCreateCallback',
    'NameCallback',
    'NumberAttributeInputCallback',
    'PasswordCallback',
    'PollingWaitCallback',
    'RedirectCallback',
    'SelectIdPCallback',
    'StringAttributeInputCallback',
    'TermsAndConditionsCallback',
    'TextInputCallback',
    'ValidatedCreatePasswordCallback',
    'ValidatedCreateUsernameCallback',
  ]);

  /** The single callback payload this invocation maps, from the step loop. */
  export let callback: PlaceholderCallback;
  /** Per-callback positional metadata from the framework. */
  export let callbackMetadata: CallbackMetadataView | undefined = undefined;
  /** Runs the displayed step through the guarded submission lifecycle. */
  export let submit: () => Promise<void> = async () => {};

  // Hydration follows the callback prop: a stage loop reuses mapper
  // instances across step transitions (non-keyed each block), so a
  // const binding here would render a stale callback after the prop
  // changes. Hydration guards its own failure mode: the wrapper factory
  // never throws on a malformed payload, but the mapped renderer reads
  // payload fields unconditionally, so a payload missing the fields its
  // type requires degrades here to the same unknown-callback fallback
  // sentence the preview stub prints, never to a thrown render.
  let hydratedCallback: BaseCallback | undefined = undefined;
  let hydrationFailed = false;
  $: hydrate(callback);
  function hydrate(current: PlaceholderCallback) {
    try {
      hydratedCallback = isRenderablePayload(current)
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
   * A payload is renderable when every field the mapped renderer reads
   * unconditionally is present: input arrays for input-collecting types,
   * non-empty outputs elsewhere. The wire type marks `input` optional, so
   * type conformance alone does not guarantee the renderer's reads.
   */
  function isRenderablePayload(current: PlaceholderCallback): boolean {
    const payload = current.payload;
    const readsInput = INPUT_CALLBACK_TYPES.has(current.type);
    return readsInput ? Array.isArray(payload.input) : true;
  }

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
