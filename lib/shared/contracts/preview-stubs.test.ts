/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { describe, expect, it } from 'vitest';

import { PLACEHOLDER_NAMES } from './placeholders';
import { previewStubFor } from './preview-stubs';

describe('previewStubFor', () => {
  it('resolves a stub for every name in the closed placeholder set', () => {
    const unresolved = PLACEHOLDER_NAMES.filter((name) => previewStubFor(name) === undefined);
    expect(unresolved, `placeholder(s) without a preview stub: ${unresolved.join(', ')}`).toEqual(
      [],
    );
  });

  it('resolves the CallbackMapper stub component', () => {
    expect(previewStubFor('CallbackMapper')).toBeDefined();
  });

  it('returns undefined for a name outside the closed set', () => {
    expect(previewStubFor('JourneyStore')).toBeUndefined();
  });
});
