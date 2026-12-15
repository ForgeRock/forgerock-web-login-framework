<!--
 
 Copyright © 2025 - 2026 Ping Identity Corporation. All right reserved.
 
 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.
 
 -->

<script lang="ts">
  import T from '$public/components/_utilities/locale-strings.svelte';

  export let colorClass: string;
  export let layoutClasses: string;
</script>

<div
  class={`tw_spinner tw_animate-spin tw_border-4 tw_inline-block tw_rounded-full ${colorClass} ${layoutClasses}`}
  role="status"
>
  <span class="tw_sr-only"><T key="loading" /> </span>
</div>
<slot />
