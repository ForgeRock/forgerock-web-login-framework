/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 */

import {
  recognizeFailureValues,
  recognizeStatusForEvent,
  recognizeSuccessValues,
  recognizeTypeForOperation,
} from '$public/recognize/recognize.utilities';

import type { PingOneRecognizeCallback } from '@forgerock/journey-client/types';
import type {
  RecognizeError,
  RecognizeSessionType,
  RecognizeWebComponentClient,
} from '@forgerock/recognize/types';

import type { Maybe } from '$public/interfaces';
import type { SelfSubmitFunction } from '$public/journey/journey.interfaces';
import type { LocaleStringKey } from '$public/locale.store';

interface RecognizeSessionOptions {
  callback: PingOneRecognizeCallback;
  client: RecognizeWebComponentClient;
  init: (type: RecognizeSessionType, username: string) => Promise<RecognizeError | void>;
  onStatus: (key: LocaleStringKey) => void;
  sdkError: (cause: unknown) => RecognizeError;
  selfSubmitFunction: Maybe<SelfSubmitFunction>;
}

/** Connects SDK terminal events to AM callback values without depending on a DOM. */
export function startRecognizeSession({
  callback,
  client,
  init,
  onStatus,
  sdkError,
  selfSubmitFunction,
}: RecognizeSessionOptions): () => void {
  let disposed = false;
  let submitted = false;

  const submit = () => {
    if (submitted) return;
    submitted = true;
    selfSubmitFunction?.();
  };

  const fail = (error: RecognizeError) => {
    if (disposed || submitted) return;
    const values = recognizeFailureValues(error);
    callback.setClientError(values.errorMessage);
    callback.setClientErrorCode(values.errorCode);
    submit();
  };

  const unsubscribe = client.subscribe({
    next: (event) => {
      if (disposed || submitted) return;
      const nextStatus = recognizeStatusForEvent(
        event.type === 'step-change'
          ? { type: event.type, step: event.detail.step }
          : { type: event.type },
      );
      if (nextStatus) onStatus(nextStatus);
    },
    error: fail,
    complete: ({ jwt }) => {
      if (disposed || submitted) return;
      const values = recognizeSuccessValues(jwt);
      if (!('signedJwt' in values)) {
        fail(sdkError(values.errorMessage));
        return;
      }
      callback.setSignedJwt(values.signedJwt);
      callback.setRecognizeId(values.recognizeId);
      submit();
    },
  });

  const initialize = async () => {
    try {
      const error = await init(
        recognizeTypeForOperation(callback.getOperationType()),
        callback.getUsername(),
      );
      if (error) fail(error);
    } catch (cause) {
      if (disposed || submitted) return;
      fail(sdkError(cause));
    }
  };
  void initialize();

  return () => {
    disposed = true;
    unsubscribe();
    client.dispose();
  };
}
