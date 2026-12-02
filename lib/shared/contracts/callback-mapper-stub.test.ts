/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import CallbackMapperStub from './callback-mapper-stub.svelte';

import type { PlaceholderCallback } from './placeholders';

function frozenCallback(type: string, payload: Record<string, unknown>): PlaceholderCallback {
  return Object.freeze({ type, payload: Object.freeze(payload) });
}

function nameCallback(prompt: string, value = ''): PlaceholderCallback {
  return frozenCallback('NameCallback', {
    input: [{ name: 'IDToken1', value }],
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

function renderStub(callback: PlaceholderCallback) {
  return render(CallbackMapperStub, {
    props: { callback, submit: async () => {} },
  });
}

describe('CallbackMapperStub', () => {
  it('renders a text input for a name callback payload', () => {
    const { body } = renderStub(nameCallback('User Name'));

    const input = body.match(/<input\b[^>]*>/)?.[0];
    expect(input).toBeDefined();
    expect(input).toMatch(/type="text"/);
    expect(input).toMatch(/value=""/);
    expect(body).toContain('User Name');
  });

  it('renders a password input for a password callback payload', () => {
    const { body } = renderStub(
      frozenCallback('PasswordCallback', {
        input: [{ name: 'IDToken2', value: '' }],
        output: [{ name: 'prompt', value: 'Password' }],
      }),
    );

    const input = body.match(/<input\b[^>]*>/)?.[0];
    expect(input).toBeDefined();
    expect(input).toMatch(/type="password"/);
    expect(body).toContain('Password');
  });

  it('renders a message view for a text output payload', () => {
    const { body } = renderStub(textOutputCallback('Welcome to the journey', '0'));

    expect(body).toContain('Welcome to the journey');
  });

  it('renders the unknown-callback fallback for types outside the stub subset', () => {
    const { body } = renderStub(frozenCallback('RecaptchaCallback', { input: [], output: [] }));

    expect(body).toContain('Unknown callback encountered: RecaptchaCallback');
  });

  it('renders the fallback for a malformed payload without throwing', () => {
    const { body } = renderStub(frozenCallback('TextOutputCallback', {}));

    expect(body).toContain('Unknown callback encountered: TextOutputCallback');
  });

  it('renders no submit control: submission belongs to the stage, as in the runtime', () => {
    const { body } = renderStub(nameCallback('User Name'));

    expect(body).not.toMatch(/<button/);
  });

  it('maps one callback per invocation: two invocations render two inputs', () => {
    const first = renderStub(nameCallback('User Name')).body;
    const second = renderStub(nameCallback('Email', 'jdoe@example.com')).body;

    expect((first.match(/<input\b/g) ?? []).length).toBe(1);
    expect((second.match(/<input\b/g) ?? []).length).toBe(1);
    expect(second).toContain('jdoe@example.com');
  });

  it('never renders journey-internal markup: no runtime data attributes', () => {
    const { body } = renderStub(nameCallback('User Name'));

    expect(body).not.toMatch(/data-journey/);
  });
});
