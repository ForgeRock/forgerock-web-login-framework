/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { describe, expect, it } from 'vitest';

import { parseCallbackPayload } from './callback-payload.utilities';

import type { PlaceholderCallback } from './placeholders';

function freezeCallback(type: string, payload: Record<string, unknown>): PlaceholderCallback {
  return Object.freeze({ type, payload: Object.freeze(payload) });
}

describe('parseCallbackPayload', () => {
  it('maps a name callback payload to a labeled text input view', () => {
    const view = parseCallbackPayload(
      freezeCallback('NameCallback', {
        input: [{ name: 'IDToken1', value: '' }],
        output: [{ name: 'prompt', value: 'User Name' }],
      }),
    );

    expect(view).toEqual({
      kind: 'text-input',
      inputType: 'text',
      label: 'User Name',
      name: 'IDToken1',
      value: '',
    });
  });

  it('maps a password callback payload to a password input view', () => {
    const view = parseCallbackPayload(
      freezeCallback('PasswordCallback', {
        input: [{ name: 'IDToken2', value: '' }],
        output: [{ name: 'prompt', value: 'Password' }],
      }),
    );

    expect(view).toEqual({
      kind: 'text-input',
      inputType: 'password',
      label: 'Password',
      name: 'IDToken2',
      value: '',
    });
  });

  it('passes through a prefilled text input value', () => {
    const view = parseCallbackPayload(
      freezeCallback('TextInputCallback', {
        input: [{ name: 'IDToken1', value: 'jdoe' }],
        output: [{ name: 'prompt', value: 'Username' }],
      }),
    );

    expect(view).toEqual({
      kind: 'text-input',
      inputType: 'text',
      label: 'Username',
      name: 'IDToken1',
      value: 'jdoe',
    });
  });

  it('maps a text output payload to a sanitized info message view', () => {
    const view = parseCallbackPayload(
      freezeCallback('TextOutputCallback', {
        input: [],
        output: [
          { name: 'message', value: '<p>Welcome</p><script>alert(1)</script>' },
          { name: 'messageType', value: '0' },
        ],
      }),
    );

    expect(view).toEqual({
      kind: 'message',
      // The xss sanitizer drops the <script> element and escapes its text,
      // exactly as the runtime's TextOutput callback renders the same payload.
      html: '<p>Welcome</p>&lt;script&gt;alert(1)&lt;/script&gt;',
      messageType: 'info',
    });
  });

  it('maps a text output payload with an error message type', () => {
    const view = parseCallbackPayload(
      freezeCallback('TextOutputCallback', {
        input: [],
        output: [
          { name: 'message', value: 'Something went wrong' },
          { name: 'messageType', value: '2' },
        ],
      }),
    );

    expect(view).toEqual({
      kind: 'message',
      html: 'Something went wrong',
      messageType: 'error',
    });
  });

  it('maps a suspended text output payload like a text output', () => {
    const view = parseCallbackPayload(
      freezeCallback('SuspendedTextOutputCallback', {
        input: [],
        output: [
          { name: 'message', value: 'Check your email' },
          { name: 'messageType', value: '1' },
        ],
      }),
    );

    expect(view).toEqual({
      kind: 'message',
      html: 'Check your email',
      messageType: 'warning',
    });
  });

  it('falls back to an unknown view for types outside the stub subset', () => {
    const view = parseCallbackPayload(
      freezeCallback('RecaptchaCallback', {
        input: [],
        output: [],
      }),
    );

    expect(view).toEqual({ kind: 'unknown', type: 'RecaptchaCallback' });
  });

  it('falls back to an unknown view for a malformed payload', () => {
    const view = parseCallbackPayload(freezeCallback('TextOutputCallback', {}));

    expect(view).toEqual({ kind: 'unknown', type: 'TextOutputCallback' });
  });

  it('renders an empty label when the payload has no prompt', () => {
    const view = parseCallbackPayload(
      freezeCallback('NameCallback', {
        input: [{ name: 'IDToken1', value: '' }],
        output: [],
      }),
    );

    expect(view).toEqual({
      kind: 'text-input',
      inputType: 'text',
      label: '',
      name: 'IDToken1',
      value: '',
    });
  });

  it('never mutates the payload it parses', () => {
    const payload = {
      input: [{ name: 'IDToken1', value: '' }],
      output: [{ name: 'prompt', value: 'User Name' }],
    };
    const callback = freezeCallback('NameCallback', payload);
    const before = JSON.stringify(payload);

    parseCallbackPayload(callback);

    expect(JSON.stringify(payload)).toBe(before);
  });
});
