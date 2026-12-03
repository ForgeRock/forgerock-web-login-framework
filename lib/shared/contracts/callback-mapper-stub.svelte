<!--

 Copyright © 2026 Ping Identity Corporation. All right reserved.

 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.

 -->

<script lang="ts">
  /**
   * Preview stub for the `CallbackMapper` placeholder.
   *
   * The editor sandbox binds customer components to this stub so authors see
   * a live rendering of their step without the journey runtime. It mirrors
   * the runtime mapper's shape: one callback per invocation, the stage loops
   * over the step's callbacks, and no submit control (submission belongs to
   * the stage). Unsupported types and malformed payloads degrade to the same
   * fallback sentence the runtime's unknown-callback renderer prints, never
   * to a blank or a crash, so a stub-bound component renders on every step
   * the runtime one does.
   *
   * It renders only artifact primitives; the payload parser in
   * callback-payload.utilities.ts is the single source of render decisions.
   */

  import Input from '$shared/components/primitives/input/input.svelte';
  import { parseCallbackPayload } from './callback-payload.utilities';

  import type { CallbackMetadataView, PlaceholderCallback } from './placeholders';

  /** The single callback payload this invocation maps, from the step loop. */
  export let callback: PlaceholderCallback;
  /**
   * Per-callback positional metadata from the framework. Accepted for
   * contract parity with the runtime mapper; the preview renders static
   * output, so the prop is external reference only.
   */
  export const callbackMetadata: CallbackMetadataView | undefined = undefined;
  /**
   * Accepted for contract parity with the runtime mapper (the stage owns
   * submission); the preview never submits, so the prop is external
   * reference only.
   */
  export const submit: () => Promise<void> = async () => {};

  function onChangeView(_event: Event) {
    // Preview renders static output; value collection happens only in the
    // runtime binding, so the stub deliberately ignores input events.
  }

  const view = parseCallbackPayload(callback);
</script>

{#if view.kind === 'text-input'}
  <div class="tw_mb-4">
    <Input
      isFirstInvalidInput={false}
      key={view.name}
      label={view.label}
      onChange={onChangeView}
      type={view.inputType}
      value={view.value}
    />
  </div>
{:else if view.kind === 'message'}
  <p class="tw_text-base tw_text-secondary-dark dark:tw_text-secondary-light tw_input-spacing">
    {view.html}
  </p>
{:else}
  <p class="tw_text-base tw_text-secondary-dark dark:tw_text-secondary-light tw_input-spacing">
    Unknown callback encountered: {view.type}. Please contact support.
  </p>
{/if}
