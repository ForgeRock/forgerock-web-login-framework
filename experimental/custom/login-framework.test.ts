/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { describe, expect, it } from 'vitest';

import * as barrel from './login-framework';

/**
 * The curated surface's preview-boot contract.
 *
 * The editor sandbox runs `initializeLocale`, `initializeLinks`, and
 * `initializeStyles` before every render. The locale store is physically in
 * the shared artifact, so `initializeLocale` resolves direction-clean through
 * `$shared/locale.store`; the links and style stores stay in core
 * (transitional until the projections for style and links replace them).
 */

describe('curated surface boot initializers', () => {
  it('exports initializeLocale from the shared locale store', () => {
    expect(typeof (barrel as Record<string, unknown>).initializeLocale).toBe('function');
  });

  it('exports initializeLinks and initializeStyles for the boot trio', () => {
    expect(typeof (barrel as Record<string, unknown>).initializeLinks).toBe('function');
    expect(typeof (barrel as Record<string, unknown>).initializeStyles).toBe('function');
  });
});

describe('curated surface i18n helpers', () => {
  it('re-exports convertStringToKey from the shared i18n utilities', () => {
    const convert = (barrel as Record<string, unknown>).convertStringToKey;
    expect(typeof convert).toBe('function');
    expect((convert as (input?: string | null) => string)('Hello, World!')).toBe('helloWorld');
  });
});
