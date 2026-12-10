/**
 *
 * Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { callbackType } from '@forgerock/journey-client';
import { Device } from '@forgerock/journey-client/device';
import { expect } from 'storybook/test';
import { within } from 'storybook/test';

import { createJourneyStep } from '$public/journey/_utilities/step.mock';
import { deviceProfileMockMessage, deviceProfileMockNoMessage } from './device-profile.mock';
import DeviceProfile from './device-profile.story.svelte';

const stepWithNoMessage = createJourneyStep(deviceProfileMockNoMessage);
const stepWithMessage = createJourneyStep(deviceProfileMockMessage);

export default {
  argTypes: {
    callback: { control: false },
    displayType: {
      control: { type: 'text' },
    },
  },
  component: DeviceProfile,
  parameters: {
    layout: 'fullscreen',
  },
  title: 'Callbacks/DeviceProfile',
};

export const Base = {
  args: {
    callback: stepWithNoMessage.getCallbackOfType(callbackType.DeviceProfileCallback),
  },
};
export const WithMessage = {
  args: {
    callback: stepWithMessage.getCallbackOfType(callbackType.DeviceProfileCallback),
  },
};
export const Interaction = {
  args: {
    ...Base.args,
    callback: stepWithMessage.getCallbackOfType(callbackType.DeviceProfileCallback),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const device = new Device({});
    const cb = stepWithMessage.getCallbackOfType(callbackType.DeviceProfileCallback);

    const msg = canvas.getByText('This is a message');
    await expect(msg).toBeInTheDocument();
    await Promise.resolve(() => {
      console.log('waiting for device profile to be gathered');
    }, 5000);

    const location = cb.isLocationRequired();
    const metadata = cb.isMetadataRequired();

    const deviceProfile = await device.getProfile({ location, metadata });
    expect(deviceProfile.identifier).toBeTruthy();
  },
};
