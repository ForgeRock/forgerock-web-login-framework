<!--
 
 Copyright © 2025 - 2026 Ping Identity Corporation. All right reserved.
 
 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.
 
 -->

<script lang="ts">
  import Select from './select.svelte';

  export let defaultOption: string;
  export let isRequired: boolean;
  export let key: string;
  export let label: string;
  export let labelOrder: 'first' | 'last' | undefined;
  export let onChange: (event: Event) => void;
  export let options: { text: string; value: string }[];
</script>

<div>
  <Select
    {defaultOption}
    {isRequired}
    isFirstInvalidInput={false}
    {key}
    {label}
    {labelOrder}
    {onChange}
    {options}
  />
</div>
