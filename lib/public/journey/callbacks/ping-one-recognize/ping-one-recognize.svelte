<!--

 Copyright © 2026 Ping Identity Corporation. All right reserved.

 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.

 -->

<script lang="ts">
  import { onMount } from 'svelte';

  import T from '$public/components/_utilities/locale-strings.svelte';
  import {
    recognizeConfigFromCallback,
    recognizeFailureValues,
  } from '$public/recognize/recognize.utilities';
  import { startRecognizeSession } from './recognize-session.effects';

  import type { PingOneRecognizeCallback } from '@forgerock/journey-client/types';
  import type { RecognizeError } from '@forgerock/recognize/types';

  import type { Maybe } from '$public/interfaces';
  import type { SelfSubmitFunction } from '$public/journey/journey.interfaces';
  import type { LocaleStringKey } from '$public/locale.store';

  export let callback: PingOneRecognizeCallback;
  export let selfSubmitFunction: Maybe<SelfSubmitFunction> = null;

  let container: HTMLDivElement;
  let status: LocaleStringKey = 'recognitionPreparing';

  onMount(() => {
    let disposed = false;
    let dispose: (() => void) | undefined;

    const fail = (error: RecognizeError) => {
      if (disposed) return;
      disposed = true;
      const values = recognizeFailureValues(error);
      callback.setClientError(values.errorMessage);
      callback.setClientErrorCode(values.errorCode);
      selfSubmitFunction?.();
    };

    const sdkError = (cause?: unknown): RecognizeError => ({
      error: { code: 1000, message: 'SDK_ERROR', cause: String(cause ?? '') },
    });

    const initialize = async () => {
      const { recognize } = await import('@forgerock/recognize');
      if (disposed) return;

      const client = recognize(
        recognizeConfigFromCallback({
          customerName: callback.getCustomerName(),
          options: callback.getOptions(),
          serviceURL: callback.getServiceURL(),
          transactionData: callback.getTransactionData(),
        }),
      );
      const session = startRecognizeSession({
        callback,
        client,
        init: (type, username) =>
          client.init({
            container,
            mode: 'mount',
            type,
            username,
          }),
        onStatus: (nextStatus) => (status = nextStatus),
        sdkError,
        selfSubmitFunction,
      });
      if (disposed) session();
      else dispose = session;
    };
    void initialize().catch((cause) => fail(sdkError(cause)));

    return () => {
      disposed = true;
      dispose?.();
    };
  });
</script>

<div class="tw_w-full">
  <p role="status" aria-live="polite" class="tw_sr-only"><T key={status} /></p>
  <div bind:this={container}></div>
</div>
