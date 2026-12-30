<!--

 Copyright © 2026 Ping Identity Corporation. All right reserved.

 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.

 -->

<script lang="ts">
  import T from '$public/components/_utilities/locale-strings.svelte';
  import { recognizeSession } from './recognize-session.effects';

  import type { PingOneRecognizeCallback } from '@forgerock/journey-client/types';

  import type { Maybe } from '$public/interfaces';
  import type { SelfSubmitFunction } from '$public/journey/journey.interfaces';
  import type { LocaleStringKey } from '$public/locale.store';

  export let callback: PingOneRecognizeCallback;
  export let selfSubmitFunction: Maybe<SelfSubmitFunction> = null;

  let status: LocaleStringKey = 'recognitionPreparing';
  const onStatus = (next: LocaleStringKey) => (status = next);
</script>

<div class="tw_w-full">
  <p role="status" aria-live="polite" class="tw_sr-only"><T key={status} /></p>
  <div use:recognizeSession={{ callback, onStatus, selfSubmitFunction }}></div>
</div>
