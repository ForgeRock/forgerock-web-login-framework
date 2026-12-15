<!--
 
 Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 
 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.
 
 -->

<script lang="ts">
  import Spinner from '$public/components/primitives/spinner/spinner.svelte';
  import Text from '$public/components/primitives/text/text.svelte';
  import { interpolate } from '$public/i18n.utilities';

  import type { RedirectCallback } from '@forgerock/journey-client/types';
  import type { z } from 'zod';

  import type { Maybe } from '$public/interfaces';
  import type {
    CallbackMetadata,
    SelfSubmitFunction,
    StepMetadata,
  } from '$public/journey/journey.interfaces';
  import type { styleSchema } from '$public/style.store';

  // Unused props. Setting to const prevents errors in console
  export const callbackMetadata: Maybe<CallbackMetadata> = null;
  export const selfSubmitFunction: Maybe<SelfSubmitFunction> = null;
  export const stepMetadata: Maybe<StepMetadata> = null;
  export const style: z.infer<typeof styleSchema> = {};

  export let callback: RedirectCallback;

  let message: string;

  $: {
    message = `${interpolate('redirectingTo')} ${new URL(callback.getRedirectUrl()).hostname}`;
  }
</script>

<div class="tw_text-center" aria-live="assertive">
  <Spinner colorClass="tw_text-primary-light" layoutClasses="tw_h-24 tw_mb-6 tw_w-24" />
  <Text>{message}</Text>
</div>
