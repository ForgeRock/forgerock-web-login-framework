/**
 *
 * Copyright © 2025 - 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { expect, waitFor } from 'storybook/test';

import { applyThemeVars } from '$internal/_effects/theme.effects';
import Alert from './alert.story.svelte';

export default {
  component: Alert,
  parameters: {
    layout: 'centered',
  },
  title: 'Primitives/Alert',
};

export const Base = {
  args: {
    message: 'Your profile has been updated.',
  },
};
export const Info = {
  args: {
    type: 'info',
    message: 'Your profile has been updated.',
  },
};
export const RuntimeInfoInteraction = {
  args: Info.args,
  play: async ({ canvasElement }) => {
    const alertElement = canvasElement.querySelector('#alertStory');
    const initialStyle = canvasElement.getAttribute('style');
    expect(alertElement).not.toBeNull();
    const initialBackground = getComputedStyle(alertElement).backgroundColor;

    try {
      applyThemeVars(canvasElement, { primaryColor: '#cc0000' });
      expect(canvasElement.style.getPropertyValue('--tw-colors-primary-light-hs')).toBe('0, 100%');
      expect(canvasElement.style.getPropertyValue('--tw-colors-primary-light-l')).toBe('40%');

      await waitFor(() => {
        const resolvedStyle = getComputedStyle(alertElement);
        expect(resolvedStyle.borderColor).toBe('rgb(204, 0, 0)');
        expect(resolvedStyle.backgroundColor).not.toBe(initialBackground);
      });
    } finally {
      applyThemeVars(canvasElement, undefined);
      if (initialStyle !== null) {
        canvasElement.setAttribute('style', initialStyle);
      }
    }
  },
};
export const Error = {
  args: {
    type: 'error',
    message: 'Provided credentials are incorrect.',
  },
};
export const Success = {
  args: {
    type: 'success',
    message: 'Your password was successfully changed.',
  },
};
export const Warning = {
  args: {
    type: 'warning',
    message: 'Please review provided information.',
  },
};
