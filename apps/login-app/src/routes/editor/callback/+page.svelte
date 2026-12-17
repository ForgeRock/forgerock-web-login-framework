<!--
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * -->

<script lang="ts">
  import { getContext, onMount } from 'svelte';

  import { goto } from '$app/navigation';
  import { getAccessToken } from '../components/oauth.effects';

  import type { EditorOAuthContext } from '../components/oauth.effects';

  const oauth = getContext<EditorOAuthContext>('editor-oidc-client');

  let message = 'OK';

  onMount(async () => {
    const returnTo = sessionStorage.getItem('editor:return-to') ?? '/editor/components/stage';
    message = 'Completing sign-in…';
    try {
      const params = new URL(window.location.href).searchParams;
      const code = params.get('code');
      const state = params.get('state');
      if (code === null || state === null) {
        throw new Error('Authorization code or state is missing');
      }
      await getAccessToken(oauth, { code, state });
      sessionStorage.removeItem('editor:return-to');
      await goto(returnTo, { replaceState: true });
    } catch (cause) {
      message = cause instanceof Error ? cause.message : 'Sign-in failed';
    }
  });
</script>

<p>{message}</p>
