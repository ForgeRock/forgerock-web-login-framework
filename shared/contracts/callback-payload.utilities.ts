/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

/**
 * Pure parser from an AM callback payload to the typed view the preview stub
 * renders.
 *
 * The stub cannot import the real callback classes (they live in the journey
 * runtime, and the artifact must stay journey-free), so it works from the raw
 * payload instead. Rendering decides on this discriminated union: text-input
 * views become the artifact's Input primitive, message views become Text or
 * Alert, and unknown views render the same fallback sentence as the runtime's
 * unknown-callback renderer.
 */

import sanitize from 'xss';

import type { PlaceholderCallback } from './placeholders';

/** A labeled single-line input rendered from a Name/Password/TextInput payload. */
export interface TextInputView {
  readonly kind: 'text-input';
  readonly inputType: 'text' | 'password';
  readonly label: string;
  readonly name: string;
  readonly value: string;
}

/** A safe-to-render message rendered from a TextOutput-style payload. */
export interface MessageView {
  readonly kind: 'message';
  readonly html: string;
  readonly messageType: 'info' | 'warning' | 'error';
}

/** The fallback for callback types the stub subset does not cover. */
export interface UnknownView {
  readonly kind: 'unknown';
  readonly type: string;
}

/** The closed view union the preview stub knows how to render. */
export type CallbackPayloadView = TextInputView | MessageView | UnknownView;

/** AM message-type code for a warning message. */
const MESSAGE_TYPE_WARNING = '1';
/** AM message-type code for an error message. */
const MESSAGE_TYPE_ERROR = '2';

interface PayloadEntry {
  readonly name?: unknown;
  readonly value?: unknown;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : undefined;
}

function outputValue(payload: Record<string, unknown>, name: string): unknown {
  const outputs = Array.isArray(payload.output) ? payload.output : [];
  const named = outputs
    .map((entry) => asRecord(entry))
    .find((entry) => entry !== undefined && entry.name === name);
  return named?.value;
}

function firstInputEntry(payload: Record<string, unknown>): PayloadEntry | undefined {
  return Array.isArray(payload.input)
    ? (asRecord((payload.input as unknown[])[0]) as PayloadEntry | undefined)
    : undefined;
}

function messageTypeFromCode(code: unknown): MessageView['messageType'] {
  switch (code) {
    case MESSAGE_TYPE_WARNING:
      return 'warning';
    case MESSAGE_TYPE_ERROR:
      return 'error';
    default:
      return 'info';
  }
}

function parseTextInput(
  type: string,
  payload: Record<string, unknown>,
): TextInputView | UnknownView {
  const input = firstInputEntry(payload);
  const prompt = outputValue(payload, 'prompt');
  const value = input?.value;
  return {
    kind: 'text-input',
    inputType: type === 'PasswordCallback' ? 'password' : 'text',
    label: typeof prompt === 'string' ? prompt : '',
    name: typeof input?.name === 'string' ? input.name : '',
    value: typeof value === 'string' ? value : '',
  };
}

function parseMessage(payload: Record<string, unknown>): MessageView | UnknownView {
  const message = outputValue(payload, 'message');
  if (typeof message !== 'string') {
    return { kind: 'unknown', type: 'TextOutputCallback' };
  }
  return {
    kind: 'message',
    html: sanitize(message),
    messageType: messageTypeFromCode(outputValue(payload, 'messageType')),
  };
}

/**
 * Parse a callback's raw AM payload into the stub's render view. Total over
 * the input: any payload, recognized or not, produces a view, so a stub-bound
 * component never renders `undefined` for a step the runtime would render.
 */
export function parseCallbackPayload(callback: PlaceholderCallback): CallbackPayloadView {
  const payload = asRecord(callback.payload);
  if (payload === undefined) {
    return { kind: 'unknown', type: callback.type };
  }

  switch (callback.type) {
    case 'NameCallback':
    case 'TextInputCallback':
      return parseTextInput(callback.type, payload);
    case 'PasswordCallback':
      return parseTextInput(callback.type, payload);
    case 'TextOutputCallback':
    case 'SuspendedTextOutputCallback':
      return parseMessage(payload);
    default:
      return { kind: 'unknown', type: callback.type };
  }
}
