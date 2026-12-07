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
  import { loadCustomBundle } from '$journey/_utilities/registry/load-custom-bundle.effects';
  import { initialize as initializeJourney } from '$journey/journey.store';
  import Journey from '$journey/journey.svelte';
  import { loginAppStages } from '$lib/stages';

  import type { CustomComponentBundle } from '$journey/_utilities/registry/registry.interfaces';
  import type { JourneyStore } from '$journey/journey.interfaces';

  /** @type {import('./$types').PageData} */
  export let data;

  let customBundle: CustomComponentBundle | null = null;

  const journeyStore: JourneyStore = initializeJourney({
    serverConfig: {
      wellknown: data.wellknown,
    },
  });

  /**
   * Sets up locale store with appropriate content
   */
  initializeContent(data.content);

  onMount(async () => {
    customBundle = await loadCustomBundle(data.customComponentsBundleUrl ?? null);
    journeyStore.start({ journey: 'Registration' });
  });

  $: {
    if ($journeyStore?.successful) {
      goto('/');
    }
  }
</script>

<Box>
  <Journey
    componentStyle="app"
    displayIcon={true}
    {customBundle}
    {journeyStore}
    externalStages={loginAppStages}
  />
</Box>
