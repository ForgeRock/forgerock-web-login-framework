/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import type { JourneyStep, StartParam } from '@forgerock/journey-client/types';

import type {
  JourneyStoreValue,
  StageFormObject,
  StageJourneyObject,
} from './journey/journey.interfaces';

/**
 * Public prop shapes exported by the shared artifact. Stage contracts describe
 * the values supplied by the journey host. `CallbackMapper` consumes
 * `CallbackView` and `CallbackMetadataView` directly.
 */

/** How the widget host embeds the widget: full app, inline, or modal dialog. */
export type ComponentStyle = 'app' | 'inline' | 'modal';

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

/** Minimal callback shape: its AM type discriminator and immutable wire payload. */
export interface CallbackView {
  readonly type: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

/**
 * Callback context exposed by this API. A callback component owns its
 * controls and calls commands such as `submit()` when supplied with this shape.
 */
export interface CallbackContext<TCallback> {
  readonly callback: TCallback;
  /** Runs the guarded submission lifecycle from a callback override. */
  submit(): Promise<void>;
}

/**
 * Per-callback positional metadata.
 *
 * Kept minimal on purpose: only the observable fields, never the full
 * internal record.
 */
export interface CallbackMetadataView {
  readonly idx: number;
  readonly isUserInputRequired: boolean;
}
