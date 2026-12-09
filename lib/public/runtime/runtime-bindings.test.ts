/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import { PLACEHOLDER_NAMES } from '$public/contracts/placeholders';
import { runtimeBindingFor } from './runtime-bindings';

import type { Component } from 'svelte';

import type { PlaceholderCallback } from '$public/contracts/placeholders';

function frozenCallback(type: string, payload: Record<string, unknown>): PlaceholderCallback {
  return Object.freeze({ type, payload: Object.freeze(payload) });
}

function nameCallback(prompt: string, value = ''): PlaceholderCallback {
  return frozenCallback('NameCallback', {
    input: [{ name: 'IDToken1', value }],
    output: [{ name: 'prompt', value: prompt }],
  });
}

function passwordCallback(prompt: string): PlaceholderCallback {
  return frozenCallback('PasswordCallback', {
    input: [{ name: 'IDToken2', value: '' }],
    output: [{ name: 'prompt', value: prompt }],
  });
}

function textOutputCallback(message: string, messageType: string): PlaceholderCallback {
  return frozenCallback('TextOutputCallback', {
    input: [],
    output: [
      { name: 'message', value: message },
      { name: 'messageType', value: messageType },
    ],
  });
}

function renderBinding(callback: PlaceholderCallback): string {
  const binding = runtimeBindingFor('CallbackMapper');
  if (binding === undefined) {
    throw new Error('no runtime binding for CallbackMapper');
  }
  const { body } = render(binding.component as Component, {
    props: { callback },
  });
  return body;
}

const binding = runtimeBindingFor('CallbackMapper');
if (binding === undefined) {
  throw new Error('no runtime binding for CallbackMapper');
}

describe('runtimeBindingFor', () => {
  it('resolves a binding for every name in the closed placeholder set', () => {
    const unresolved = PLACEHOLDER_NAMES.filter((name) => runtimeBindingFor(name) === undefined);
    expect(
      unresolved,
      `placeholder(s) without a runtime binding: ${unresolved.join(', ')}`,
    ).toEqual([]);
  });

  it('returns undefined for a name outside the closed set', () => {
    expect(runtimeBindingFor('JourneyStore')).toBeUndefined();
  });

  it('binds CallbackMapper to a component (not the preview stub)', () => {
    const binding = runtimeBindingFor('CallbackMapper');
    expect(binding).toBeDefined();
    expect(binding?.component).toBeDefined();
  });

  it('renders a labeled text input for a name callback payload', () => {
    const body = renderBinding(nameCallback('User Name'));

    const input = body.match(/<input\b[^>]*>/)?.[0];
    expect(input).toBeDefined();
    expect(input).toMatch(/type="text"/);
    expect(body).toContain('User Name');
  });

  it('renders a password input for a password callback payload', () => {
    const body = renderBinding(passwordCallback('Password'));

    const input = body.match(/<input\b[^>]*>/)?.[0];
    expect(input).toBeDefined();
    expect(input).toMatch(/type="password"/);
    expect(body).toContain('Password');
  });

  it('renders a message for a text output payload', () => {
    const body = renderBinding(textOutputCallback('Welcome to the journey', '0'));

    expect(body).toContain('Welcome to the journey');
  });

  it('renders the runtime fallback sentence for types outside the mapper subset', () => {
    const body = renderBinding(frozenCallback('RecaptchaCallback', { input: [], output: [] }));

    expect(body).toContain('Unknown callback encountered: RecaptchaCallback');
  });

  it('renders no submit control: submission belongs to the stage', () => {
    const body = renderBinding(nameCallback('User Name'));

    expect(body).not.toMatch(/<button/);
  });

  it('preserves values from the payload through the binding', () => {
    const body = renderBinding(nameCallback('Email', 'jdoe@example.com'));

    const input = body.match(/<input\b[^>]*>/)?.[0];
    expect(input).toBeDefined();
    expect(input).toMatch(/value="jdoe@example\.com"/);
  });

  it('rehydrates when the callback prop changes to a different callback', () => {
    // Render twice with two different payloads through the same component
    // reference: a stage loop reuses mapper instances across steps, so the
    // hydration must follow the prop, not the first render.
    const first = render(binding.component as Component, {
      props: { callback: nameCallback('User Name') },
    });
    const second = render(binding.component as Component, {
      props: { callback: passwordCallback('Password') },
    });

    expect(first.body).toContain('User Name');
    expect(first.body).toMatch(/type="text"/);
    expect(second.body).toContain('Password');
    expect(second.body).toMatch(/type="password"/);
  });

  it.each([
    {
      name: 'missing input',
      callback: frozenCallback('NameCallback', {
        output: [{ name: 'prompt', value: 'User Name' }],
      }),
      type: 'NameCallback',
    },
    {
      name: 'missing output',
      callback: frozenCallback('TextOutputCallback', {}),
      type: 'TextOutputCallback',
    },
  ])('renders the fallback sentence for $name instead of crashing', ({ callback, type }) => {
    const body = renderBinding(callback);

    expect(body).toContain(`Unknown callback encountered: ${type}`);
  });
});
