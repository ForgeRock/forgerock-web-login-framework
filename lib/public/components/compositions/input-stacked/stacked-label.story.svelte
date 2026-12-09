<!--
 
 Copyright © 2025 - 2026 Ping Identity Corporation. All right reserved.
 
 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.
 
 -->

<script lang="ts">
  import { onMount } from 'svelte';

  import Button from '$public/components/primitives/button/button.svelte';
  import Form from '$public/components/primitives/form/form.svelte';
  import Input from './stacked-label.svelte';

  export let checkValidity: ((event: Event) => boolean) | null = null;
  export let message: string;
  export let isRequired: boolean;
  export let key: string;
  export let label: string;
  export let onChange: () => void;
  export let placeholder: string;
  export let withForm = false;
  export let value: string;

  let wrapperEl: HTMLDivElement;
  let isInvalid: boolean;

  function submitForm() {
    message = 'This field must have a value';
  }

  onMount(() => {
    if (!withForm && message) {
      // Only done to force an error without any user interaction
      const errorEl = wrapperEl?.querySelector('input');
      errorEl?.setAttribute('aria-invalid', 'true');
      isInvalid = true;
    }
  });
</script>

<div bind:this={wrapperEl}>
  {#if withForm}
    <Form ariaDescribedBy="stackedLabelInputStory" onSubmitWhenValid={submitForm}>
      <Input
        {checkValidity}
        isFirstInvalidInput={false}
        {isRequired}
        {isInvalid}
        {key}
        {label}
        {message}
        {onChange}
        {placeholder}
        {value}
      />
      <Button style="primary">Trigger Error</Button>
    </Form>
  {:else}
    <Input
      {checkValidity}
      isFirstInvalidInput={false}
      {isRequired}
      {isInvalid}
      {key}
      {label}
      {message}
      {onChange}
      {placeholder}
      {value}
    />
  {/if}
</div>
