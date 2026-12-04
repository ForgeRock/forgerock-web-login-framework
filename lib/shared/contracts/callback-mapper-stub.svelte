<!--

 Copyright © 2026 Ping Identity Corporation. All right reserved.

 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.

 -->

<script lang="ts">
  /**
   * Preview stub for the `CallbackMapper` placeholder.
   *
   * A static UI placeholder, not a behavioral mapper: the editor sandbox
   * binds customer components to this stub so authors see their component
   * render with something in the placeholder's slot, without the journey
   * runtime. The real per-callback rendering happens only in the runtime
   * lane, through the mapper the hosted build substitutes. The stub accepts
   * the placeholder's props for contract parity and renders the same
   * generic content regardless of them, and no submit control (submission
   * belongs to the stage).
   */

  import type { CallbackMetadataView, PlaceholderCallback } from './placeholders';

  /** The single callback payload this invocation maps, from the step loop. */
  export let callback: PlaceholderCallback;
  /** Per-callback positional metadata from the framework. */
  export let callbackMetadata: CallbackMetadataView | undefined = undefined;
  /** Accepted for contract parity; the preview never submits. */
  export let submit: () => Promise<void> = async () => {};
</script>

<p class="tw_text-base tw_text-secondary-dark dark:tw_text-secondary-light tw_input-spacing">
  Callback placeholder: {callback.type} renders in the runtime.
</p>
