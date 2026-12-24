import { callbackType } from '@forgerock/journey-client';

import step from './__COMPONENT_SLUG__.mock';
import Story from './__COMPONENT_SLUG__.story.svelte';

export default {
  argTypes: {
    callback: { control: false },
  },
  component: Story,
  parameters: {
    layout: 'fullscreen',
  },
  title: 'Custom/Callback/__COMPONENT_NAME__',
};

export const Base = {
  args: {
    callback: step.getCallbackOfType(callbackType.NameCallback),
  },
};
