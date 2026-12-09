<!--
 
 Copyright © 2025 - 2026 Ping Identity Corporation. All right reserved.
 
 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.
 
 -->

<script lang="ts">
  import Input from '$components/compositions/input-floating/floating-label.svelte';
  import { applyLogoVars, applyThemeVars } from '$internal/_effects/theme.effects';
  import { initialize } from '$internal/style.store';
  /* eslint @typescript-eslint/no-empty-function: "off" */
  import Button from '$public/components/primitives/button/button.svelte';
  import Form from '$public/components/primitives/form/form.svelte';
  import Dialog from './dialog.svelte';

  import type { z } from 'zod';

  import type { logoSchema } from '$internal/style.store';

  // TODO: Export controls for changing dialog context
  export let forceOpen: boolean;
  export let logo: z.infer<typeof logoSchema>;
  export let withHeader: boolean;

  let dialogEl: HTMLDialogElement;
  let storyRootEl: HTMLDivElement;

  function openDialog() {
    dialogEl.showModal();
  }

  function submitForm(event: SubmitEvent, isFormValid: boolean) {
    if (isFormValid) {
      dialogEl.close();
    }
  }

  initialize({ logo });
  // applyThemeVars full-replaces the element style, so it must run before the
  // additive applyLogoVars (pairing contract in the effects' JSDoc) — otherwise
  // Storybook control transitions would leave stale --fr-logo-* vars behind.
  $: {
    applyThemeVars(storyRootEl, undefined);
    applyLogoVars(storyRootEl, logo);
  }
</script>

{#if !forceOpen}
  <Button style="primary" width="auto" onClick={openDialog}>Open Dialog</Button>
{:else}
  <div
    class="tw_h-full tw_w-full tw_top-0 tw_left-0 tw_fixed tw_bg-body-light dark:tw_bg-body-dark"
  />
{/if}

<div bind:this={storyRootEl}>
  <Dialog bind:dialogEl dialogId="myDialog" {forceOpen} {withHeader}>
    <h2
      class="tw_flex tw_font-light tw_justify-center tw_mb-4 tw_text-4xl tw_text-gray dark:tw_text-white"
    >
      Sign In
    </h2>
    <Form ariaDescribedBy="dialogStory" onSubmitWhenValid={submitForm}>
      <Input
        message="Please provide a value"
        isRequired={true}
        isFirstInvalidInput={false}
        key="username"
        label="Username"
        onChange={() => {}}
        type="text"
      />
      <Button onClick={() => {}} width="full" style="primary" type="submit">Submit</Button>
    </Form>
  </Dialog>
</div>
