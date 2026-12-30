import { describe, expect, it } from 'vitest';

import {
  decodeRecognizeId,
  recognizeConfigFromCallback,
  recognizeFailureValues,
  recognizeOutcomeForCompletion,
  recognizeOutcomeForError,
  recognizeStatusForEvent,
  recognizeSuccessValues,
  recognizeTypeForOperation,
  sdkError,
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
    expect(recognizeFailureValues({ error: { code: 5000, message: 'SERVER_ERROR' } })).toEqual({
      errorCode: '5000',
      errorMessage: 'SERVER_ERROR',
    });
  });
});

describe('recognizeStatusForEvent', () => {
  it('maps SDK progress events to locale keys', () => {
    expect(recognizeStatusForEvent({ type: 'recognition-start' })).toBe('recognitionVerifying');
    expect(recognizeStatusForEvent({ type: 'step-change', step: 'camera-permission' })).toBe(
      'recognitionCameraPermission',
    );
    expect(recognizeStatusForEvent({ type: 'step-change', step: 'server-computation' })).toBe(
      'recognitionServerComputation',
    );
  });

  it('ignores events without a corresponding status message', () => {
    expect(recognizeStatusForEvent({ type: 'video-frame-quality' })).toBeUndefined();
    expect(recognizeStatusForEvent({ type: 'non-cancelable' })).toBeUndefined();
  });
});

describe('sdkError', () => {
  it('wraps an unknown cause in the SDK_ERROR envelope', () => {
    expect(sdkError(new Error('Asset load failed'))).toEqual({
      error: { cause: 'Error: Asset load failed', code: 1000, message: 'SDK_ERROR' },
    });
  });

  it('uses an empty cause when none is provided', () => {
    expect(sdkError()).toEqual({ error: { cause: '', code: 1000, message: 'SDK_ERROR' } });
  });
});

describe('recognizeOutcomeForError', () => {
  it('tags SDK errors as failed outcomes carrying callback values', () => {
    expect(recognizeOutcomeForError({ error: { code: 5000, message: 'SERVER_ERROR' } })).toEqual({
      _tag: 'failed',
      errorCode: '5000',
      errorMessage: 'SERVER_ERROR',
    });
  });
});

describe('recognizeOutcomeForCompletion', () => {
  it('tags a valid completion token as a verified outcome', () => {
    const jwt = 'header.eyJzdWIiOiJyZWNvZ25pemUtaWQifQ.signature';

    expect(recognizeOutcomeForCompletion(jwt)).toEqual({
      _tag: 'verified',
      recognizeId: 'recognize-id',
      signedJwt: jwt,
    });
  });

  it.each([undefined, '', 'not-a-jwt'])(
    'turns a malformed completion token (%j) into an SDK_ERROR failure',
    (jwt: string | undefined) => {
      expect(recognizeOutcomeForCompletion(jwt)).toEqual({
        _tag: 'failed',
        errorCode: '1000',
        errorMessage: 'SDK_ERROR',
      });
    },
  );
});
