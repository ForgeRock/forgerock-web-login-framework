/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

/**
 * Public prop shapes exported by the shared artifact.
 *
 * These interfaces define standalone artifact contracts. They are not the
 * legacy custom-component host props declared in `journey.interfaces.ts`.
 * `CallbackMapper` consumes `CallbackView` and `CallbackMetadataView` directly.
 */

/** How the widget host embeds the widget: full app, inline, or modal dialog. */
export type ComponentStyle = 'app' | 'inline' | 'modal';

/** Form feedback status surfaced to authors. */
export type FormStatus = 'ok' | 'error';

/**
 * Form controls and feedback exposed by this stage contract.
 *
 * `status` is a closed union, `message` is safe-to-render text, and `submit()`
 * runs the displayed step through the framework runtime's guarded submission
 * lifecycle and returns a promise. Components call `submit()`; they never
 * reimplement submission.
 */
export interface StageForm {
  /** Whether the configured framework icon should be shown. */
  readonly icon: boolean;
  /** A safe journey-level failure message, or an empty string. */
  readonly message: string;
  readonly status: FormStatus;
  /** Runs the displayed step through the guarded submission lifecycle. */
  submit(): Promise<void>;
}

/**
 * Read-only step data exposed by this stage contract. This is separate from
 * the `JourneyStep` instances used by the legacy custom-stage host.
 */
export interface JourneyStepView {
  /** AM stage name reported by the step, or the runtime target name. */
  readonly stageName?: string;
  /** Safe-to-render step header text, or an empty string. */
  readonly header: string;
  /** Safe-to-render step description text, or an empty string. */
  readonly description: string;
  /** Number of callbacks in the step. */
  readonly numberOfCallbacks: number;
}

/**
 * Navigation controls exposed by this stage contract.
 *
 * Every navigation command returns a promise; treat `loading` as authoritative
 * and block conflicting actions while it is true.
 */
export interface JourneyControls {
  readonly loading: boolean;
  readonly stack: ReadonlyArray<JourneyStepView>;
  pop(): Promise<void>;
  push(options: JourneyStartOptions): Promise<void>;
  redirect(step: JourneyStepView): Promise<void>;
  restart(): Promise<void>;
}

/** Options for `JourneyControls.push`. */
export interface JourneyStartOptions {
  readonly journeyName?: string;
  readonly query?: Readonly<Record<string, string>>;
}

/**
 * Step-level flags exposed by this stage contract. Per-callback details use
 * `CallbackMetadataView` rather than a parallel metadata array.
 */
export interface StageMetadata {
  /** True when the step needs no user input and can auto-advance. */
  readonly isSelfSubmittable: boolean;
  /** True when user input is optional on this step. */
  readonly isUserInputOptional: boolean;
}

/**
 * The complete prop shape exposed by this stage contract. A stage using this
 * API may consume only the props it needs.
 */
export interface StageProps {
  readonly componentStyle: ComponentStyle;
  readonly form: StageForm;
  readonly journey: JourneyControls;
  readonly metadata: StageMetadata | undefined;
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
