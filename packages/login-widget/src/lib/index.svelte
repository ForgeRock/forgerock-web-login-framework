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
  import { applyLogoVars, applyThemeVars } from '$core/_effects/theme.effects';
  import { resolvePageTheme } from '$core/_utilities/theme.utilities';
  import { styleStore } from '$core/style.store';
  import Journey from '$journey/journey.svelte';
  import { mount } from './_utilities/component.utilities';

  import type { SvelteComponent } from 'svelte';

  export let type: 'modal' | 'inline' = 'modal';

  const { customBundle, journeyStore } = api.getDependencies();

  // Variables that reference the Svelte component and the DOM elements
  let dialogComp: SvelteComponent;
  let dialogEl: HTMLDialogElement;
  let formEl: HTMLFormElement;
  let widgetRootEl: HTMLDivElement;

  $: pageTheme = resolvePageTheme(
    $styleStore?.themeCatalog,
    $journeyStore?.metadata?.step?.derived?.themeId,
  );
  $: {
    applyThemeVars(widgetRootEl, pageTheme ?? $styleStore?.theme);
    applyLogoVars(widgetRootEl, $styleStore?.logo);
  }

  onMount(() => {
    mount(dialogComp, dialogEl);
  });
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
      <Journey
        bind:formEl
        componentStyle="modal"
        displayIcon={$styleStore?.stage?.icon ?? !$styleStore?.logo}
        {customBundle}
        {journeyStore}
      />
    </Dialog>
  </div>
{:else}
  <div bind:this={widgetRootEl} class="fr_widget-root">
    <!-- Default `displayIcon` to `true` if `style.stages.icon` is `undefined` or `null` -->
    <Journey
      bind:formEl
      componentStyle="inline"
      displayIcon={$styleStore?.stage?.icon ?? true}
      {customBundle}
      {journeyStore}
    />
  </div>
{/if}

<style>
  .fr_widget-root {
    font-family: var(--fr-font-family, 'Open Sans'), ui-sans-serif, system-ui, sans-serif;
  }
</style>
