<!--
 
 Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 
 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.
 
 -->

<script lang="ts">
  import Animated from '$public/components/compositions/checkbox/animated.svelte';
  import Standard from '$public/components/compositions/checkbox/standard.svelte';
  import { interpolate, textToKey } from '$public/i18n.utilities';
  import { getAttributeValidationFailureText } from '$public/journey/callbacks/_utilities/callback.utilities';

  import type { AttributeInputCallback } from '@forgerock/journey-client/types';
  import type { z } from 'zod';

  import type { Maybe } from '$public/interfaces';
  import type {
    CallbackMetadata,
    SelfSubmitFunction,
    StepMetadata,
  } from '$public/journey/journey.interfaces';
  import type { styleSchema } from '$public/style.store';

  export const stepMetadata: Maybe<StepMetadata> = null;
  export const selfSubmitFunction: Maybe<SelfSubmitFunction> = null;

  export let callback: AttributeInputCallback<boolean>;
  export let callbackMetadata: Maybe<CallbackMetadata>;
  export let style: z.infer<typeof styleSchema> = {};

  const Checkbox = style.checksAndRadios === 'standard' ? Standard : Animated;

  let inputName: string;
  // A boolean being required doesn't make much sense, so commenting it out for now
  // let isRequired = isInputRequired(callback);
  let outputName: string;
  let previousValue: boolean;
  let prompt: string;
  let validationFailure: string;

  function setValue(event: Event) {
    callback.setInputValue((event.target as HTMLInputElement).checked);
  }

  $: {
    inputName = callback?.payload?.input?.[0].name || `boolean-attr-${callbackMetadata?.idx}`;
    // A boolean being required doesn't make much sense, so commenting it out for now
    // isRequired = isInputRequired(callback);
    outputName = callback.getOutputByName('name', '');
    previousValue = callback.getInputValue() as boolean;
    prompt = callback.getPrompt();
    validationFailure = getAttributeValidationFailureText(callback);
  }
</script>

{#key callback}
  <Checkbox
    isFirstInvalidInput={callbackMetadata?.derived.isFirstInvalidInput || false}
    isInvalid={!!validationFailure}
    key={inputName}
    message={validationFailure}
    onChange={setValue}
    value={previousValue}
  >
    {interpolate(textToKey(outputName), null, prompt)}
  </Checkbox>
{/key}
