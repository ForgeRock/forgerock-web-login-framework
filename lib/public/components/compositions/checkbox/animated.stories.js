/**
 *
 * Copyright © 2025 - 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { expect, fn } from 'storybook/test';
import { userEvent, within } from 'storybook/test';

import Checkbox from './animated.story.svelte';

export default {
  argTypes: {
    label: {
      control: { type: 'text' },
    },
    key: {
      control: { type: 'text' },
    },
    value: {
      control: { type: 'boolean' },
    },
  },
  component: Checkbox,
  parameters: {
    layout: 'centered',
  },
  title: 'Compositions/Checkbox: Animated',
};

export const Base = {
  args: {
    label: 'Check me!',
    key: 'uniqueId',
    onChange: () => console.log('Checkbox value updated'),
    value: false,
  },
};

export const Checked = {
  args: {
    label: 'Check me!',
    key: 'uniqueId',
    onChange: () => console.log('Checkbox value updated'),
    value: true,
  },
};

export const Error = {
  args: {
    ...Base.args,
    onChange: fn(),
    checkValidity: fn((event) => {
      const el = event.target;
      return el.checked;
    }),
    message: 'Please accept this',
    label: 'Check to accept this agreement',
  },
};

export const LongLabel = {
  args: {
    label:
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
    key: 'uniqueId',
    onChange: () => console.log('Checkbox value updated'),
    value: false,
  },
};

export const Interaction = {
  args: { ...Error.args, errorMessage: '', withForm: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await new Promise((resolve) => setTimeout(resolve, 1000));

    await userEvent.tab();

    await new Promise((resolve) => setTimeout(resolve, 1000));

    await userEvent.tab();

    await new Promise((resolve) => setTimeout(resolve, 1000));

    const submitButton = canvas.getByText('Trigger Error');
    await userEvent.click(submitButton);

    await expect(canvas.queryByText('Please accept this')).toBeVisible();

    await new Promise((resolve) => setTimeout(resolve, 1000));

    const inputEl = canvas.getByLabelText('Check to accept this agreement', {
      selector: 'input',
    });
    await userEvent.click(inputEl);

    expect(Error.args.checkValidity).toHaveBeenCalled();
    expect(Error.args.onChange).toHaveBeenCalled();

    await new Promise((resolve) => setTimeout(resolve, 1000));

    await userEvent.tab();
    await userEvent.click(submitButton);

    await new Promise((resolve) => setTimeout(resolve, 1000));

    await expect(canvas.queryByText('Please accept this')).not.toBeVisible();
  },
};
