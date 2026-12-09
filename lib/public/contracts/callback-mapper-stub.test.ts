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

function renderStub(callback: PlaceholderCallback) {
  return render(CallbackMapperStub, {
    props: { callback, submit: async () => {} },
  });
}

describe('CallbackMapperStub', () => {
  it('renders the static placeholder content for any callback', () => {
    const { body } = renderStub(
      frozenCallback('NameCallback', {
        input: [{ name: 'IDToken1', value: 'jdoe@example.com' }],
        output: [{ name: 'prompt', value: 'User Name' }],
      }),
    );

    expect(body).toContain('Callback placeholder');
    expect(body).toContain('NameCallback');
  });

  it('renders the same generic content regardless of the payload', () => {
    const name = renderStub(
      frozenCallback('NameCallback', {
        input: [{ name: 'IDToken1', value: 'jdoe@example.com' }],
        output: [{ name: 'prompt', value: 'User Name' }],
      }),
    ).body;
    const unknown = renderStub(frozenCallback('RecaptchaCallback', { input: [], output: [] })).body;
    const malformed = renderStub(frozenCallback('TextOutputCallback', {})).body;

    const generic = (body: string) =>
      body
        .replace(/NameCallback|RecaptchaCallback|TextOutputCallback/g, 'TYPE')
        .replace(/<[^>]*>/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    expect(generic(name)).toBe(generic(unknown));
    expect(generic(name)).toBe(generic(malformed));
  });

  it('never throws for any payload shape', () => {
    expect(() => renderStub(frozenCallback('TextOutputCallback', {}))).not.toThrow();
    expect(() => renderStub(frozenCallback('NameCallback', { input: 'garbage' }))).not.toThrow();
  });

  it('renders no submit control: submission belongs to the stage', () => {
    const { body } = renderStub(frozenCallback('NameCallback', { input: [], output: [] }));

    expect(body).not.toMatch(/<button/);
  });

  it('renders no input control: the placeholder collects no values', () => {
    const { body } = renderStub(frozenCallback('NameCallback', { input: [], output: [] }));

    expect(body).not.toMatch(/<input/);
  });

  it('renders no journey-internal markup: no runtime data attributes', () => {
    const { body } = renderStub(frozenCallback('NameCallback', { input: [], output: [] }));

    expect(body).not.toMatch(/data-journey/);
  });
});
