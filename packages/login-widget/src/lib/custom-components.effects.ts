/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * **/

import type { z } from 'zod';

import type { customComponentsConfigSchema } from './widget.config';
/** The parsed `customComponents` configuration from `configure()`. */
type CustomComponentsConfig = z.infer<typeof customComponentsConfigSchema>;

const MANIFEST_TIMEOUT_MS = 2000;

export async function resolveWidgetCustomBundleUrl(
  customComponents: CustomComponentsConfig,
): Promise<string | null> {
  if (customComponents.url) {
    return customComponents.url;
  }
  // The schema guarantees exactly one of url/manifest is set.
  return resolveBundleUrlFromManifest(customComponents.manifest ?? '');
}

/**
 *   manifest = 'https://host.example.com/api/components/manifest'  →  resolves the componentsBundle URL string, e.g.
 *   'https://host.example.com/custom/bundle.js'; null when unreachable, non-OK, or missing the key
 */
async function resolveBundleUrlFromManifest(manifest: string): Promise<string | null> {
  try {
    const response = await fetch(manifest, {
      signal: AbortSignal.timeout(MANIFEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }
    const parsedManifest: { componentsBundle?: string } = await response.json();
    return parsedManifest.componentsBundle ?? null;
  } catch {
    return null;
  }
}
