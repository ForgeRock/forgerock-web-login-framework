<!--
  @component
  Type: stage
  Name: DefaultLogin

  DEMO COMPONENT
  ──────────────
  Copy this file into custom/components/stages/<your-name>/ to create your
  own stage override or extension, then rebuild with `pnpm build:widget`.

  HOW OVERRIDES WORK
  ──────────────────
  Setting `Name: DefaultLogin` makes this component replace the built-in
  DefaultLogin stage renderer. The framework's Vite plugin writes
  custom-registry.ts on every build (and watches in dev), mapping:

    "DefaultLogin" → this component

  After any runtime bundle override, stage-mapper.effects.ts checks that
  registry before the built-in switch, so this component takes over the full
  form layout for every step whose AM stage name is "DefaultLogin".

  HOW EXTENSIONS WORK
  ───────────────────
  Set `Name:` to a stage name that does not exist in the built-in set
  (e.g. `Name: MyBrandedLogin`). The widget renders this component whenever an
  AM step reports that stage name. You control stage names via the AM journey
  editor — any string value configured there is valid.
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

  export let componentStyle: StageProps['componentStyle'];
  export let form: StageForm;
  export let formEl: HTMLFormElement | null = null;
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

<!--
  Form — the framework's form wrapper.
-->
<Form bind:formEl ariaDescribedBy="customFormFailureMessageAlert" onSubmitWhenValid={form?.submit}>
  <!--
    Custom branded header

    Customize this section with your own logo, headline, and subtitle copy.
  -->
  {#if componentStyle !== 'inline'}
    <div class="tw_flex tw_flex-col tw_items-center tw_gap-2 tw_mb-4">
      <!--
        Logo / icon placeholder.
        Replace this <div> with your own logo, e.g.:
          <img src="/your-logo.svg" alt="Acme Corp" class="tw_h-12" />
        Or import and use a Svelte icon component from your design system.
      -->
      <div
        class="tw_w-16 tw_h-16 tw_rounded-full tw_bg-blue-600 tw_flex tw_items-center tw_justify-center"
        aria-hidden="true"
      >
        <span class="tw_text-white tw_text-2xl tw_font-bold select-none">✦</span>
      </div>

      <h1 class="tw_primary-header dark:tw_primary-header_dark">
        <T key="loginHeader" />
      </h1>

      <p class="tw_text-sm tw_text-secondary-dark dark:tw_text-secondary-light">
        {interpolate('customLoginSubtitle', null, 'Welcome back — please sign in to continue.')}
      </p>
    </div>
  {/if}

  {#if form?.message}
    <Alert id="customFormFailureMessageAlert" needsFocus={alertNeedsFocus} type="error">
      {interpolate(formMessageKey, null, form?.message)}
    </Alert>
  {/if}

  <!--
    CallbackMapper loop — renders one callback component per callback in the step.
    The `#each` index (`idx`) is used to look up per-callback metadata.
  -->
  {#each step?.callbacks as callback, idx}
    <CallbackMapper
      {callback}
      callbackMetadata={metadata?.callbacks[idx]}
      stepMetadata={metadata?.step && { ...metadata.step }}
      submit={async () => form.submit()}
    />
  {/each}

  <!--
    Submit button — conditionally rendered.
  -->
  {#if metadata?.step?.derived.isUserInputOptional || !metadata?.step?.derived.isStepSelfSubmittable()}
    <Button busy={journey?.loading} style="primary" type="submit" width="full">
      <T key="loginButton" />
    </Button>
  {/if}

  <!--
    Journey links paragraph — rendered only outside inline mode.
  -->
  {#if componentStyle !== 'inline'}
    <p
      bind:this={linkWrapper}
      class="tw_text-base tw_text-center tw_py-4 tw_text-secondary-dark dark:tw_text-secondary-light"
    >
      <T key="dontHaveAnAccount" html={true} />
    </p>
  {/if}
</Form>
