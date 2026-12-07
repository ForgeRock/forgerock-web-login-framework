import type {
  RecognizeSessionType,
  RecognizeWebComponentConfiguration,
} from '@forgerock/recognize/types';

export type RecognizeOperation = 'AUTHENTICATE' | 'ENROLL';

export type RecognizeStatusEvent =
  | { type: 'recognition-start' }
  | { type: 'step-change'; step: string }
  | { type: 'video-frame-quality' };

export function recognizeTypeForOperation(operation: RecognizeOperation): RecognizeSessionType {
  return operation === 'ENROLL' ? 'enroll' : 'auth';
}

export function recognizeConfigFromCallback({
  customerName,
  options,
  serviceURL,
  transactionData,
}: {
  customerName: string;
  options: Record<string, unknown>;
  serviceURL: string;
  transactionData: string;
}): RecognizeWebComponentConfiguration {
  return {
    ...optionalRecognizeOptions(options),
    customer: customerName,
    serviceURL,
    transactionData,
  };
}

export function decodeRecognizeId(jwt: string): string | undefined {
  const payload = jwt.split('.')[1];
  if (!payload) return undefined;

  try {
    const decoded = JSON.parse(decodeBase64Url(payload)) as { sub?: unknown };
    return typeof decoded.sub === 'string' && decoded.sub.length > 0 ? decoded.sub : undefined;
  } catch {
    return undefined;
  }
}

export function recognizeSuccessValues(
  jwt: string | undefined,
): { signedJwt: string; recognizeId: string } | { errorMessage: string; errorCode: 'SDK_ERROR' } {
  const recognizeId = jwt ? decodeRecognizeId(jwt) : undefined;
  if (!jwt || !recognizeId) {
    return {
      errorCode: 'SDK_ERROR',
      errorMessage: 'Recognize did not return a valid completion token.',
    };
  }
  return { signedJwt: jwt, recognizeId };
}

export function recognizeFailureValues({ error }: { error: { code: number; message: string } }): {
  errorMessage: string;
  errorCode: string;
} {
  return { errorMessage: error.message, errorCode: String(error.code) };
}

export function recognizeStatusForEvent(event: RecognizeStatusEvent): string | undefined {
  if (event.type === 'recognition-start') return 'Verifying identity…';
  if (event.type === 'step-change' && event.step === 'camera-permission') {
    return 'Allow camera access to continue.';
  }
  if (event.type === 'step-change' && event.step === 'server-computation') {
    return 'Securely verifying your identity…';
  }
  return undefined;
}

function optionalRecognizeOptions(options: Record<string, unknown>) {
  const optionalOptions: Partial<RecognizeWebComponentConfiguration> = {};

  for (const key of recognizeOptionKeys) {
    const value = options[key];
    if (value !== undefined) optionalOptions[key] = value as never;
  }

  return optionalOptions;
}

const recognizeOptionKeys = [
  'aspectRatio',
  'authorizationToken',
  'cameraAspectRatio',
  'cameraInstructions',
  'datadogEnv',
  'datadogToken',
  'disableDatadog',
  'disableLogger',
  'disablePoweredBy',
  'disableSteps',
  'enableCameraFlash',
  'enableCameraInstructions',
  'enableCameraInstructionsIcons',
  'enableDatadogPII',
  'enableWasmPthreads',
  'lang',
  'localizationPacks',
  'localizationVariables',
  'loggerLevel',
  'operationID',
  'requestRecognitionFrame',
  'seedEntropy',
  'theme',
  'themeOptions',
  'wasmBinaryURL',
  'wasmDataURL',
  'wasmScriptURL',
] as const;

function decodeBase64Url(value: string): string {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  return atob(base64 + padding);
}
