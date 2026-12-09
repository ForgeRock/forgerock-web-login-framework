/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { describe, expect, it } from 'vitest';

import RealCallbackMapper from '$public/journey/callback-mapper.svelte';
import { PLACEHOLDER_NAMES } from './placeholders';
import { previewStubFor } from './preview-stubs';

describe('previewStubFor', () => {
  it('resolves a real component for every declared placeholder', () => {
    const unresolved = PLACEHOLDER_NAMES.filter((name) => previewStubFor(name) === undefined);
    expect(
      unresolved,
      `placeholder(s) without a real preview component: ${unresolved.join(', ')}`,
    ).toEqual([]);
  });

  it('resolves the real CallbackMapper component', () => {
    expect(previewStubFor('CallbackMapper')?.component).toBe(RealCallbackMapper);
  });

  it('returns undefined for a name outside the closed set', () => {
    expect(previewStubFor('JourneyStore')).toBeUndefined();
  });
});
