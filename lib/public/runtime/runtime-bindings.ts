/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

/**
 * The placeholder-to-runtime resolution table: the injection target the
 * hosted build rewrites placeholder references to.
 *
 * One binding per declared placeholder. The table is keyed by the closed
 * placeholder union, so adding a placeholder name without adding its runtime
 * binding is a type error, and an unknown name has no entry to find. The
 * published bundle keeps these bindings external: the saved artifact contains
 * only customer code, and the binding resolves through the host's module
 * graph at runtime.
 */

import { isPlaceholderName } from '$public/contracts/placeholders';
import CallbackMapperBinding from '$public/journey/callback-mapper.svelte';

import type { PlaceholderName } from '$public/contracts/placeholders';

interface RuntimeBinding {
  readonly component: typeof CallbackMapperBinding;
}

/**
 * The closed runtime registry, typed so every placeholder name must have an
 * entry. The shape is uniform on purpose so the hosted build rewrites without
 * branching.
 */
const RUNTIME_BINDINGS: Readonly<Record<PlaceholderName, RuntimeBinding>> = {
  CallbackMapper: { component: CallbackMapperBinding },
};

/** The runtime binding for a declared placeholder, undefined when unknown. */
export function runtimeBindingFor(name: string): RuntimeBinding | undefined {
  if (!isPlaceholderName(name)) {
    return undefined;
  }
  return RUNTIME_BINDINGS[name];
}

export type { RuntimeBinding };
