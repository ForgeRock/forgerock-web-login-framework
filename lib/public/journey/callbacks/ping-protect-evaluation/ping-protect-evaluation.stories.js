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
import { protectStore } from '$public/protect/protect.store';
import { pingProtectEvaluate } from './ping-evaluate.mock';
import PingProtectEvaluation from './ping-protect-evaluation.svelte';

const step = createJourneyStep({ ...pingProtectEvaluate, authId: 'protect-evaluation-story' });
const callback = step.getCallbackOfType(callbackType.PingOneProtectEvaluationCallback);

export default {
  argTypes: {
    callback: { control: false },
  },
  component: PingProtectEvaluation,
  parameters: {
    layout: 'fullscreen',
  },
  title: 'Callbacks/PingProtectEvaluation',
};

export const SuccessInteraction = {
  args: {
    callback,
    pingProtect: {
      envId: '',
      behavioralDataCollection: true,
    },
    selfSubmitFunction: fn(),
  },
  loaders: [
    async () => {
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

      await protectStore.start({ envId: 'storybook-protect' });

      return { signals };
    },
  ],
  play: async ({ args, loaded }) => {
    await waitFor(() => expect(args.selfSubmitFunction).toHaveBeenCalledTimes(1));
    await expect(loaded.signals.pauseBehavioralData).toHaveBeenCalled();
    await expect(callback.payload.input[0]).toEqual({
      name: 'IDToken1signals',
      value: 'mock-signals',
    });
  },
};
