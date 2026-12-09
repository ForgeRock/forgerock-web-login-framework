<!--
 
 Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 
 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.
 
 -->

<script context="module" lang="ts">
  import './main.css';
  import { componentApi } from './_utilities/component.utilities';
  import { widgetApiFactory } from './widget.api';

  const api = widgetApiFactory(componentApi());

  export const configure = api.configure;
  export const journey = api.journey;
  export const component = componentApi;
  export const user = api.user;
  export const protect = api.protect;
</script>

<script lang="ts">
  import { onMount } from 'svelte';

  import Dialog from '$components/compositions/dialog/dialog.svelte';
  import Spinner from '$components/primitives/spinner/spinner.svelte';
  import { applyLogoVars, applyThemeVars } from '$core/_effects/theme.effects';
  import { resolvePageTheme } from '$core/_utilities/theme.utilities';
  import { styleStore } from '$core/style.store';
  import { loadCustomBundle } from '$journey/_utilities/registry/load-custom-bundle.effects';
  import Journey from '$journey/journey.svelte';
  import { mount } from './_utilities/component.utilities';

  import type { SvelteComponent } from 'svelte';

  import type { CustomComponentBundle } from '$journey/_utilities/registry/registry.interfaces';

  export let type: 'modal' | 'inline' = 'modal';

  const { customComponentsBundleUrl, journeyStore } = api.getDependencies();

  // Variables that reference the Svelte component and the DOM elements
  let dialogComp: SvelteComponent;
  let dialogEl: HTMLDialogElement;
  let formEl: HTMLFormElement;
  let widgetRootEl: HTMLDivElement;

  const customBundlePromise = new Promise<CustomComponentBundle | null>((resolve) => {
    onMount(async () => {
      mount(dialogComp, dialogEl);
      const customBundle = customComponentsBundleUrl
        ? await loadCustomBundle(customComponentsBundleUrl)
        : null;
      resolve(customBundle);
    });
  });

  $: pageTheme = resolvePageTheme(
    $styleStore?.themeCatalog,
    $journeyStore?.metadata?.step?.derived?.themeId,
  );
  $: {
    applyThemeVars(widgetRootEl, pageTheme ?? $styleStore?.theme);
    applyLogoVars(widgetRootEl, $styleStore?.logo);
  }
</script>

{#if type === 'modal'}
  <div bind:this={widgetRootEl} class="fr_widget-root">
    <Dialog
      bind:dialogEl
      bind:this={dialogComp}
      dialogId="sampleDialog"
      withHeader={$styleStore?.sections?.header}
    >
      <!-- Default `displayIcon` to `true` if `style.stages.icon` is `undefined` or `null` -->
      {#await customBundlePromise}
        <div class="tw_text-center tw_w-full tw_py-4">
          <Spinner colorClass="tw_text-primary-light" layoutClasses="tw_h-28 tw_w-28" />
        </div>
      {:then customBundle}
        <Journey
          bind:formEl
          componentStyle="modal"
          displayIcon={$styleStore?.stage?.icon ?? !$styleStore?.logo}
          {customBundle}
          {journeyStore}
        />
      {/await}
    </Dialog>
  </div>
{:else}
  <div bind:this={widgetRootEl} class="fr_widget-root">
    <!-- Default `displayIcon` to `true` if `style.stages.icon` is `undefined` or `null` -->
    {#await customBundlePromise}
      <div class="tw_text-center tw_w-full tw_py-4">
        <Spinner colorClass="tw_text-primary-light" layoutClasses="tw_h-28 tw_w-28" />
      </div>
    {:then customBundle}
      <Journey
        bind:formEl
        componentStyle="inline"
        displayIcon={$styleStore?.stage?.icon ?? true}
        {customBundle}
        {journeyStore}
      />
    {/await}
  </div>
{/if}

<style>
  .fr_widget-root {
    font-family: var(--fr-font-family, 'Open Sans'), ui-sans-serif, system-ui, sans-serif;
  }
</style>
