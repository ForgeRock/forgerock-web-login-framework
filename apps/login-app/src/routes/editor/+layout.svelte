<!--
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * -->

<!-- Editor area chrome — shared top bar and styles for all editor routes -->
<script lang="ts">
  import { setContext } from 'svelte';

  import '../../app.css';
  import { browser } from '$app/environment';
  import { createOidcClientStore } from '$internal/oidc/oidc.store';

  import type { LayoutData } from './$types';

  export let data: LayoutData;

  if (browser) {
    const store = createOidcClientStore(data.oauthConfig, undefined, undefined, {
      type: 'sessionStorage',
      name: data.oauthConfig.clientId,
    });
    setContext('editor-oidc-client', { store, config: data.oauthConfig });
  }
</script>

<slot />
