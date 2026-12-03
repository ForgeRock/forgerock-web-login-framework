/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { describe, expect, it } from 'vitest';

import { convertStringToKey } from './i18n.utilities';

/**
 * convertStringToKey normalizes AM failure text into an i18n key.
 *
 * The function is pure string work (no runtime imports), so it lives in the
 * shared i18n utilities beside interpolate and textToKey: it is part of the
 * author surface for form-message handling, and every consumer that needs it
 * (built-in stages, the journey store, custom components) imports it from the
 * shared module.
 */

describe('convertStringToKey', () => {
  it('strips non-alphanumeric characters from the string', () => {
    expect(convertStringToKey('Hello, World!')).toBe('helloWorld');
  });

  it('preserves numbers but strips other non-alphanumeric characters', () => {
    expect(convertStringToKey('Test String: 123')).toBe('testString123');
  });

  it('capitalizes lowercase characters for camelCase', () => {
    expect(convertStringToKey('Test string: 123')).toBe('testString123');
  });

  it('returns the constraint-violation key for password failures', () => {
    expect(convertStringToKey('Constraint Violation: password too short')).toBe(
      'constraintViolationForPassword',
    );
  });

  it('returns the constraint-violation key for other failures', () => {
    expect(convertStringToKey('Constraint Violation: bad value')).toBe(
      'constraintViolationForValue',
    );
  });

  it('does not crash on empty, null, or undefined input', () => {
    expect(convertStringToKey('')).toBe('');
    expect(convertStringToKey(null)).toBe('');
    expect(convertStringToKey()).toBe('');
  });
});
