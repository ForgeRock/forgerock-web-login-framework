<!--

 Copyright © 2026 Ping Identity Corporation. All right reserved.

 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.

 -->

<script lang="ts">
  import Centered from '$public/components/primitives/box/centered.svelte';
  import RecaptchaEnterprise from './recaptcha-enterprise.svelte';

  import type { ReCaptchaEnterpriseCallback } from '@forgerock/journey-client/types';

  import type { Maybe } from '$public/interfaces';
  import type { CallbackMetadata } from '$public/journey/journey.interfaces';

  export let callback: ReCaptchaEnterpriseCallback;
  export let callbackMetadata: Maybe<CallbackMetadata> = null;
</script>

<Centered>
  <RecaptchaEnterprise {callback} {callbackMetadata} />
</Centered>
