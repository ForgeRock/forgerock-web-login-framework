import { fn } from 'storybook/test';
import { writable } from 'svelte/store';

import { configuredJourneysStore } from '$journey/config.store';
import step from './__COMPONENT_SLUG__.mock';
import Story from './__COMPONENT_SLUG__.story.svelte';

export default {
  argTypes: {
    form: { control: false },
    journey: { control: false },
    step: { control: false },
  },
  component: Story,
  parameters: {
    layout: 'fullscreen',
  },
  title: 'Custom/Stage/__COMPONENT_NAME__',
};

export const Base = {
  args: {
    form: {
      icon: true,
      message: '',
      status: 'ok',
      submit: fn(),
    },
    journey: {
      configuredJourneys: configuredJourneysStore,
      loading: false,
      pop: fn(),
      push: fn(),
      redirect: fn(),
      restart: fn(),
      stack: writable([]),
    },
    step,
  },
};
