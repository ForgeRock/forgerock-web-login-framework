<!--

 Copyright © 2025-2026 Ping Identity Corporation. All right reserved.

 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.

 -->

<script lang="ts">
  import { afterUpdate, onDestroy } from 'svelte';

  import T from '$components/_utilities/locale-strings.svelte';
  import Alert from '$components/primitives/alert/alert.svelte';
  import Button from '$components/primitives/button/button.svelte';
  import Spinner from '$components/primitives/spinner/spinner.svelte';
  import { setupPasskeyAutofill } from '$core/journey/stages/_effects/webauthn.effects';
  import { mapStepToStage } from '$journey/_utilities/map-stage.utilities';
  import { getCustomBundle } from '$journey/_utilities/registry/load-custom-bundle.effects';
  import { stack } from '$journey/journey.store';

  import type { SvelteComponent } from 'svelte';

  import type { JourneyStore, StageRegistryEntry } from '$journey/journey.interfaces';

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

  // The bundle promise is configured once by the host (app page or widget
  // configure); this component only awaits it. A null bundle renders core
  // stages — the module cache makes repeat resolutions cheap, and a failed
  // load resolves null instead of throwing, so there is no error path here.
  const customBundle = getCustomBundle();

  const passkeyAutofill = journeyStore ? setupPasskeyAutofill(journeyStore) : null;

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
  {:else}
    {#await customBundle}
      <!--
        A Custom Component bundle is still importing: hold the first step render
        until it settles, so the form mounts once, on its final component.
      -->
      <div class="tw_text-center tw_w-full tw_py-4">
        <Spinner colorClass="tw_text-primary-light" layoutClasses="tw_h-28 tw_w-28" />
      </div>
    {:then bundle}
      {#if $journeyStore.step?.type === 'Step'}
        <svelte:component
          this={mapStepToStage(
            $journeyStore.step,
            externalStages,
            bundle?.stages ?? {},
          ) as typeof SvelteComponent}
          bind:formEl
          {componentStyle}
          form={{
            icon: displayIcon,
            message: $journeyStore.error?.message || '',
            status: $journeyStore.error?.code ? 'error' : 'ok',
            submit: submitForm,
          }}
          journey={{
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
      {/if}
    {/await}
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
