/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

/**
 * The runtime's render resolution: the fallback contract for custom
 * components. The runtime consumes only the validated record the hosted
 * build produced and resolves it to one of two outcomes before any render:
 * hand the custom component a complete, frozen prop set, or render the
 * built-in renderer instead. A custom component that is invalid, missing,
 * unsupported, or incompatible never receives partial props and never
 * causes a runtime failure — every shortfall resolves to a built-in render
 * with the reason recorded.
 *
 * The resolver is a total function: any input, including hostile shapes,
 * resolves to a value rather than throwing. Prop completeness is checked
 * against the compiled placeholder contract, so the props the runtime
 * requires and the props the editor validates against stay one source.
 */

import { compiledPlaceholderContract, isPlaceholderName } from '$shared/contracts/placeholders';
import { CONTRACT_VERSION } from '$shared/contracts/version';
import { runtimeBindingFor } from './runtime-bindings';

import type { PlaceholderName } from '$shared/contracts/placeholders';

/** Why the built-in renderer replaced a custom component. */
export type FallbackReason =
  | 'unavailable'
  | 'unsupported'
  | 'invalid'
  | 'incompatible'
  | 'incomplete-props';

/** Outcome of one render resolution: custom handover or built-in fallback. */
export type RenderResolution = CustomRender | BuiltinRender;

/** The custom component renders, with its complete frozen prop set. */
export interface CustomRender {
  readonly kind: 'custom';
  readonly target: PlaceholderName;
  /** The validated component export, called with `props` only. */
  readonly component: NonNullable<unknown>;
  /** Complete props, frozen: the component never sees a partial set. */
  readonly props: Readonly<Record<string, unknown>>;
}

/** The built-in renderer renders instead of the custom component. */
export interface BuiltinRender {
  readonly kind: 'builtin';
  readonly target: string | undefined;
  /** Why the custom component was not rendered. */
  readonly reason: FallbackReason;
  /** Human-readable detail safe to surface in diagnostics. */
  readonly detail: string;
  /**
   * The built-in renderer's binding for a declared target, undefined when
   * the target itself is unknown.
   */
  readonly component: unknown;
}

const SEMVER_RE = /^\d+\.\d+\.\d+$/;

function isRecordObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Major version of a well-formed semver string, undefined otherwise. */
function majorOf(version: unknown): number | undefined {
  if (typeof version !== 'string' || !SEMVER_RE.test(version)) {
    return undefined;
  }
  const major = Number(version.split('.')[0]);
  return Number.isInteger(major) ? major : undefined;
}

/**
 * Reads a property without letting a hostile getter break resolution: a
 * throwing getter reads as absent, and absence falls back rather than fails.
 */
function readProp(record: Record<string, unknown>, key: string): unknown {
  try {
    return record[key];
  } catch {
    return undefined;
  }
}

/**
 * Shallow-copies the runtime's prop bag for the immutable handover. A bag
 * the runtime cannot fully copy (a throwing getter) yields undefined: the
 * copy is the handover, so an unreadable part means no handover at all.
 */
function copyPropBag(props: unknown): Record<string, unknown> | undefined {
  if (!isRecordObject(props)) {
    return undefined;
  }
  const copy: Record<string, unknown> = {};
  try {
    for (const key of Object.keys(props)) {
      copy[key] = props[key];
    }
  } catch {
    return undefined;
  }
  return copy;
}

/**
 * Resolves one override record plus the runtime's prop bag to a render
 * decision. Never throws; never hands a custom component a partial prop set.
 *
 * Precedence, matching the ways a component can fall short: unreadable
 * record → unavailable; target outside the declared set → unsupported; no
 * validated acceptance → invalid; major version mismatch or malformed
 * version → incompatible; unusable component export → unavailable;
 * missing required props → incomplete-props.
 */
export function resolveOverrideForRender(record: unknown, props: unknown): RenderResolution {
  if (!isRecordObject(record)) {
    return builtin(undefined, 'unavailable', 'The component record is unreadable.');
  }

  const target = readProp(record, 'target');
  if (typeof target !== 'string' || !isPlaceholderName(target)) {
    return builtin(
      typeof target === 'string' ? target : undefined,
      'unsupported',
      `'${String(target)}' is not a declared override target of the shared artifact.`,
    );
  }

  const validation = readProp(record, 'validation');
  if (!isRecordObject(validation) || validation['kind'] !== 'accepted') {
    const detail =
      isRecordObject(validation) && validation['kind'] === 'rejected'
        ? rejectionDetail(readProp(validation, 'errors'))
        : 'The component has no validated acceptance from the hosted build.';
    return builtin(target, 'invalid', detail);
  }

  const recordVersion = readProp(record, 'contractVersion');
  const runtimeMajor = majorOf(CONTRACT_VERSION);
  const recordMajor = majorOf(recordVersion);
  if (recordMajor === undefined || runtimeMajor === undefined || recordMajor !== runtimeMajor) {
    return builtin(
      target,
      'incompatible',
      `The component was validated against contract version '${String(
        recordVersion,
      )}', but the runtime provides '${CONTRACT_VERSION}'. Override contracts are compatible within a major version only.`,
    );
  }

  const component = readProp(record, 'component');
  if (typeof component !== 'function') {
    return builtin(target, 'unavailable', 'The component export is missing or is not a component.');
  }

  const propBag = copyPropBag(props);
  if (propBag === undefined) {
    return builtin(
      target,
      'incomplete-props',
      `The runtime could not assemble the complete prop set for '${target}'. The component renders the built-in renderer instead of receiving partial props.`,
    );
  }

  const contract = compiledPlaceholderContract(target);
  const missing = (contract?.requiredProps ?? []).filter((prop) => propBag[prop] === undefined);
  if (missing.length > 0) {
    return builtin(
      target,
      'incomplete-props',
      `The runtime could not provide the complete prop set (missing: ${missing.join(
        ', ',
      )}). The component renders the built-in renderer instead of receiving partial props.`,
    );
  }

  return {
    kind: 'custom',
    target,
    component,
    props: Object.freeze(propBag),
  };
}

/**
 * The built-in fallback outcome, carrying the built-in renderer's binding
 * when the target is declared so the caller renders the real thing.
 */
function builtin(
  target: string | undefined,
  reason: FallbackReason,
  detail: string,
): BuiltinRender {
  const binding = typeof target === 'string' ? runtimeBindingFor(target) : undefined;
  return { kind: 'builtin', target, reason, detail, component: binding?.component };
}

/** Collects the rejection messages a validated record carries, when readable. */
function rejectionDetail(errors: unknown): string {
  if (!Array.isArray(errors)) {
    return 'The hosted build rejected the component source.';
  }
  const messages = errors
    .filter(isRecordObject)
    .map((error) => error['message'])
    .filter((message): message is string => typeof message === 'string');
  return messages.length > 0
    ? `The hosted build rejected the component source: ${messages.join('; ')}`
    : 'The hosted build rejected the component source.';
}
