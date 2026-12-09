<!--
 
 Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 
 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.
 
 -->

<script lang="ts">
  import { initialize } from '$internal/links.store';
  import Centered from '$public/components/primitives/box/centered.svelte';
  import Terms from './terms-conditions.svelte';

  import type { TermsAndConditionsCallback } from '@forgerock/journey-client/types';

  export let callback: TermsAndConditionsCallback;

  let callbackMetadata = {
    derived: {
      canForceUserInputOptionality: false,
      isFirstInvalidInput: false,
      isReadyForSubmission: false,
      isSelfSubmitting: false,
      isUserInputRequired: true,
    },
    idx: 0,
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
  // Initialize links
  initialize({ termsAndConditions: 'https://www.forgerock.com/terms' });
</script>

<Centered>
  <Terms {callback} {callbackMetadata} {stepMetadata} />
</Centered>
