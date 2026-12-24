/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 */

import { callbackType } from '@forgerock/journey-client';
import { describe, expect, it, vi } from 'vitest';

import { createJourneyStep } from '$public/journey/_utilities/step.mock';
import { pingOneRecognizeMock } from './ping-one-recognize.mock';
import { startRecognizeSession } from './recognize-session.effects';

import type { PingOneRecognizeCallback } from '@forgerock/journey-client/types';
import type {
  RecognizeError,
  RecognizeWebComponentClient,
  RecognizeWebComponentCompleteData,
  RecognizeWebComponentObserver,
} from '@forgerock/recognize/types';

const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJyZWNvZ25pemVkLXVzZXIifQ.signature';
const completion: RecognizeWebComponentCompleteData = { jwt, source: 'url' };

function setup(initialize: () => Promise<RecognizeError | void> = () => Promise.resolve()) {
  const observers: RecognizeWebComponentObserver[] = [];
  const unsubscribe = vi.fn();
  const client = {
    dispose: vi.fn(),
    init: vi.fn(),
    subscribe: vi.fn((nextObserver: RecognizeWebComponentObserver) => {
      observers.push(nextObserver);
      return unsubscribe;
    }),
  } satisfies RecognizeWebComponentClient;
  const callback = createJourneyStep(
    structuredClone(pingOneRecognizeMock),
  ).getCallbackOfType<PingOneRecognizeCallback>(callbackType.PingOneRecognizeCallback);
  const selfSubmitFunction = vi.fn();
  const sdkError = vi.fn(
    (): RecognizeError => ({
      error: { code: 1000, message: 'SDK_ERROR' },
    }),
  );

  const dispose = startRecognizeSession({
    callback,
    client,
    init: (_type, _username) => initialize(),
    onStatus: vi.fn(),
    sdkError,
    selfSubmitFunction,
  });

  const observer = observers[0];
  if (!observer) throw new Error('The SDK observer was not registered.');

  return { callback, client, dispose, observer, sdkError, selfSubmitFunction, unsubscribe };
}

describe('Recognize terminal callback contract', () => {
  it('submits the signed JWT and its subject exactly once when the SDK completes', () => {
    const { callback, selfSubmitFunction, observer } = setup();

    observer.complete?.(completion);
    observer.error?.({ error: { code: 5000, message: 'SERVER_ERROR' } });

    expect(callback.getInputValue('IDToken1signedJwt')).toBe(jwt);
    expect(callback.getInputValue('IDToken1recognizeId')).toBe('recognized-user');
    expect(callback.getInputValue('IDToken1clientError')).toBe('');
    expect(callback.getInputValue('IDToken1clientErrorCode')).toBe('');
    expect(selfSubmitFunction).toHaveBeenCalledTimes(1);
  });

  it('serializes initialization failures and self-submits exactly once', async () => {
    const { callback, observer, sdkError, selfSubmitFunction } = setup(() =>
      Promise.reject(new Error('Asset load failed')),
    );
    await vi.waitFor(() => expect(selfSubmitFunction).toHaveBeenCalledTimes(1));
    observer.complete?.(completion);

    expect(callback.getInputValue('IDToken1clientError')).toBe('SDK_ERROR');
    expect(callback.getInputValue('IDToken1clientErrorCode')).toBe('1000');
    expect(callback.getInputValue('IDToken1signedJwt')).toBe('');
    expect(callback.getInputValue('IDToken1recognizeId')).toBe('');
    expect(sdkError).toHaveBeenCalledWith(new Error('Asset load failed'));
  });

  it('serializes SDK errors and ignores later terminal events', () => {
    const { callback, observer, selfSubmitFunction } = setup();

    observer.error?.({ error: { code: 5000, message: 'SERVER_ERROR' } });
    observer.complete?.(completion);

    expect(callback.getInputValue('IDToken1clientError')).toBe('SERVER_ERROR');
    expect(callback.getInputValue('IDToken1clientErrorCode')).toBe('5000');
    expect(callback.getInputValue('IDToken1signedJwt')).toBe('');
    expect(callback.getInputValue('IDToken1recognizeId')).toBe('');
    expect(selfSubmitFunction).toHaveBeenCalledTimes(1);
  });

  it('turns a malformed completion token into a single SDK_ERROR submission', () => {
    const { callback, observer, sdkError, selfSubmitFunction } = setup();

    observer.complete?.({ ...completion, jwt: 'invalid' });
    observer.complete?.(completion);

    expect(sdkError).toHaveBeenCalledWith('Recognize did not return a valid completion token.');
    expect(callback.getInputValue('IDToken1clientError')).toBe('SDK_ERROR');
    expect(callback.getInputValue('IDToken1clientErrorCode')).toBe('1000');
    expect(callback.getInputValue('IDToken1signedJwt')).toBe('');
    expect(callback.getInputValue('IDToken1recognizeId')).toBe('');
    expect(selfSubmitFunction).toHaveBeenCalledTimes(1);
  });

  it('does not submit a rejection that settles after disposal', async () => {
    let rejectInitialization: (reason: Error) => void = () => {};
    const initialization = new Promise<never>((_resolve, reject) => {
      rejectInitialization = reject;
    });
    const { callback, dispose, sdkError, selfSubmitFunction } = setup(() => initialization);

    dispose();
    rejectInitialization(new Error('Late asset failure'));
    await initialization.catch(() => {});
    await Promise.resolve();

    expect(callback.getInputValue('IDToken1clientError')).toBe('');
    expect(sdkError).not.toHaveBeenCalled();
    expect(selfSubmitFunction).not.toHaveBeenCalled();
  });

  it('stops processing events after disposal and releases the SDK', () => {
    const { callback, client, dispose, observer, selfSubmitFunction, unsubscribe } = setup();

    dispose();
    observer.complete?.(completion);

    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(client.dispose).toHaveBeenCalledTimes(1);
    expect(callback.getInputValue('IDToken1signedJwt')).toBe('');
    expect(selfSubmitFunction).not.toHaveBeenCalled();
  });
});
