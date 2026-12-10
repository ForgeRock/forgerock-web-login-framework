<!--
 
 Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 
 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.
 
 -->

<script lang="ts">
  import Centered from '$public/components/primitives/box/centered.svelte';
  import Choice from './choice.svelte';

  import type { ChoiceCallback } from '@forgerock/journey-client/types';

  import type { Maybe } from '$public/interfaces';
  import type { CallbackMetadata } from '$public/journey/journey.interfaces';

  export let callback: ChoiceCallback;
  export let callbackMetadata: Maybe<CallbackMetadata>;

  let mergedCallbackMetadata = {
    derived: {
      canForceUserInputOptionality: false,
      isFirstInvalidInput: false,
      isReadyForSubmission: false,
      isSelfSubmitting: false,
      isUserInputRequired: true,
    },
    idx: 0,
    ...callbackMetadata,
  };
  let stepMetadata = {
    derived: {
      isStepSelfSubmittable: () => false,
      isUserInputOptional: false,
      numOfCallbacks: 2,
      numOfSelfSubmittableCbs: 0,
      numOfUserInputCbs: 2,
    },
  };
</script>

<Centered>
  <Choice {callback} callbackMetadata={mergedCallbackMetadata} {stepMetadata} />
</Centered>
