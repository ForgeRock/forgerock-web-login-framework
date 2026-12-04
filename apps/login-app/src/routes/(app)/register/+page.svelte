<!--
 
 Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 
 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.
 
 -->

<script lang="ts">
  import { onMount } from 'svelte';

  import { goto } from '$app/navigation';
  import Box from '$components/primitives/box/centered.svelte';
  import { initialize as initializeContent } from '$core/locale.store';
  import { initialize as initializeJourney } from '$journey/journey.store';
  import Journey from '$journey/journey.svelte';
  import { loginAppStages } from '$lib/stages';

  import type { JourneyStore } from '$journey/journey.interfaces';

  /** @type {import('./$types').PageData} */
  export let data;

  const journeyStore: JourneyStore = initializeJourney({
    serverConfig: {
      wellknown: data.wellknown,
    },
  });

  /**
   * Sets up locale store with appropriate content
   */
  initializeContent(data.content);

  // The bundle configure lives in the (app) layout; the renderer holds the
  // first step until it settles, so starting here is safe.
  onMount(() => {
    journeyStore.start({ journey: 'Registration' });
  });

  $: {
    if ($journeyStore?.successful) {
      goto('/');
    }
  }
</script>

<Box>
  <Journey componentStyle="app" displayIcon={true} {journeyStore} externalStages={loginAppStages} />
</Box>
