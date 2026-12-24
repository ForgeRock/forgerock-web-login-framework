/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { callbackType } from '@forgerock/journey-client';

export const pingOneRecognizeMock = {
  callbacks: [
    {
      type: callbackType.PingOneRecognizeCallback,
      output: [
        {
          name: 'operationType',
          value: 'AUTHENTICATE',
        },
        {
          name: 'serviceURL',
          value: 'https://recognize.example.test',
        },
        {
          name: 'customerName',
          value: 'example-customer',
        },
        {
          name: 'username',
          value: 'example-user',
        },
        {
          name: 'transactionData',
          value: 'example-transaction-data',
        },
        {
          name: 'webSDKOptions',
          value: {
            wasmBinaryURL: 'https://cdn.example.test/wasm.wasm',
            wasmDataURL: 'https://cdn.example.test/wasm.data',
            wasmScriptURL: 'https://cdn.example.test/wasm.js',
          },
        },
      ],
      input: [
        {
          name: 'IDToken1signedJwt',
          value: '',
        },
        {
          name: 'IDToken1recognizeId',
          value: '',
        },
        {
          name: 'IDToken1clientError',
          value: '',
        },
        {
          name: 'IDToken1clientErrorCode',
          value: '',
        },
      ],
    },
  ],
};
