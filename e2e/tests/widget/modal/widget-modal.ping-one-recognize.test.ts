/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { expect, test } from '@playwright/test';

import { asyncEvents } from '../../utilities/async-events.js';

const recognizeTenantWellknown =
  'https://openam-recognize-wip2.forgeblocks.com/am/oauth2/alpha/.well-known/openid-configuration';
const recognizeUsername = 'sdkuser';
const recognizePassword = 'Password1!';

type RecognizeCallback = {
  input: Array<{ name: string; value: string }>;
  type: string;
};

const isRecognizeCallbackSubmission = (request: {
  method: () => string;
  postDataJSON: () => { callbacks?: RecognizeCallback[] } | null;
  url: () => string;
}) =>
  request.method() === 'POST' &&
  request.url().includes('/authenticate') &&
  request.postDataJSON()?.callbacks?.[0]?.type === 'PingOneRecognizeCallback';

test.use({
  // The Recognize SDK runs in camera-only mode (its own UI steps are disabled).
  // It gates its camera flow on `navigator.permissions.query({ name: 'camera' })`,
  // which reports "prompt" under fake-UI headless Chromium even when getUserMedia
  // succeeds — so the context permission must be granted explicitly (see below).
  launchOptions: {
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  },
});

for (const journey of ['RecognizeAuthentication', 'RecognizeEnrollment'] as const) {
  test(`Widget mounts PingOne Recognize for ${journey}`, async ({ page }) => {
    test.setTimeout(180_000);

    // Register the terminal-callback listener before the component can mount so
    // a fast SDK failure is never missed.
    const recognizeRequestPromise = page.waitForRequest(isRecognizeCallbackSubmission);

    const { navigate } = asyncEvents(page);
    const query = new URLSearchParams({
      journey,
      wellknown: recognizeTenantWellknown,
    });

    await navigate(`widget/modal?${query}`);
    // The SDK polls navigator.permissions before starting its camera flow, so
    // grant camera access only after navigation, before the modal mounts it.
    await page.context().grantPermissions(['camera']);
    await page.getByRole('button', { name: 'Open Login Modal' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    // Authentication shows one field per step; enrollment shows both at once.
    // The short settles mirror a human submission pace — the journey's reCAPTCHA
    // evaluation rejects instantly-submitted credentials.
    const username = page.getByLabel('User Name').or(page.getByLabel('Username'));
    const password = page.getByLabel('Password');
    const next = page.getByRole('button', { name: 'Next' });

    await page.waitForTimeout(2_000);
    await username.fill(recognizeUsername);
    if (await password.isVisible().catch(() => false)) {
      await password.fill(recognizePassword);
    }
    await next.click();
    await page.waitForTimeout(2_000);

    if (await password.isVisible().catch(() => false)) {
      await password.fill(recognizePassword);
      await next.click();
    }

    // Both the journey spinner and this component's a11y shell use role="status",
    // so filter to the shell by its exact text and allow for journey load time.
    // NOTE: do not waitForRequest(/\/recognize\/wasm/) here — the SDK starts
    // fetching its WASM assets as soon as it mounts, so a late-registered waiter
    // races the request and can miss it entirely.
    // The terminal failure submission happens as soon as the SDK mounts and
    // fails recognition, which unmounts the shell within the same second — so
    // assert on the submitted callback first (listener registered pre-mount),
    // then confirm the shell was removed and the journey advanced.
    const recognizeRequest = await recognizeRequestPromise;
    const callback = recognizeRequest.postDataJSON()?.callbacks?.[0];
    expect(callback).toBeDefined();

    const inputs = Object.fromEntries(callback?.input.map((input) => [input.name, input.value]));
    expect(inputs.IDToken1signedJwt).toBeFalsy();
    expect(inputs.IDToken1recognizeId).toBeFalsy();
    expect(inputs.IDToken1clientError).toBeTruthy();
    expect(inputs.IDToken1clientErrorCode).toBeTruthy();

    // The one-shot failure submission advances past the Recognize component.
    const recognizeStatus = page
      .getByRole('status')
      .filter({ hasText: 'Preparing identity verification' });
    await expect(recognizeStatus).not.toBeAttached({ timeout: 30_000 });
  });
}
