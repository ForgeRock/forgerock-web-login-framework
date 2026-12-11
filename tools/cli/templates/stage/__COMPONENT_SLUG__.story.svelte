<!--
  Story wrapper for the __COMPONENT_NAME__ stage.
-->

<script lang="ts">
  import Centered from '$components/primitives/box/centered.svelte';
  import { buildCallbackMetadata, buildStepMetadata } from '$journey/_utilities/metadata.utilities';
  import { initCheckValidation } from '$public/journey/stages/_utilities/step.utilities';
  import { initialize as initializeLinks } from '$public/links.store';
  import { initialize as initializeStyles } from '$public/style.store';
  import __COMPONENT_NAME_PASCAL__ from './__COMPONENT_SLUG__.svelte';

  import type { JourneyControls, JourneyStepView, StageForm } from 'login-framework';

  import type { StyleObject } from '$public/style.store';

  export let form: StageForm;
  export let journey: JourneyControls;
  export let step: JourneyStepView;
  export let style: StyleObject = {};

  const callbackMetadata = buildCallbackMetadata(step, initCheckValidation(), undefined);
  const stepMetadata = buildStepMetadata(callbackMetadata, undefined, step.getStage());
  const metadata = {
    callbacks: callbackMetadata,
    step: stepMetadata,
  };

  initializeLinks({ termsAndConditions: '/' });
  initializeStyles(style);
</script>

<Centered>
  <svelte:component
    this={__COMPONENT_NAME_PASCAL__}
    componentStyle="modal"
    {form}
    {journey}
    {metadata}
    {step}
  />
</Centered>
