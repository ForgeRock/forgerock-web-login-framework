<!--
@component
Type: stage
Name: __COMPONENT_NAME__

Custom stage component. Replace this description with your own.

A stage controls the layout and submission behaviour of an authentication step.
-->

<script lang="ts">
  import {
    Alert,
    Button,
    CallbackMapper,
    captureLinks,
    convertStringToKey,
    Form,
    interpolate,
    T,
  } from 'login-framework';
  import { afterUpdate, onMount } from 'svelte';

  import type {
    JourneyControls,
    JourneyStepView,
    StageForm,
    StageMetadata,
    StageProps,
  } from 'login-framework';

  /* The host supplies only these props. Do not add required props of your own. */
  export let componentStyle: StageProps['componentStyle'];
  export let formEl: StageProps['formEl'] = null;
  export let form: StageForm;
  export let journey: JourneyControls;
  export let metadata: StageMetadata | null;
  export let step: JourneyStepView;

  let alertNeedsFocus = false;
  let formMessageKey = '';
  let linkWrapper: HTMLElement;

  afterUpdate(() => {
    alertNeedsFocus = !!form?.message;
  });

  onMount(() => {
    if (componentStyle === 'modal') {
      captureLinks(linkWrapper, journey);
    }
  });

  $: {
    formMessageKey = convertStringToKey(form?.message);
  }
</script>

<Form bind:formEl ariaDescribedBy="__COMPONENT_SLUG__FailureAlert" onSubmitWhenValid={form?.submit}>
  {#if componentStyle !== 'inline'}
    <h1 class="tw_primary-header dark:tw_primary-header_dark">
      <T key="loginHeader" />
    </h1>
  {/if}

  {#if form?.message}
    <Alert id="__COMPONENT_SLUG__FailureAlert" needsFocus={alertNeedsFocus} type="error">
      {interpolate(formMessageKey, null, form?.message)}
    </Alert>
  {/if}

  {#each step?.callbacks as callback, idx}
    <CallbackMapper
      {callback}
      callbackMetadata={metadata?.callbacks[idx]}
      stepMetadata={metadata?.step && { ...metadata.step }}
      submit={async () => form.submit()}
    />
  {/each}

  {#if metadata?.step?.derived.isUserInputOptional || !metadata?.step?.derived.isStepSelfSubmittable()}
    <Button busy={journey?.loading} style="primary" type="submit" width="full">
      <T key="loginButton" />
    </Button>
  {/if}

  {#if componentStyle !== 'inline'}
    <p
      bind:this={linkWrapper}
      class="tw_text-base tw_text-center tw_py-4 tw_text-secondary-dark dark:tw_text-secondary-light"
    >
      <T key="dontHaveAnAccount" html={true} />
    </p>
  {/if}
</Form>
