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

// Opt in only when the tenant allows this preview origin. These tests use a
// pre-release tenant and verify SDK failure serialization, not real biometrics.
test.skip(
  process.env.RECOGNIZE_E2E !== 'true',
  'Set RECOGNIZE_E2E=true with an allowed local preview origin to run Recognize tenant tests.',
);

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
  test(`Widget submits a PingOne Recognize SDK failure for ${journey}`, async ({ page }) => {
    // This pre-release tenant branches around Recognize for the new SDK's
    // X-Requested-With header. Keep this override test-local; replaying the same
    // requests without that header exercises the intended Recognize SDK path.
    await page.route('**/am/json/alpha/authenticate**', async (route) => {
      const headers = { ...route.request().headers() };
      delete headers['x-requested-with'];
      await route.continue({ headers });
    });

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

    // The terminal listener registered before mounting remains reliable even
    // when SDK failure unmounts the transient status shell immediately.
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
