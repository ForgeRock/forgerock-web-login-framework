<!--
 
 Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 
 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.
 
 -->

<script lang="ts">
  import Centered from '$public/components/primitives/box/centered.svelte';
  import Confirmation from './confirmation.svelte';

  import type { ConfirmationCallback } from '@forgerock/journey-client/types';

  import type { Maybe } from '$public/interfaces';
  import type { CallbackMetadata, StepMetadata } from '$public/journey/journey.interfaces';

  export let callback: ConfirmationCallback;
  export let callbackMetadata: Maybe<CallbackMetadata>;
  export let selfSubmitFunction: () => void;
  export let stepMetadata: Maybe<StepMetadata>;
</script>

<Centered>
  <Confirmation {callback} {callbackMetadata} {selfSubmitFunction} {stepMetadata} />
</Centered>
