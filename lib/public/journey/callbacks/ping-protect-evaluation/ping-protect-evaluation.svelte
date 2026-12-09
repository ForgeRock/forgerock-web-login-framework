<!--
 
 Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 
 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.
 
 -->

<script lang="ts">
  import { onMount } from 'svelte';

  import T from '$public/components/_utilities/locale-strings.svelte';
  import Spinner from '$public/components/primitives/spinner/spinner.svelte';
  import { protectStore } from '$public/protect/protect.store';

  import type { PingOneProtectEvaluationCallback } from '@forgerock/journey-client/types';

  import type { Maybe } from '$public/interfaces';
  import type { SelfSubmitFunction } from '$public/journey/journey.interfaces';
  import type { ProtectConfig } from '$public/protect/protect.store';

  export let callback: PingOneProtectEvaluationCallback;
  export let selfSubmitFunction: Maybe<SelfSubmitFunction> = null;
  export let pingProtect: ProtectConfig = {
    envId: '',
  };

  let isBehavioralDataPaused = false;

  onMount(() => {
    async function handleGetData() {
      const result = await protectStore.getData();
      if (result && typeof result === 'object' && 'error' in result) {
        callback.setClientError(result.error);
      } else {
        callback.setData(result);
      }
      return selfSubmitFunction && selfSubmitFunction();
    }
    handleGetData();
  });

  $: {
    isBehavioralDataPaused = pingProtect?.behavioralDataCollection ?? false;
    if (typeof window !== 'undefined') {
      if (isBehavioralDataPaused === true) {
        const pauseResult = protectStore.pauseBehavioralData();
        if (pauseResult && 'error' in pauseResult) {
          callback.setClientError(pauseResult.error);
        }
      } else {
        const resumeResult = protectStore.resumeBehavioralData();
        if (resumeResult && 'error' in resumeResult) {
          callback.setClientError(resumeResult.error);
        }
      }
    }
  }
</script>

<div class="tw_text-center tw_w-full tw_py-4">
  <Spinner colorClass="tw_text-primary-light" layoutClasses="tw_h-24 tw_mb-6 tw_w-24">
    <p><T key="signalsEvaluation" /></p>
  </Spinner>
</div>
