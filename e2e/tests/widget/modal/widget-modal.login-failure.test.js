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

function createLoginStep(authId) {
  return {
    authId,
    stage: 'DefaultLogin',
    callbacks: [
      {
        type: 'NameCallback',
        output: [{ name: 'prompt', value: 'Username' }],
        input: [{ name: 'IDToken1', value: '' }],
        _id: 0,
      },
      {
        type: 'PasswordCallback',
        output: [{ name: 'prompt', value: 'Password' }],
        input: [{ name: 'IDToken2', value: '' }],
        _id: 1,
      },
    ],
  };
}

/**
 * Dedicated coverage for the login-failure path. journey-client 2.1 returns a
 * `LoginFailure` result (instead of a generic error) for AM authentication
 * failures, which the widget surfaces via the LoginFailure branch of
 * handleJourneyResult. This test isolates that flow: bad credentials must show
 * the failure message, fire the failure event, and leave the journey usable.
 */
test('Modal widget surfaces a login failure and keeps the journey usable', async ({ page }) => {
  const { clickButton, navigate } = asyncEvents(page);

  const messageArray = [];
  page.on('console', (msg) => messageArray.push(msg.text()));

  await navigate('widget/modal?journey=TEST_Login');

  await expect(page.getByRole('dialog')).toBeHidden();

  await clickButton('Open Login Modal', '/authenticate');

  await expect(page.getByRole('dialog')).toBeVisible();

  // Submit invalid credentials — AM responds 4xx and journey-client returns a LoginFailure.
  await page.getByLabel('Username').fill('notauser');
  await page.getByLabel('Password').fill('notapassword');

  await clickButton('Sign In', '/authenticate');

  // Failure message renders...
  await expect(page.getByText('Sign in failed')).toBeVisible();

  // ...the journey onFailure() event fires...
  expect(messageArray.includes('Login failure event fired')).toBe(true);

  // ...and the journey restarts with a fresh, usable form (not a dead end).
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByLabel('Username')).toBeEditable();
  await expect(page.getByLabel('Password')).toBeEditable();
});

test('Modal widget displays the AM JSON failure body after a one-shot 401', async ({ page }) => {
  const { navigate } = asyncEvents(page);
  let authenticateRequestCount = 0;
  let submissionRequest;

  await page.route('**/authenticate**', async (route) => {
    authenticateRequestCount += 1;

    if (authenticateRequestCount === 1) {
      await route.fulfill({ json: createLoginStep('mock-login-401-initial') });
      return;
    }

    if (authenticateRequestCount === 2) {
      await route.fulfill({
        status: 401,
        json: { code: 401, reason: 'Unauthorized', message: 'User Locked Out.' },
      });
      return;
    }

    await route.fulfill({ json: createLoginStep('mock-login-401-restarted') });
  });

  const initialRequestPromise = page.waitForRequest(
    (request) => request.method() === 'POST' && request.url().includes('/authenticate'),
  );

  await navigate('widget/modal?journey=TEST_Login');
  const initialResponsePromise = page.waitForResponse((response) =>
    response.url().includes('/authenticate'),
  );
  await page.getByRole('button', { name: 'Open Login Modal' }).click();
  await initialResponsePromise;
  await initialRequestPromise;

  const submissionRequestPromise = page.waitForRequest((request) => {
    if (request.method() !== 'POST' || !request.url().includes('/authenticate')) {
      return false;
    }
    if (submissionRequest) {
      return false;
    }
    submissionRequest = request;
    return true;
  });
  const restartRequestPromise = page.waitForRequest(
    (request) =>
      request.method() === 'POST' &&
      request.url().includes('/authenticate') &&
      submissionRequest &&
      request !== submissionRequest,
  );

  await page.getByLabel('Username').fill('locked-user');
  await page.getByLabel('Password').fill('locked-password');

  const failureResponsePromise = page.waitForResponse(
    (response) => response.url().includes('/authenticate') && response.status() === 401,
  );
  const restartedResponsePromise = page.waitForResponse(
    (response) => response.url().includes('/authenticate') && response.status() === 200,
  );
  await page.getByRole('button', { name: 'Sign In' }).click();
  await Promise.all([failureResponsePromise, restartedResponsePromise]);

  const [originalSubmission, automaticRestart] = await Promise.all([
    submissionRequestPromise,
    restartRequestPromise,
  ]);
  expect(originalSubmission).not.toBe(automaticRestart);
  expect(automaticRestart).not.toBe(await initialRequestPromise);
  expect(authenticateRequestCount).toBe(3);

  await expect(page.getByText('User Locked Out.', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Username')).toBeEditable();
  await expect(page.getByLabel('Password')).toBeEditable();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('Modal widget renders the terminal fallback after persistent non-JSON 500 responses', async ({
  page,
}) => {
  const { navigate } = asyncEvents(page);
  let authenticateRequestCount = 0;
  let submissionRequest;

  await page.route('**/authenticate**', async (route) => {
    authenticateRequestCount += 1;

    if (authenticateRequestCount === 1) {
      await route.fulfill({ json: createLoginStep('mock-login-500-initial') });
      return;
    }

    await route.fulfill({
      status: 500,
      contentType: 'text/html',
      body: 'upstream unavailable',
    });
  });

  const initialRequestPromise = page.waitForRequest(
    (request) => request.method() === 'POST' && request.url().includes('/authenticate'),
  );

  await navigate('widget/modal?journey=TEST_Login');
  const initialResponsePromise = page.waitForResponse((response) =>
    response.url().includes('/authenticate'),
  );
  await page.getByRole('button', { name: 'Open Login Modal' }).click();
  await initialResponsePromise;
  await initialRequestPromise;

  const submissionRequestPromise = page.waitForRequest((request) => {
    if (request.method() !== 'POST' || !request.url().includes('/authenticate')) {
      return false;
    }
    if (submissionRequest) {
      return false;
    }
    submissionRequest = request;
    return true;
  });
  const restartRequestPromise = page.waitForRequest(
    (request) =>
      request.method() === 'POST' &&
      request.url().includes('/authenticate') &&
      submissionRequest &&
      request !== submissionRequest,
  );

  await page.getByLabel('Username').fill('unavailable-user');
  await page.getByLabel('Password').fill('unavailable-password');

  const failedSubmissionResponsePromise = page.waitForResponse(
    (response) => response.url().includes('/authenticate') && response.status() === 500,
  );
  const failedRestartResponsePromise = page.waitForResponse((response) => {
    if (!response.url().includes('/authenticate') || response.status() !== 500) {
      return false;
    }
    return response.request() !== submissionRequest;
  });
  await page.getByRole('button', { name: 'Sign In' }).click();
  await Promise.all([failedSubmissionResponsePromise, failedRestartResponsePromise]);

  const [originalSubmission, automaticRestart] = await Promise.all([
    submissionRequestPromise,
    restartRequestPromise,
  ]);
  expect(originalSubmission).not.toBe(automaticRestart);
  expect(automaticRestart).not.toBe(await initialRequestPromise);
  expect(authenticateRequestCount).toBe(3);

  await expect(page.locator('#unrecoverableStepError')).toHaveText(
    'There was an error in the form submission.',
  );
  await expect(page.getByRole('button', { name: 'Please try again', exact: true })).toBeVisible();
  await expect(page.getByText('upstream unavailable', { exact: true })).toHaveCount(0);
});
