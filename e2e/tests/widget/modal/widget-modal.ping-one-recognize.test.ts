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

// Configure an explicitly opted-in, test-only tenant and account through the
// environment. Never run these tests with production credentials.
test.skip(
  process.env.RECOGNIZE_E2E !== 'true',
  'Set RECOGNIZE_E2E=true with an allowed local preview origin to run Recognize tenant tests.',
);

const recognizeWellknown = process.env.RECOGNIZE_WELLKNOWN;
const recognizeUsername = process.env.RECOGNIZE_USERNAME;
const recognizePassword = process.env.RECOGNIZE_PASSWORD;

type RecognizeCallback = {
  input: Array<{ name: string; value: string }>;
  type: string;
};

const isRecognizeCallbackResponse = (body: unknown): body is { callbacks: RecognizeCallback[] } => {
  if (!body || typeof body !== 'object' || !('callbacks' in body)) return false;
  const [callback] = Array.isArray(body.callbacks) ? body.callbacks : [];
  return (
    callback !== undefined &&
    typeof callback === 'object' &&
    'type' in callback &&
    callback.type === 'PingOneRecognizeCallback' &&
    'input' in callback &&
    Array.isArray(callback.input) &&
    callback.input.every(
      (input: unknown) =>
        input !== null &&
        typeof input === 'object' &&
        'name' in input &&
        typeof input.name === 'string' &&
        'value' in input &&
        typeof input.value === 'string',
    )
  );
};

for (const journey of ['RecognizeAuthentication', 'RecognizeEnrollment'] as const) {
  test(`Widget receives the PingOne Recognize node for ${journey}`, async ({ page }) => {
    // This pre-release tenant skips Recognize when X-Requested-With is absent.
    // Remove the generic journey-client header only on tenant authentication
    // requests so the live tests reach the Recognize path they are meant to test.
    await page.route('**/am/json/*/authenticate**', async (route) => {
      const headers = { ...route.request().headers() };
      delete headers['x-requested-with'];
      await route.continue({ headers });
    });

    // Capture AM's response before authentication starts. Stop at the Recognize
    // node: the shipped SDK's anti-injection checks cannot use a fake camera.
    const recognizeResponsePromise = page.waitForResponse(async (response) => {
      if (
        !response.ok() ||
        response.request().method() !== 'POST' ||
        !response.url().includes('/authenticate')
      ) {
        return false;
      }
      return isRecognizeCallbackResponse(await response.json());
    });

    const { navigate } = asyncEvents(page);
    const query = new URLSearchParams({
      journey,
      wellknown: recognizeWellknown!,
    });

    await navigate(`widget/modal?${query}`);
    await page.getByRole('button', { name: 'Open Login Modal' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    const username = page.getByLabel('User Name').or(page.getByLabel('Username'));
    const password = page.getByLabel('Password');
    const next = page.getByRole('button', { name: 'Next' });

    // Authentication shows one field per step; enrollment shows both at once.
    // The pre-release journey's reCAPTCHA rejects immediate form submissions.
    await page.waitForTimeout(2_000);
    await username.fill(recognizeUsername!);
    await expect(next).toBeEnabled();
    if (journey === 'RecognizeEnrollment') {
      await password.fill(recognizePassword!);
      await next.click();
    } else {
      await next.click();
      await expect(password).toBeVisible();
      await page.waitForTimeout(2_000);
      await password.fill(recognizePassword!);
      await expect(next).toBeEnabled();
      await next.click();
    }

    const response = await recognizeResponsePromise;
    const body: unknown = await response.json();
    if (!isRecognizeCallbackResponse(body)) {
      throw new Error('Expected AM to provide a PingOneRecognizeCallback.');
    }
    expect(body.callbacks).toHaveLength(1);

    const inputs = Object.fromEntries(
      body.callbacks[0].input.map((input) => [input.name, input.value]),
    );
    expect(inputs).toMatchObject({
      IDToken1signedJwt: '',
      IDToken1recognizeId: '',
      IDToken1clientError: '',
      IDToken1clientErrorCode: '',
    });
  });
}
