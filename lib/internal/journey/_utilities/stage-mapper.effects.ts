/**
 *
 * Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { callbackType } from '@forgerock/journey-client';
import { QRCode } from '@forgerock/journey-client/qr-code';
import { RecoveryCodes } from '@forgerock/journey-client/recovery-codes';
import { WebAuthn } from '@forgerock/journey-client/webauthn';
import { get } from 'svelte/store';

import { customBundleUrlStore } from '$public/custom-bundle-url.store';
import { loadCustomBundle } from '$public/journey/_utilities/registry/load-custom-bundle.effects';
import { loadCustomRegistry } from '$public/journey/_utilities/registry/load-custom-registry.effects';
import { isMixedLoginWebAuthnStep } from '$public/journey/stages/_utilities/webauthn.utilities';
import EmailSuspend from '$public/journey/stages/email-suspend.svelte';
import Generic from '$public/journey/stages/generic.svelte';
import Login from '$public/journey/stages/login.svelte';
import OneTimePassword from '$public/journey/stages/one-time-password.svelte';
import QrCode from '$public/journey/stages/qr-code.svelte';
import RecoveryCodesStage from '$public/journey/stages/recovery-codes.svelte';
import Registration from '$public/journey/stages/registration.svelte';
import WebAuthnStage from '$public/journey/stages/webauthn.svelte';

import type { SuspendedTextOutputCallback } from '@forgerock/journey-client/types';

import type {
  StageComponent,
  StageRegistryEntry,
  StepTypes,
} from '$public/journey/journey.interfaces';

/**
 * @function mapStepToStage - Maps the current step to the proper stage component.
 * @param {object} currentStep - The current step to check
 * @param {object} externalStages - Optional map of externally-provided stage names to registry entries with detect functions
 * @returns {Promise<StageComponent>} - The resolved Svelte stage component
 */
export async function mapStepToStage(
  currentStep: StepTypes,
  externalStages: Record<string, StageRegistryEntry> = {},
): Promise<StageComponent> {
  // Handle unlikely error state
  if (!currentStep || currentStep.type !== 'Step') {
    return Generic;
  }

  const runtimeStages = (await loadCustomBundle(get(customBundleUrlStore)))?.stages ?? {};
  const { stages: customStageRegistry } = await loadCustomRegistry();
  const stageName = currentStep?.getStage?.()?.trim();

  if (stageName && runtimeStages[stageName]) {
    return runtimeStages[stageName].component as unknown as StageComponent;
  }

  // Check custom registry next — handles both overrides of known stages
  // (e.g. DefaultLogin) and brand-new stage names for custom AM nodes.
  if (stageName && customStageRegistry[stageName]) {
    // custom-registry.ts is auto-generated and types component as Svelte 5 Component;
    // cast through unknown to match StageComponent (Svelte 4 constructor signature).
    return customStageRegistry[stageName].component as unknown as StageComponent;
  }

  // Prioritize stage value if present for known defaults
  switch (currentStep?.getStage && currentStep.getStage()) {
    case 'OneTimePassword':
      return OneTimePassword;
    case 'DefaultRegistration':
      return Registration;
    case 'DefaultLogin':
      return Login;
    default:
      // Don't return function but continue on
      break;
  }

  // Mixed login + WebAuthn steps should render the login form so the username
  // and password fields remain available. Passkey autofill (when enabled) is
  // layered on top of this form. This avoids mapping these steps to the pure
  // WebAuthn stage when the AM `stage` value is missing.
  if (isMixedLoginWebAuthnStep(currentStep)) {
    return Login;
  }

  // getWebAuthnStepType will return 0 if not a WebAuthn step
  if (WebAuthn.getWebAuthnStepType(currentStep)) {
    return WebAuthnStage;
  }

  if (RecoveryCodes.isDisplayStep(currentStep)) {
    return RecoveryCodesStage;
  }

  if (QRCode.isQRCodeStep(currentStep)) {
    return QrCode;
  }

  const suspendedTextOutput: Array<SuspendedTextOutputCallback> = currentStep.getCallbacksOfType(
    callbackType.SuspendedTextOutputCallback,
  );
  if (suspendedTextOutput.length > 0) {
    return EmailSuspend;
  }

  for (const stage of Object.values(externalStages)) {
    if (stage.detect(currentStep)) {
      return stage.component;
    }
  }

  return Generic;
}
