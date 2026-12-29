/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * **/

import type { CustomRegistryEntry } from './registry.interfaces';

export interface CustomRegistry {
  stages: Record<string, CustomRegistryEntry>;
  callbacks: Record<string, CustomRegistryEntry>;
}

/**
 * Loads the generated compile-time registry on the client only.
 * `import.meta.env.SSR` is replaced by a literal at build time, so the server
 * build drops this branch and the registry chunk: custom component code is
 * never evaluated on the server. Never throws: a failed chunk load is logged
 * and resolves empty registries, keeping consumers on the built-in components.
 *
 *   client  →  { stages: { BrandedLogin: {...} }, callbacks: { NameCallback: {...} } }
 *   server  →  { stages: {}, callbacks: {} }
 */
export async function loadCustomRegistry(): Promise<CustomRegistry> {
  if (!import.meta.env.SSR) {
    try {
      const registry = await import('./custom-registry');
      return { stages: registry.customStageRegistry, callbacks: registry.customCallbackRegistry };
    } catch (cause) {
      console.error('[journey] Custom Component registry failed to load:', cause);
    }
  }
  return { stages: {}, callbacks: {} };
}
