<!--

 Copyright © 2025-2026 Ping Identity Corporation. All right reserved.

 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.

 -->

<script lang="ts">
  import { afterUpdate, onDestroy } from 'svelte';

  import { mapStepToStage } from '$journey/_utilities/stage-mapper.effects';
  import { configuredJourneysStore } from '$journey/config.store';
  import { stack } from '$journey/journey.store';
  import T from '$public/components/_utilities/locale-strings.svelte';
  import Alert from '$public/components/primitives/alert/alert.svelte';
  import Button from '$public/components/primitives/button/button.svelte';
  import Spinner from '$public/components/primitives/spinner/spinner.svelte';
  import { setupPasskeyAutofill } from '$public/journey/stages/_effects/webauthn.effects';

  import type { SvelteComponent } from 'svelte';

  import type {
    JourneyStore,
    StageComponent,
    StageRegistryEntry,
    StepTypes,
  } from '$public/journey/journey.interfaces';

  export let componentStyle: 'app' | 'inline' | 'modal';
  export let displayIcon: boolean;
  export let formEl: HTMLFormElement | null = null;
  export let journeyStore: JourneyStore;
  export let externalStages: Record<string, StageRegistryEntry> = {};

  if (!$journeyStore) {
    console.error('Error: missing configuration.');
    console.error(
      'Import `configure` and `await` it before using the journey, user, or protect APIs. Example:\n' +
        "  import { configure } from '@forgerock/login-widget';\n" +
        '  await configure({\n' +
        "    serverConfig: { wellknown: 'https://<tenant>/am/oauth2/<realm>/.well-known/openid-configuration' },\n" +
        "    oidcClient: { clientId: '<client-id>', redirectUri: '<your-app-origin>/callback', scope: 'openid profile email' },\n" +
        '  });',
    );
  }

  let alertNeedsFocus = false;
  let mappedStep: StepTypes = null;
  let stage: StageComponent | null = null;

  const passkeyAutofill = journeyStore ? setupPasskeyAutofill(journeyStore) : null;

  async function resolveStage(step: StepTypes): Promise<void> {
    if (mappedStep === step) {
      return;
    }

    mappedStep = step;
    const nextStage = step ? await mapStepToStage(step, externalStages) : null;

    // Retain the same component instance when a later step resolves to the same stage.
    if (mappedStep === step) {
      stage = nextStage;
    }
  }

  $: resolveStage($journeyStore?.step?.type === 'Step' ? $journeyStore.step : null);

  function submitForm() {
    if ($journeyStore.loading) {
      return;
    }

    // Abort any in-flight conditional mediation request; ignore failures.
    passkeyAutofill?.abort();
    // Get next step, passing previous step with new data
    const step = $journeyStore.step;
    if (step && step.type === 'Step') {
      journeyStore?.next(step);
    }
  }

  afterUpdate(() => {
    alertNeedsFocus = $journeyStore && !$journeyStore.successful;
  });

  onDestroy(() => {
    passkeyAutofill?.destroy();
  });
</script>

{#if $journeyStore && !$journeyStore.completed}
  {#if $journeyStore && !$journeyStore.step}
    <div class="tw_text-center tw_w-full tw_py-4">
      <Spinner colorClass="tw_text-primary-light" layoutClasses="tw_h-28 tw_w-28" />
    </div>
  {:else if $journeyStore.step?.type === 'Step'}
    {#if stage}
      <svelte:component
        this={stage as typeof SvelteComponent}
        bind:formEl
        {componentStyle}
        form={{
          icon: displayIcon,
          message: $journeyStore.error?.message || '',
          status: $journeyStore.error?.code ? 'error' : 'ok',
          submit: submitForm,
        }}
        journey={{
          configuredJourneys: configuredJourneysStore,
          loading: $journeyStore.loading,
          pop: journeyStore.pop,
          push: journeyStore.push,
          stack,
          redirect: journeyStore.redirect,
          restart: journeyStore.restart,
        }}
        metadata={$journeyStore.metadata}
        step={$journeyStore.step}
      />
    {:else}
      <div class="tw_text-center tw_w-full tw_py-4">
        <Spinner colorClass="tw_text-primary-light" layoutClasses="tw_h-28 tw_w-28" />
      </div>
    {/if}
  {/if}
{:else if $journeyStore && $journeyStore.successful}
  <div class="tw_text-center tw_w-full tw_py-4">
    <Spinner colorClass="tw_text-primary-light" layoutClasses="tw_h-28 tw_w-28" />
  </div>
{:else}
  <Alert id="unrecoverableStepError" needsFocus={alertNeedsFocus} type="error">
    <T html={true} key="unrecoverableError" />
  </Alert>
  <Button style="secondary" onClick={() => journeyStore?.restart()}>
    <T key="tryAgain" />
  </Button>
{/if}
