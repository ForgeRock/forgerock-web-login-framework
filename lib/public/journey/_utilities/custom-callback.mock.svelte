<!--
  Copyright © 2026 Ping Identity Corporation. All right reserved.

  This software may be modified and distributed under the terms
  of the MIT license. See the LICENSE file for details.
-->

<script lang="ts">
  import type { NameCallback } from '@forgerock/journey-client/types';

  import type { CallbackMetadataView } from '../../prop-contracts';

  export let callback: NameCallback;
  export let callbackMetadata: CallbackMetadataView | null = null;
</script>

<label for="custom-name-input">Custom {callback.getPrompt()}</label>
<input
  id="custom-name-input"
  type="text"
  value={String(callback.getInputValue())}
  data-callback-index={callbackMetadata?.idx}
/>
<p>Custom callback hint</p>
