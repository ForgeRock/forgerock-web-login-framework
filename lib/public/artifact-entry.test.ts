/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { describe, expect, it } from 'vitest';

import * as entry from './index';

/** Every runtime export exposed by the curated artifact entry, in sort order. */
const EXPECTED_RUNTIME_EXPORTS = [
  'AccountIcon',
  'ActionIcon',
  'Alert',
  'AlertIcon',
  'Button',
  'CallbackMapper',
  'Centered',
  'Checkbox',
  'CheckboxAnimated',
  'CheckboxStandard',
  'ClipboardIcon',
  'EmailIcon',
  'EmailSuspendStage',
  'EyeIcon',
  'FingerprintIcon',
  'Floating',
  'Form',
  'GenericStage',
  'Grid',
  'HomeIcon',
  'InfoIcon',
  'Input',
  'InputMessage',
  'KeyIcon',
  'Label',
  'LeftArrowIcon',
  'Link',
  'LockIcon',
  'LoginStage',
  'MobileIcon',
  'NewUserIcon',
  'OneTimePasswordStage',
  'QrCodeStage',
  'Radio',
  'RadioAnimated',
  'RadioStandard',
  'RecoveryCodesStage',
  'RegistrationStage',
  'Select',
  'SelectFloating',
  'SelectStacked',
  'ShieldCheckIcon',
  'ShieldIcon',
  'Spinner',
  'Stacked',
  'T',
  'Text',
  'VerifiedIcon',
  'WarningIcon',
  'WebAuthnStage',
  'XIcon',
  'captureLinks',
  'convertStringToKey',
  'interpolate',
  'textToKey',
] satisfies readonly string[];

describe('artifact entry surface', () => {
  it('matches the complete curated runtime export set', () => {
    expect(Object.keys(entry).sort()).toEqual(EXPECTED_RUNTIME_EXPORTS);
  });
});
