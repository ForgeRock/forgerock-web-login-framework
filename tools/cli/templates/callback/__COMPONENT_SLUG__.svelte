<!--
@component
Type: callback
Name: __COMPONENT_NAME__

Custom callback component. Replace this description with your own.
-->

<script lang="ts">
  import type { BaseCallback } from '@forgerock/journey-client/types';
  import type { CallbackProps } from 'login-framework';

  type ComponentProps = CallbackProps<BaseCallback>;

  /**
   * The host supplies only these props. Do not add required props of your own.
   * Use callback.getInputValue() and callback.setInputValue() for submitted values.
   */
  export let callback: ComponentProps['callback'];
  export let callbackMetadata: ComponentProps['callbackMetadata'] = null;
  export let selfSubmitFunction: ComponentProps['selfSubmitFunction'] = () => {};
  export let stepMetadata: ComponentProps['stepMetadata'] = null;
  export let style: ComponentProps['style'] = {};

  void callback;
  void callbackMetadata;
  void selfSubmitFunction;
  void stepMetadata;
  void style;
</script>

<div
  class="__COMPONENT_SLUG__ tw_p-4 tw_rounded-lg tw_border tw_border-secondary-light dark:tw_border-secondary-dark"
>
  <p class="tw_text-base tw_text-secondary-dark dark:tw_text-secondary-light">
    __COMPONENT_NAME__ callback. Replace this with your implementation.
  </p>
</div>

<style>
  .__COMPONENT_SLUG__ {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
</style>
