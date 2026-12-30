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
import { recognizeSession } from './recognize-session.effects';

import type { PingOneRecognizeCallback } from '@forgerock/journey-client/types';
import type {
  RecognizeError,
  RecognizeWebComponentClient,
  RecognizeWebComponentCompleteData,
  RecognizeWebComponentConfiguration,
  RecognizeWebComponentObserver,
} from '@forgerock/recognize/types';

const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJyZWNvZ25pemVkLXVzZXIifQ.signature';
const completion: RecognizeWebComponentCompleteData = { jwt, source: 'url' };

// The vitest environment has no DOM; the action only forwards the node to the SDK.
const node = {} as HTMLElement;

function setup(
  options: {
    init?: () => Promise<RecognizeError | void>;
    load?: () => Promise<{
      recognize: (config: RecognizeWebComponentConfiguration) => RecognizeWebComponentClient;
    }>;
  } = {},
) {
  const observers: RecognizeWebComponentObserver[] = [];
  const unsubscribe = vi.fn();
  const client = {
    dispose: vi.fn(),
    init: vi.fn(options.init ?? (() => Promise.resolve())),
    subscribe: vi.fn((nextObserver: RecognizeWebComponentObserver) => {
      observers.push(nextObserver);
      return unsubscribe;
    }),
  } satisfies RecognizeWebComponentClient;
  const recognize = vi.fn(() => client);
  const load = options.load ?? (() => Promise.resolve({ recognize }));
  const callback = createJourneyStep(
    structuredClone(pingOneRecognizeMock),
  ).getCallbackOfType<PingOneRecognizeCallback>(callbackType.PingOneRecognizeCallback);
  const selfSubmitFunction = vi.fn();
  const onStatus = vi.fn();

  const { destroy } = recognizeSession(node, { callback, load, onStatus, selfSubmitFunction });

  /** Resolves once the SDK observer is registered (after the async load). */
  const ready = async () => {
    await vi.waitFor(() => expect(observers).toHaveLength(1));
    const observer = observers[0];
    if (!observer) throw new Error('The SDK observer was not registered.');
    return observer;
  };

  return { callback, client, destroy, onStatus, ready, recognize, selfSubmitFunction, unsubscribe };
}

