/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 */

import {
  recognizeConfigFromCallback,
  recognizeOutcomeForCompletion,
  recognizeOutcomeForError,
  recognizeStatusForEvent,
  recognizeTypeForOperation,
  sdkError,
} from '$public/recognize/recognize.utilities';

import type { PingOneRecognizeCallback } from '@forgerock/journey-client/types';
import type {
  RecognizeWebComponentClient,
  RecognizeWebComponentConfiguration,
} from '@forgerock/recognize/types';

import type { Maybe } from '$public/interfaces';
import type { SelfSubmitFunction } from '$public/journey/journey.interfaces';
import type { LocaleStringKey } from '$public/locale.store';
import type { RecognizeOutcome } from '$public/recognize/recognize.utilities';

interface RecognizeSdk {
  recognize: (configuration: RecognizeWebComponentConfiguration) => RecognizeWebComponentClient;
}

interface RecognizeSessionParams {
  callback: PingOneRecognizeCallback;
  /** Lazy SDK loader; injectable so the lifecycle is testable without the real bundle. */
  load?: () => Promise<RecognizeSdk>;
  onStatus: (key: LocaleStringKey) => void;
  selfSubmitFunction: Maybe<SelfSubmitFunction>;
}

const loadRecognizeSdk = (): Promise<RecognizeSdk> => import('@forgerock/recognize');

function writeOutcome(callback: PingOneRecognizeCallback, outcome: RecognizeOutcome): void {
  if (outcome._tag === 'verified') {
    callback.setSignedJwt(outcome.signedJwt);
    callback.setRecognizeId(outcome.recognizeId);
    return;
  }
  callback.setClientError(outcome.errorMessage);
  callback.setClientErrorCode(outcome.errorCode);
}

/**
 * Svelte action. Mounts the Recognize SDK into `node` and settles the AM callback
 * exactly once; `destroy` cancels any in-flight work and releases the SDK.
 */
export function recognizeSession(
  node: HTMLElement,
  { callback, load = loadRecognizeSdk, onStatus, selfSubmitFunction }: RecognizeSessionParams,
): { destroy: () => void } {
  const lifetime = new AbortController();
  let settled = false;

  const isLive = () => !lifetime.signal.aborted && !settled;

  const settle = (outcome: RecognizeOutcome) => {
    if (!isLive()) return;
    settled = true;
    writeOutcome(callback, outcome);
    selfSubmitFunction?.();
  };

  const run = async () => {
    const { recognize } = await load();
    if (lifetime.signal.aborted) return;

    const client = recognize(
      recognizeConfigFromCallback({
        customerName: callback.getCustomerName(),
        options: callback.getOptions(),
        serviceURL: callback.getServiceURL(),
        transactionData: callback.getTransactionData(),
      }),
    );
    const unsubscribe = client.subscribe({
      next: (event) => {
        const status = recognizeStatusForEvent(
          event.type === 'step-change'
            ? { type: event.type, step: event.detail.step }
            : { type: event.type },
        );
        if (status && isLive()) onStatus(status);
      },
      error: (error) => settle(recognizeOutcomeForError(error)),
      complete: ({ jwt }) => settle(recognizeOutcomeForCompletion(jwt)),
    });
    lifetime.signal.addEventListener(
      'abort',
      () => {
        unsubscribe();
        client.dispose();
      },
      { once: true },
    );

    const error = await client.init({
      container: node,
      mode: 'mount',
      type: recognizeTypeForOperation(callback.getOperationType()),
      username: callback.getUsername(),
    });
    if (error) settle(recognizeOutcomeForError(error));
  };

  run().catch((cause) => settle(recognizeOutcomeForError(sdkError(cause))));

  return { destroy: () => lifetime.abort() };
}
