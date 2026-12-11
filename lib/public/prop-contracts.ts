/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import type {
  Callback,
  CallbackType,
  JourneyStep,
  StartParam,
} from '@forgerock/journey-client/types';

import type {
  CallbackMetadata,
  JourneyStoreValue,
  SelfSubmitFunction,
  StageFormObject,
  StageJourneyObject,
  StepMetadata,
} from './journey/journey.interfaces';
import type { StyleObject } from './style.store';

/**
 * Public prop shapes exported by the shared artifact. Stage contracts describe
 * the values supplied by the journey host. `CallbackMapper` consumes
 * `CallbackView` and `CallbackMetadataView` directly.
 */

/** How the widget host embeds the widget: full app, inline, or modal dialog. */
export type ComponentStyle = 'app' | 'inline' | 'modal';

/** Props supplied to the fixed page header and footer wrappers. */
export interface CustomWrapperProps {
  /** Active journey name, or an empty string for the AM default journey. */
  readonly journeyName: string;
}

/** Form feedback status surfaced to authors. */
export type FormStatus = StageFormObject['status'];

/** Form controls and feedback supplied by the journey host. */
export type StageForm = StageFormObject;

/** Navigation controls and configured journey state supplied by the host. */
export type JourneyControls = StageJourneyObject;

/** Current journey step supplied to a stage. */
export type JourneyStepView = JourneyStep;

/** Options for `JourneyControls.push`. */
export type JourneyStartOptions = StartParam;

/** Callback and step metadata associated with the current step. */
export type StageMetadata = NonNullable<JourneyStoreValue['metadata']>;

/** Props supplied by the journey host to built-in and custom stages. */
export interface StageProps {
  readonly componentStyle: ComponentStyle;
  formEl: HTMLFormElement | null;
  readonly form: StageForm;
  readonly journey: JourneyControls;
  readonly metadata: StageMetadata | null;
  readonly step: JourneyStepView;
}

type CallbackPayload = Readonly<Omit<Callback, 'type'>>;

/** Supported callback discriminator paired with its AM wire payload. */
export type CallbackView = {
  [TCallbackType in CallbackType]: {
    readonly type: TCallbackType;
    readonly payload: CallbackPayload;
  };
}[CallbackType];

/**
 * Props for callback adapters with an explicit asynchronous submit command.
 * Registry-driven custom callback overrides use `CallbackProps` instead.
 */
export interface CallbackContext<TCallback> {
  readonly callback: TCallback;
  /** Runs the guarded submission lifecycle from a callback override. */
  submit(): Promise<void>;
}

/** Per-callback metadata supplied to the real renderer. */
export type CallbackMetadataView = CallbackMetadata;

/** Props the registry supplies to a custom callback override. */
export interface CallbackProps<TCallback> {
  readonly callback: TCallback;
  readonly callbackMetadata: CallbackMetadataView | null | undefined;
  readonly selfSubmitFunction: SelfSubmitFunction;
  readonly stepMetadata: StepMetadata | null | undefined;
  readonly style: StyleObject;
}
