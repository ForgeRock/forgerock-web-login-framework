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

import CallbackMapperStub from './callback-mapper-stub.svelte';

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
 * The compiled form of one placeholder's prop contract: the prop names the
 * component must declare and the optional ones it may declare. The compiler
 * derives its prop-contract validation from this, so the contract the editor
 * checks against and the one the runtime binds stay one source.
 */
export interface CompiledPlaceholderContract {
  /** Props a placeholder-bound component must accept (required by the runtime). */
  readonly requiredProps: readonly string[];
  /** Props the component may accept but the runtime does not always pass. */
  readonly optionalProps: readonly string[];
}

const CALLBACK_MAPPER_REQUIRED_PROPS = ['callback', 'submit'] as const;
const CALLBACK_MAPPER_OPTIONAL_PROPS = ['callbackMetadata'] as const;

/**
 * Contract lookup for a declared placeholder, undefined when unknown. The
 * compiled shape is what the compiler validates against; the prop types above
 * stay the author-facing documentation of the same contract.
 */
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

/**
 * Compiled prop contract for a declared placeholder, undefined when unknown.
 * Adding a placeholder without listing its required/optional props here does
 * not compile: the record is keyed by the closed union.
 */
const COMPILED_CONTRACTS: Readonly<Record<PlaceholderName, CompiledPlaceholderContract>> = {
  CallbackMapper: {
    requiredProps: CALLBACK_MAPPER_REQUIRED_PROPS,
    optionalProps: CALLBACK_MAPPER_OPTIONAL_PROPS,
  },
};

/** The compiled prop contract for a declared placeholder, undefined when unknown. */
export function compiledPlaceholderContract(name: string): CompiledPlaceholderContract | undefined {
  if (!isPlaceholderName(name)) {
    return undefined;
  }
  return COMPILED_CONTRACTS[name];
}

/**
 * The closed union of placeholder names. Adding a name means: declare its
 * contract here, add a preview stub, add a runtime injection binding, and add
 * an E2E equivalence fixture — all four, or the closure test and the
 * compiler's unknown-placeholder rejection hold the line.
 */
export const PLACEHOLDER_NAMES = ['CallbackMapper'] as const;

export type PlaceholderName = (typeof PLACEHOLDER_NAMES)[number];

/**
 * The author-facing placeholder handle. Customer components import this
 * symbol and render it: in the editor sandbox it resolves to the preview
 * stub, and the hosted build rewrites the import statement to the runtime's
 * real implementation. The handle bound here is the stub, so an author who
 * skips the sandbox tooling still renders the behaviorally-equivalent
 * preview, never journey internals.
 */
export const CallbackMapper = CallbackMapperStub;

/** True when `name` is a declared placeholder (narrowing type guard). */
export function isPlaceholderName(name: string): name is PlaceholderName {
  return (PLACEHOLDER_NAMES as readonly string[]).includes(name);
}

export type { CallbackMetadataView } from './prop-contracts';