describe('recognizeSession action', () => {
  it('mounts the SDK component into the action node for the callback operation', async () => {
    const { client, ready } = setup();
    await ready();

    expect(client.init).toHaveBeenCalledTimes(1);
    expect(client.init).toHaveBeenCalledWith({
      container: node,
      mode: 'mount',
      type: 'auth',
      username: expect.any(String),
    });
  });

  it('submits the signed JWT and its subject exactly once when the SDK completes', async () => {
    const { callback, ready, selfSubmitFunction } = setup();
    const observer = await ready();

    observer.complete?.(completion);
    observer.error?.({ error: { code: 5000, message: 'SERVER_ERROR' } });

    expect(callback.getInputValue('IDToken1signedJwt')).toBe(jwt);
    expect(callback.getInputValue('IDToken1recognizeId')).toBe('recognized-user');
    expect(callback.getInputValue('IDToken1clientError')).toBe('');
    expect(callback.getInputValue('IDToken1clientErrorCode')).toBe('');
    expect(selfSubmitFunction).toHaveBeenCalledTimes(1);
  });

  it('serializes SDK errors and ignores later terminal events', async () => {
    const { callback, ready, selfSubmitFunction } = setup();
    const observer = await ready();

    observer.error?.({ error: { code: 5000, message: 'SERVER_ERROR' } });
    observer.complete?.(completion);

    expect(callback.getInputValue('IDToken1clientError')).toBe('SERVER_ERROR');
    expect(callback.getInputValue('IDToken1clientErrorCode')).toBe('5000');
    expect(callback.getInputValue('IDToken1signedJwt')).toBe('');
    expect(callback.getInputValue('IDToken1recognizeId')).toBe('');
    expect(selfSubmitFunction).toHaveBeenCalledTimes(1);
  });

  it('turns a malformed completion token into a single SDK_ERROR submission', async () => {
    const { callback, ready, selfSubmitFunction } = setup();
    const observer = await ready();

    observer.complete?.({ ...completion, jwt: 'invalid' });
    observer.complete?.(completion);

    expect(callback.getInputValue('IDToken1clientError')).toBe('SDK_ERROR');
    expect(callback.getInputValue('IDToken1clientErrorCode')).toBe('1000');
    expect(callback.getInputValue('IDToken1signedJwt')).toBe('');
    expect(callback.getInputValue('IDToken1recognizeId')).toBe('');
    expect(selfSubmitFunction).toHaveBeenCalledTimes(1);
  });

  it('serializes initialization rejections and self-submits exactly once', async () => {
    const { callback, ready, selfSubmitFunction } = setup({
      init: () => Promise.reject(new Error('Asset load failed')),
    });
    const observer = await ready();
    await vi.waitFor(() => expect(selfSubmitFunction).toHaveBeenCalledTimes(1));
    observer.complete?.(completion);

    expect(callback.getInputValue('IDToken1clientError')).toBe('SDK_ERROR');
    expect(callback.getInputValue('IDToken1clientErrorCode')).toBe('1000');
    expect(callback.getInputValue('IDToken1signedJwt')).toBe('');
    expect(selfSubmitFunction).toHaveBeenCalledTimes(1);
  });

  it('serializes an error returned from init and ignores a later completion', async () => {
    const { callback, ready, selfSubmitFunction } = setup({
      init: () => Promise.resolve({ error: { code: 1005, message: 'SDK_USER_CANCELLED' } }),
    });
    const observer = await ready();
    await vi.waitFor(() => expect(selfSubmitFunction).toHaveBeenCalledTimes(1));
    observer.complete?.(completion);

    expect(callback.getInputValue('IDToken1clientError')).toBe('SDK_USER_CANCELLED');
    expect(callback.getInputValue('IDToken1clientErrorCode')).toBe('1005');
    expect(callback.getInputValue('IDToken1signedJwt')).toBe('');
    expect(selfSubmitFunction).toHaveBeenCalledTimes(1);
  });

  it('serializes an SDK module load failure as SDK_ERROR exactly once', async () => {
    const { callback, selfSubmitFunction } = setup({
      load: () => Promise.reject(new Error('chunk failed')),
    });
    await vi.waitFor(() => expect(selfSubmitFunction).toHaveBeenCalledTimes(1));

    expect(callback.getInputValue('IDToken1clientError')).toBe('SDK_ERROR');
    expect(callback.getInputValue('IDToken1clientErrorCode')).toBe('1000');
  });

  it('forwards mapped progress statuses and ignores unmapped events', async () => {
    const { onStatus, ready } = setup();
    const observer = await ready();

    observer.next({ type: 'recognition-start' });
    observer.next({ type: 'non-cancelable' });

    expect(onStatus).toHaveBeenCalledTimes(1);
    expect(onStatus).toHaveBeenCalledWith('recognitionVerifying');
  });

  it('does not submit a rejection that settles after destroy', async () => {
    let rejectInitialization: (reason: Error) => void = () => {};
    const initialization = new Promise<never>((_resolve, reject) => {
      rejectInitialization = reject;
    });
    const { callback, destroy, ready, selfSubmitFunction } = setup({ init: () => initialization });
    await ready();

    destroy();
    rejectInitialization(new Error('Late asset failure'));
    await initialization.catch(() => {});
    await Promise.resolve();

    expect(callback.getInputValue('IDToken1clientError')).toBe('');
    expect(selfSubmitFunction).not.toHaveBeenCalled();
  });

  it('never creates a client when destroyed before the SDK module resolves', async () => {
    let resolveLoad: (module: { recognize: () => never }) => void = () => {};
    const load = () =>
      new Promise<{ recognize: () => never }>((resolve) => {
        resolveLoad = resolve;
      });
    const recognize = vi.fn<() => never>();
    const { destroy, selfSubmitFunction } = setup({ load });

    destroy();
    resolveLoad({ recognize });
    await Promise.resolve();
    await Promise.resolve();

    expect(recognize).not.toHaveBeenCalled();
    expect(selfSubmitFunction).not.toHaveBeenCalled();
  });

  it('stops processing events after destroy and releases the SDK', async () => {
    const { callback, client, destroy, onStatus, ready, selfSubmitFunction, unsubscribe } = setup();
    const observer = await ready();

    destroy();
    observer.next({ type: 'recognition-start' });
    observer.complete?.(completion);

    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(client.dispose).toHaveBeenCalledTimes(1);
    expect(onStatus).not.toHaveBeenCalled();
    expect(callback.getInputValue('IDToken1signedJwt')).toBe('');
    expect(selfSubmitFunction).not.toHaveBeenCalled();
  });
});
