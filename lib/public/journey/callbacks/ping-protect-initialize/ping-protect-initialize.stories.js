/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms of the MIT license. See the
 * LICENSE file for more details.
 *
 **/

import { callbackType } from '@forgerock/journey-client';
import { expect, fn, waitFor } from 'storybook/test';

import { createJourneyStep } from '$public/journey/_utilities/step.mock';
import { PingProtectInitializeData } from './ping-initialize.mock';
import PingProtectInitialize from './ping-protect-initialize.svelte';

const step = createJourneyStep({ ...PingProtectInitializeData, authId: 'protect-init-story' });
const callback = step.getCallbackOfType(callbackType.PingOneProtectInitializeCallback);

export default {
  argTypes: {
    callback: { control: false },
  },
  component: PingProtectInitialize,
  parameters: {
    layout: 'fullscreen',
  },
  title: 'Callbacks/PingProtectInitialize',
};

export const SuccessInteraction = {
  args: {
    callback,
    selfSubmitFunction: fn(),
  },
  loaders: [
    () => {
      const signals = {
        getData: fn().mockResolvedValue('mock-signals'),
        init: fn().mockResolvedValue(undefined),
        pauseBehavioralData: fn(),
        resumeBehavioralData: fn(),
      };

      Object.defineProperty(window, '_pingOneSignals', {
        configurable: true,
        get: () => signals,
        set: () => {},
      });

      return { signals };
    },
  ],
  play: async ({ args, loaded }) => {
    await waitFor(() => expect(loaded.signals.init).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(args.selfSubmitFunction).toHaveBeenCalledTimes(1));
    await expect(callback.payload.input[0]).toEqual({
      name: 'idtoken1clienterror',
      value: '',
    });
  },
};
