<!--
 
 Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 
 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.
 
 -->

<script lang="ts">
  import T from '$public/components/_utilities/locale-strings.svelte';
  import Animated from '$public/components/compositions/checkbox/animated.svelte';
  import Standard from '$public/components/compositions/checkbox/standard.svelte';
  import Link from '$public/components/primitives/link/link.svelte';
  import { interpolate } from '$public/i18n.utilities';
  import { linksStore } from '$public/links.store';

  import type { TermsAndConditionsCallback } from '@forgerock/journey-client/types';
  import type { z } from 'zod';

  import type { Maybe } from '$public/interfaces';
  import type {
    CallbackMetadata,
    SelfSubmitFunction,
    StepMetadata,
  } from '$public/journey/journey.interfaces';
  import type { styleSchema } from '$public/style.store';

  // Unused props. Setting to const` prevents errors in console
  export const selfSubmitFunction: Maybe<SelfSubmitFunction> = null;
  export const stepMetadata: Maybe<StepMetadata> = null;

  export let style: z.infer<typeof styleSchema> = {};
  export let callback: TermsAndConditionsCallback;
  export let callbackMetadata: Maybe<CallbackMetadata>;

  const Checkbox = style.checksAndRadios === 'standard' ? Standard : Animated;

  let inputName: string;

  /**
   * @function setValue - Sets the value on the callback on element blur (lose focus)
   * @param {Object} event
   */
  function setValue(event: Event) {
    callback.setAccepted((event.target as HTMLInputElement).checked);
  }

  $: {
    inputName = callback?.payload?.input?.[0].name || `terms-${callbackMetadata?.idx}`;
  }
</script>

{#key callback}
  {#if $linksStore?.termsAndConditions}
    <Link classes="tw_block tw_mb-4" href={$linksStore?.termsAndConditions} target="_blank">
      {interpolate('termsAndConditionsLinkText')}
    </Link>
    <Checkbox
      isFirstInvalidInput={callbackMetadata?.derived.isFirstInvalidInput || false}
      key={inputName}
      onChange={setValue}
      value={false}
    >
      <T key="termsAndConditions" />
    </Checkbox>
  {:else}
    <p class=" tw_text-error-dark dark:tw_text-error-light tw_input-spacing">
      Error: Configuration is missing <code>termsAndConditions</code> URL.
    </p>
  {/if}
{/key}
