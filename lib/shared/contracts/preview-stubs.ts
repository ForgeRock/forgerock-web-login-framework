/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

/**
 * The placeholder-to-stub resolution table for the editor sandbox.
 *
 * One preview stub per declared placeholder: the sandbox looks a placeholder
 * name up here and binds customer components to the returned component for
 * preview. The table is keyed by the closed placeholder union, so adding a
 * placeholder name without adding its stub is a type error, and an unknown
 * name has no entry to find.
 */

import CallbackMapperStub from './callback-mapper-stub.svelte';
import { isPlaceholderName } from './placeholders';

import type { PlaceholderName } from './placeholders';

interface PreviewStub {
  readonly component: typeof CallbackMapperStub;
}

/**
 * The closed stub registry, typed so every placeholder name must have an
 * entry. A component value stands in for each placeholder; the shape is
 * uniform on purpose so the sandbox binds without branching.
 */
const PREVIEW_STUBS: Readonly<Record<PlaceholderName, PreviewStub>> = {
  CallbackMapper: { component: CallbackMapperStub },
};

/** The preview stub for a declared placeholder, undefined when unknown. */
export function previewStubFor(name: string): PreviewStub | undefined {
  if (!isPlaceholderName(name)) {
    return undefined;
  }
  return PREVIEW_STUBS[name];
}

export type { PreviewStub };
