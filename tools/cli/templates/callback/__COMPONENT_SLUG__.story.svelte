<!--
  Story wrapper for the __COMPONENT_NAME__ callback.
-->

<script lang="ts">
  import Centered from '$components/primitives/box/centered.svelte';
  import __COMPONENT_NAME_PASCAL__ from './__COMPONENT_SLUG__.svelte';

  import type { BaseCallback } from '@forgerock/journey-client/types';
  import type { CallbackProps } from 'login-framework';

  type ComponentProps = CallbackProps<BaseCallback>;

  export let callback: ComponentProps['callback'];
  export let callbackMetadata: ComponentProps['callbackMetadata'] = null;
  export let selfSubmitFunction: ComponentProps['selfSubmitFunction'] = () => {};
  export let stepMetadata: ComponentProps['stepMetadata'] = null;
  export let style: ComponentProps['style'] = {};

  const defaultCallbackMetadata: NonNullable<ComponentProps['callbackMetadata']> = {
    derived: {
      canForceUserInputOptionality: false,
      isFirstInvalidInput: false,
      isReadyForSubmission: false,
      isSelfSubmitting: false,
      isUserInputRequired: true,
      autocompleteValues: undefined,
    },
    idx: 0,
  };

  const defaultStepMetadata: NonNullable<ComponentProps['stepMetadata']> = {
    derived: {
      isStepSelfSubmittable: () => false,
      isUserInputOptional: false,
      numOfCallbacks: 1,
      numOfSelfSubmittableCbs: 0,
      numOfUserInputCbs: 1,
    },
  };

  $: mergedCallbackMetadata = { ...defaultCallbackMetadata, ...callbackMetadata };
  $: mergedStepMetadata = stepMetadata ?? defaultStepMetadata;
</script>

<Centered>
  <svelte:component
    this={__COMPONENT_NAME_PASCAL__}
    {callback}
    callbackMetadata={mergedCallbackMetadata}
    {style}
    {selfSubmitFunction}
    stepMetadata={mergedStepMetadata}
  />
</Centered>
