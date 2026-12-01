/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

/**
 * The closed placeholder set of the shared artifact.
 *
 * A placeholder is a typed hole in customer source: the author imports the
 * symbol from the artifact, the editor sandbox resolves it to the preview
 * stub, and the server-side hosted build rewrites it to the runtime's real
 * implementation, kept external to the published bundle. The set is a closed,
 * documented union — the compiler rejects any placeholder reference outside
 * it. A placeholder is allowlist-grade, never an escape hatch: usage
 * typechecks against the prop contracts in this module, and the rewrite is
 * coupled to that validation.
 *
 * v1 set: `CallbackMapper` only.
 */

import type { CallbackContext, CallbackMetadataView } from './prop-contracts';

/**
 * The minimal callback surface a placeholder-bound component may rely on:
 * a type discriminator and the payload the runtime handed to the step.
 */
export interface PlaceholderCallback {
  /** AM callback type discriminator, e.g. 'NameCallback'. */
  readonly type: string;
  /** The AM payload the runtime handed to this step. */
  readonly payload: Readonly<Record<string, unknown>>;
}

/** Props the `CallbackMapper` placeholder forwards to its bound component. */
export type CallbackMapperProps = CallbackContext<PlaceholderCallback> & {
  /** Per-callback positional metadata from the framework. */
  readonly callbackMetadata?: CallbackMetadataView;
};

/**
 * Accepted-children contract for `CallbackMapper`: a component using the
 * placeholder renders one mapped callback per step callback. The stub honors
 * the same contract for preview equivalence.
 */
export interface CallbackMapperContract {
  readonly props: CallbackMapperProps;
}

/**
 * The closed union of placeholder names. Adding a name means: declare its
 * contract here, add a preview stub, add a runtime injection binding, and add
 * an E2E equivalence fixture — all four, or the closure test and the
 * compiler's unknown-placeholder rejection hold the line.
 */
export const PLACEHOLDER_NAMES = ['CallbackMapper'] as const;

export type PlaceholderName = (typeof PLACEHOLDER_NAMES)[number];

/** True when `name` is a declared placeholder (narrowing type guard). */
export function isPlaceholderName(name: string): name is PlaceholderName {
  return (PLACEHOLDER_NAMES as readonly string[]).includes(name);
}

/** Contract lookup for a declared placeholder, undefined when unknown. */
export function placeholderContract(name: string): CallbackMapperContract | undefined {
  if (!isPlaceholderName(name)) {
    return undefined;
  }
  // A single placeholder today; the switch keeps the shape extensible without
  // becoming a generic record that would allow untyped additions.
  switch (name) {
    case 'CallbackMapper':
      return { props: {} as CallbackMapperProps };
    default:
      return undefined;
  }
}
