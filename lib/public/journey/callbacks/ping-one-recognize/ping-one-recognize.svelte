<!--

 Copyright © 2026 Ping Identity Corporation. All right reserved.

 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.

 -->

<script lang="ts">
  import { onMount } from 'svelte';

  import {
    recognizeConfigFromCallback,
    recognizeFailureValues,
    recognizeStatusForEvent,
    recognizeSuccessValues,
    recognizeTypeForOperation,
  } from '$public/recognize/recognize.utilities';

  import type { PingOneRecognizeCallback } from '@forgerock/journey-client/types';
  import type { RecognizeError, RecognizeWebComponentEvent } from '@forgerock/recognize/types';

  import type { Maybe } from '$public/interfaces';
  import type { SelfSubmitFunction } from '$public/journey/journey.interfaces';

  export let callback: PingOneRecognizeCallback;
  export let selfSubmitFunction: Maybe<SelfSubmitFunction> = null;

  let container: HTMLDivElement;
  let status = 'Preparing identity verification…';

  onMount(() => {
    let disposed = false;
    let unsubscribe: (() => void) | undefined;
    let dispose: (() => void) | undefined;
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

    void (async () => {
      try {
        const { recognize } = await import('@forgerock/recognize');
        if (disposed) return;

        const client = recognize({
          ...recognizeConfigFromCallback({
            customerName: callback.getCustomerName(),
            options: callback.getOptions(),
            serviceURL: callback.getServiceURL(),
            transactionData: callback.getTransactionData(),
          }),
        });
        dispose = client.dispose;

        unsubscribe = client.subscribe({
          next: (event: RecognizeWebComponentEvent) => {
            const nextStatus = recognizeStatusForEvent(
              event.type === 'step-change'
                ? { type: event.type, step: event.detail.step }
                : { type: event.type },
            );
            if (nextStatus) status = nextStatus;
          },
          error: fail,
          complete: ({ jwt }) => {
            if (disposed || submitted) return;
            const values = recognizeSuccessValues(jwt);
            if (!('signedJwt' in values)) {
              fail({ error: { code: 1000, message: values.errorMessage } });
              return;
            }
            callback.setSignedJwt(values.signedJwt);
            callback.setRecognizeId(values.recognizeId);
            submit();
          },
        });

        void client
          .init({
            container,
            mode: 'mount',
            type: recognizeTypeForOperation(callback.getOperationType()),
            username: callback.getUsername(),
          })
          .then((error) => {
            if (error) fail(error);
          })
          .catch((cause: unknown) => {
            // Initialization can reject (asset load failure, unsupported
            // browser, teardown race) — serialize it through the one-shot
            // terminal error contract so the journey always advances.
            fail({
              error: {
                code: 1000,
                message:
                  cause instanceof Error ? cause.message : 'Recognize initialization failed.',
              },
            });
          });
      } catch (cause) {
        // A rejected dynamic import must not leave the self-submitting step
        // stuck without a terminal callback.
        if (disposed) return;
        fail({
          error: {
            code: 1000,
            message: cause instanceof Error ? cause.message : 'Failed to load the Recognize SDK.',
          },
        });
      }
    })();

    return () => {
      disposed = true;
      unsubscribe?.();
      dispose?.();
    };
  });
</script>

<div class="tw_w-full">
  <p role="status" aria-live="polite" class="tw_sr-only">{status}</p>
  <div bind:this={container}></div>
</div>
