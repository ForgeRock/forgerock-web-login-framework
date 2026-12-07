import { describe, expect, it } from 'vitest';

import {
  decodeRecognizeId,
  recognizeConfigFromCallback,
  recognizeFailureValues,
  recognizeStatusForEvent,
  recognizeSuccessValues,
  recognizeTypeForOperation,
} from './recognize.utilities';

describe('recognizeTypeForOperation', () => {
  it('maps AM enrollment operations to the Recognize enroll component', () => {
    expect(recognizeTypeForOperation('ENROLL')).toBe('enroll');
  });

  it('maps AM authentication operations to the Recognize auth component', () => {
    expect(recognizeTypeForOperation('AUTHENTICATE')).toBe('auth');
  });
});

describe('recognizeConfigFromCallback', () => {
  it('uses callback security values over conflicting SDK options while retaining asset URLs', () => {
    expect(
      recognizeConfigFromCallback({
        customerName: 'callback-customer',
        options: {
          customer: 'untrusted-option-customer',
          serviceURL: 'https://untrusted.example.test',
          transactionData: 'untrusted-transaction',
          wasmBinaryURL: 'https://cdn.example.test/wasm.wasm',
          wasmDataURL: 'https://cdn.example.test/wasm.data',
          wasmScriptURL: 'https://cdn.example.test/wasm.js',
        },
        serviceURL: 'https://recognize.example.test',
        transactionData: 'trusted-transaction',
      }),
    ).toEqual({
      customer: 'callback-customer',
      serviceURL: 'https://recognize.example.test',
      transactionData: 'trusted-transaction',
      wasmBinaryURL: 'https://cdn.example.test/wasm.wasm',
      wasmDataURL: 'https://cdn.example.test/wasm.data',
      wasmScriptURL: 'https://cdn.example.test/wasm.js',
    });
  });

  it('does not reference an undeclared step configuration', () => {
    expect(() =>
      recognizeConfigFromCallback({
        customerName: 'callback-customer',
        options: {},
        serviceURL: 'https://recognize.example.test',
        transactionData: 'trusted-transaction',
      }),
    ).not.toThrow();
  });

  it('lets the SDK resolve default WASM assets without local URL overrides', () => {
    expect(
      recognizeConfigFromCallback({
        customerName: 'callback-customer',
        options: {},
        serviceURL: 'https://recognize.example.test',
        transactionData: 'trusted-transaction',
      }),
    ).toEqual({
      customer: 'callback-customer',
      serviceURL: 'https://recognize.example.test',
      transactionData: 'trusted-transaction',
    });
  });
});

describe('decodeRecognizeId', () => {
  it('extracts the subject from a successful completion JWT', () => {
    const jwt = 'header.eyJzdWIiOiJyZWNvZ25pemUtaWQifQ.signature';

    expect(decodeRecognizeId(jwt)).toBe('recognize-id');
  });

  it('returns no id for malformed or subjectless completion tokens', () => {
    expect(decodeRecognizeId('not-a-jwt')).toBeUndefined();
    expect(decodeRecognizeId('header.eyJhdWQiOiJjYWxsYmFjayJ9.signature')).toBeUndefined();
  });
});

describe('recognize completion values', () => {
  it('submits only the signed JWT and decoded recognize id on success', () => {
    expect(recognizeSuccessValues('header.eyJzdWIiOiJyZWNvZ25pemUtaWQifQ.signature')).toEqual({
      recognizeId: 'recognize-id',
      signedJwt: 'header.eyJzdWIiOiJyZWNvZ25pemUtaWQifQ.signature',
    });
  });

  it('maps malformed completion JWTs to a client error', () => {
    expect(recognizeSuccessValues('not-a-jwt')).toEqual({
      errorCode: 'SDK_ERROR',
      errorMessage: 'Recognize did not return a valid completion token.',
    });
  });

  it('maps SDK errors to callback values', () => {
    expect(recognizeFailureValues({ error: { code: 42, message: 'Camera denied' } })).toEqual({
      errorCode: '42',
      errorMessage: 'Camera denied',
    });
  });
});

describe('recognizeStatusForEvent', () => {
  it('maps SDK progress events to accessible status messages', () => {
    expect(recognizeStatusForEvent({ type: 'recognition-start' })).toBe('Verifying identity…');
    expect(recognizeStatusForEvent({ type: 'step-change', step: 'camera-permission' })).toBe(
      'Allow camera access to continue.',
    );
    expect(recognizeStatusForEvent({ type: 'step-change', step: 'server-computation' })).toBe(
      'Securely verifying your identity…',
    );
  });

  it('ignores events without a corresponding status message', () => {
    expect(recognizeStatusForEvent({ type: 'video-frame-quality' })).toBeUndefined();
  });
});
