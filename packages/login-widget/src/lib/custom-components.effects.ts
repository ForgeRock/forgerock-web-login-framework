/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * **/

import { loadCustomBundle } from '$journey/_utilities/registry/load-custom-bundle.effects';

import type { z } from 'zod';

import type { customComponentsConfigSchema } from './widget.config';
import type { CustomComponentBundle } from '$journey/_utilities/registry/registry.interfaces';

/** The parsed `customComponents` configuration from `configure()`. */
type CustomComponentsConfig = z.infer<typeof customComponentsConfigSchema>;

const MANIFEST_TIMEOUT_MS = 2000;

/**
 * @function configureWidgetCustomBundle - Derives the bundle URL and loads the bundle
 * @param {object} customComponents - The validated `customComponents` option
 * @example configureWidgetCustomBundle({ manifest: 'https://app.example.com/api/components/manifest' })
 *
 * Widget-side URL derivation: the widget runs in the host's browser with no
 * filesystem, so a `manifest` option is fetched here (the URL is typically the
 * login app's public manifest endpoint); a direct `url` is handed over as-is.
 * Returns the validated bundle after the import settles, or null on failure.
 */
export async function configureWidgetCustomBundle(
  customComponents: CustomComponentsConfig,
): Promise<CustomComponentBundle | null> {
  if (customComponents.url) {
    return loadCustomBundle(customComponents.url);
  }
  // The schema guarantees exactly one of url/manifest is set.
  const bundleUrl = await resolveBundleUrlFromManifest(customComponents.manifest ?? '');
  return loadCustomBundle(bundleUrl);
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
