import type {
  RecognizeError,
  RecognizeSessionType,
  RecognizeWebComponentConfiguration,
  RecognizeWebComponentEvent,
  RecognizeWebComponentStepChangeEventDetail,
} from '@forgerock/recognize/types';

import type { LocaleStringKey } from '$public/locale.store';

export type RecognizeOperation = 'AUTHENTICATE' | 'ENROLL';

export type RecognizeStatusEvent = {
  type: RecognizeWebComponentEvent['type'];
  step?: RecognizeWebComponentStepChangeEventDetail['step'];
};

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

export function recognizeFailureValues({ error }: RecognizeError): {
  errorMessage: string;
  errorCode: string;
} {
  return { errorMessage: error.message, errorCode: String(error.code) };
}

export type RecognizeOutcome =
  | { _tag: 'verified'; signedJwt: string; recognizeId: string }
  | { _tag: 'failed'; errorCode: string; errorMessage: string };

export function sdkError(cause?: unknown): RecognizeError {
  return { error: { code: 1000, message: 'SDK_ERROR', cause: String(cause ?? '') } };
}

export function recognizeOutcomeForError(error: RecognizeError): RecognizeOutcome {
  return { _tag: 'failed', ...recognizeFailureValues(error) };
}

export function recognizeOutcomeForCompletion(jwt: string | undefined): RecognizeOutcome {
  const values = recognizeSuccessValues(jwt);
  return 'signedJwt' in values
    ? { _tag: 'verified', ...values }
    : recognizeOutcomeForError(sdkError(values.errorMessage));
}

export function recognizeStatusForEvent(event: RecognizeStatusEvent): LocaleStringKey | undefined {
  if (event.type === 'recognition-start') return 'recognitionVerifying';
  if (event.type === 'step-change' && event.step === 'camera-permission') {
    return 'recognitionCameraPermission';
  }
  if (event.type === 'step-change' && event.step === 'server-computation') {
    return 'recognitionServerComputation';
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
] as const satisfies readonly RecognizeOptionKey[];

type RecognizeOptionKey = keyof Omit<
  RecognizeWebComponentConfiguration,
  'customer' | 'serviceURL' | 'transactionData'
>;

function decodeBase64Url(value: string): string {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  return atob(base64 + padding);
}
