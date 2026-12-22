<!--

 Copyright © 2026 Ping Identity Corporation. All right reserved.

 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.

 -->

<script lang="ts">
  import Centered from '$public/components/primitives/box/centered.svelte';
  import PingOneRecognize from './ping-one-recognize.svelte';

  import type { PingOneRecognizeCallback } from '@forgerock/journey-client/types';

  import type { Maybe } from '$public/interfaces';
  import type { SelfSubmitFunction } from '$public/journey/journey.interfaces';

  export let callback: PingOneRecognizeCallback;
  export let selfSubmitFunction: Maybe<SelfSubmitFunction> = null;

  let submitted = false;

  const selfSubmit: Maybe<SelfSubmitFunction> = () => {
    if (submitted) return;
    submitted = true;
    selfSubmitFunction?.();
  };
</script>

<Centered>
  <PingOneRecognize {callback} selfSubmitFunction={selfSubmit} />
</Centered>
