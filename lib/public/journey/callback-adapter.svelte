<!--

 Copyright © 2026 Ping Identity Corporation. All right reserved.

 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.

 -->

<script lang="ts">
  /**
   * Adapts projected AM payloads for the real callback mapper and preserves
   * journey-client instances supplied by host stages. The metadata view
   * supplies the fields its renderers read. Submission stays with the stage,
   * so this component contributes no submit control.
   */

  import { createCallback } from '@forgerock/journey-client';

  import CallbackMapper from '$public/journey/_utilities/callback-mapper.svelte';
  import { styleStore } from '$public/style.store';

  import type { BaseCallback } from '@forgerock/journey-client/types';

  import type { Maybe } from '$public/interfaces';
  import type { SelfSubmitFunction, StepMetadata } from '$public/journey/journey.interfaces';
  import type { CallbackMetadataView, CallbackView } from '$public/prop-contracts';
  import type { StyleObject } from '$public/style.store';

  /** A projected AM payload or callback instance supplied by the journey host. */
  export let callback: CallbackView | BaseCallback;
  /** Per-callback rendering metadata from the framework. */
  export let callbackMetadata: CallbackMetadataView | undefined = undefined;
  /** Step metadata used for renderer behavior and guarded self-submission. */
  export let stepMetadata: Maybe<StepMetadata> = null;
  /** Runs the displayed step through the guarded submission lifecycle. */
  export let submit: () => Promise<void> = async () => {};
  /** Optional override; otherwise use the host's current style configuration. */
  export let style: StyleObject | undefined = undefined;

  $: resolvedStyle = style ?? $styleStore;

  // Hydration follows the callback prop: a stage loop reuses mapper
  // instances across step transitions (non-keyed each block), so a
  // const binding here would render a stale callback after the prop
  // changes. Unknown factory results use the mapper's fallback.
  let hydratedCallback: BaseCallback | undefined = undefined;
  let hydrationFailed = false;
  $: hydrate(callback);
  function hydrate(current: CallbackView | BaseCallback) {
    try {
      if ('getType' in current) {
        hydratedCallback = current;
        hydrationFailed = false;
        return;
      }
      // Hydrated callback setters mutate nested inputs; clone the caller's payload first.
      hydratedCallback = createCallback(
        structuredClone({ ...current.payload, type: current.type }),
      );
      hydrationFailed = hydratedCallback === undefined;
    } catch {
      hydratedCallback = undefined;
      hydrationFailed = true;
    }
  }

  const selfSubmitFunction: Maybe<SelfSubmitFunction> = () => {
    if (stepMetadata?.derived.isStepSelfSubmittable()) {
      void submit();
    }
  };
</script>

{#if hydratedCallback !== undefined}
  <CallbackMapper
    props={{
      callback: hydratedCallback,
      callbackMetadata: callbackMetadata ?? null,
      selfSubmitFunction,
      stepMetadata,
      style: resolvedStyle,
    }}
  />
{:else if hydrationFailed}
  <p class="tw_text-base tw_text-secondary-dark dark:tw_text-secondary-light tw_input-spacing">
    Unknown callback encountered: {'type' in callback ? callback.type : callback.getType()}. Please
    contact support.
  </p>
{/if}
