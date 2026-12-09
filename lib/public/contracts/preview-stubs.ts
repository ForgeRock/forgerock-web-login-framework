/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

/**
 * The preview component resolution table for the editor sandbox.
 *
 * The sandbox binds each declared placeholder name to its real component.
 * The closed union keeps lookup exhaustive, and unknown names have no entry.
 */

import CallbackMapper from '$public/journey/callback-mapper.svelte';
import { isPlaceholderName } from './placeholders';

import type { PlaceholderName } from './placeholders';

interface PreviewStub {
  readonly component: typeof CallbackMapper;
}

/**
 * The closed preview registry, typed so every placeholder name must have an
 * entry. The uniform shape lets the sandbox bind without branching.
 */
const PREVIEW_STUBS: Readonly<Record<PlaceholderName, PreviewStub>> = {
  CallbackMapper: { component: CallbackMapper },
};

/** The real preview component for a declared placeholder, undefined when unknown. */
export function previewStubFor(name: string): PreviewStub | undefined {
  if (!isPlaceholderName(name)) {
    return undefined;
  }
  return PREVIEW_STUBS[name];
}

export type { PreviewStub };
