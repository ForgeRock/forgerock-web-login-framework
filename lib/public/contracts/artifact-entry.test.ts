/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { describe, expect, it } from 'vitest';

import * as entry from './index';

/**
 * Required exports from the curated artifact entry.
 *
 * These checks detect removal of selected public exports. They do not reject
 * additional exports or provide import-boundary enforcement; the closure test
 * covers the public-to-internal dependency direction.
 */

const COMPOSITION_EXPORTS = [
  'Stacked',
  'Floating',
  'CheckboxAnimated',
  'CheckboxStandard',
  'RadioAnimated',
  'RadioStandard',
  'SelectFloating',
  'SelectStacked',
];

const SURFACE_PRIMITIVE_EXPORTS = ['Spinner', 'T'];

const I18N_EXPORTS = ['interpolate', 'textToKey', 'convertStringToKey'];

const AUTHORED_STAGE_EXPORTS = [
  'EmailSuspendStage',
  'GenericStage',
  'LoginStage',
  'OneTimePasswordStage',
  'QrCodeStage',
  'RecoveryCodesStage',
  'RegistrationStage',
  'WebAuthnStage',
];

const ICON_EXPORTS = [
  'AccountIcon',
  'ActionIcon',
  'AlertIcon',
  'ClipboardIcon',
  'EmailIcon',
  'EyeIcon',
  'FingerprintIcon',
  'HomeIcon',
  'InfoIcon',
  'KeyIcon',
  'LeftArrowIcon',
  'LockIcon',
  'MobileIcon',
  'NewUserIcon',
  'ShieldCheckIcon',
  'ShieldIcon',
  'VerifiedIcon',
  'WarningIcon',
  'XIcon',
];

describe('artifact entry surface', () => {
  it('re-exports the direction-clean composition families', () => {
    for (const name of COMPOSITION_EXPORTS) {
      expect(entry[name as keyof typeof entry], `entry export '${name}'`).toBeDefined();
    }
  });

  it('re-exports the remaining surface primitives (Spinner, T)', () => {
    for (const name of SURFACE_PRIMITIVE_EXPORTS) {
      expect(entry[name as keyof typeof entry], `entry export '${name}'`).toBeDefined();
    }
  });

  it('re-exports the i18n helpers', () => {
    for (const name of I18N_EXPORTS) {
      expect(entry[name as keyof typeof entry], `entry export '${name}'`).toBeDefined();
    }
  });

  it('re-exports the 19 curated surface icons', () => {
    for (const name of ICON_EXPORTS) {
      expect(entry[name as keyof typeof entry], `entry export '${name}'`).toBeDefined();
    }
  });

  it('re-exports the real CallbackMapper from the bare entry', () => {
    expect(entry.CallbackMapper).toBeDefined();
  });

  it('re-exports every authored stage from the bare entry', () => {
    for (const name of AUTHORED_STAGE_EXPORTS) {
      expect(Object.keys(entry), `entry export '${name}'`).toContain(name);
    }
  });
});
