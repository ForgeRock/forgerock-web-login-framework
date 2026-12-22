/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { callbackType } from '@forgerock/journey-client';
import { expect } from 'storybook/test';
import { within } from 'storybook/test';

import { createJourneyStep } from '$public/journey/_utilities/step.mock';
import { pingOneRecognizeMock } from './ping-one-recognize.mock';
import PingOneRecognizeStory from './ping-one-recognize.story.svelte';

const step = createJourneyStep(pingOneRecognizeMock);

export default {
  argTypes: {
    callback: { control: false },
  },
  component: PingOneRecognizeStory,
  parameters: {
    layout: 'fullscreen',
  },
  title: 'Callbacks/PingOneRecognize',
};

export const Base = {
  args: {
    callback: step.getCallbackOfType(callbackType.PingOneRecognizeCallback),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // The widget renders only a screen-reader status shell — the biometric UI
    // belongs to the PingOne Recognize SDK, so no camera controls are expected.
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
    await expect(canvas.queryByRole('textbox')).not.toBeInTheDocument();
  },
};
