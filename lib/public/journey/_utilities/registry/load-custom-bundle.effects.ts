/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * **/

import { z } from 'zod';

import type { CustomComponentBundle, CustomRegistryEntry } from './registry.interfaces';

/**
 * Loads and validates the custom component bundle. Never throws: a failed import
 * or invalid export shape returns null, keeping consumers on core components.
 * `import.meta.env.SSR` is replaced by a literal at build time, so the server
 * build never imports the bundle: custom component code is never evaluated on the server.
 *
 *   client, url = 'https://host.example.com/custom/bundle.js'  →  returns the validated
 *   export shape, e.g. { stages: { DefaultLogin: { component: Login, ... } } }; null on failure
 *   server  →  null
 */
export async function loadCustomBundle(url: string | null): Promise<CustomComponentBundle | null> {
  return url && !import.meta.env.SSR ? importBundle(url) : null;
}

/**
 *   url = 'https://host.example.com/custom/bundle.js'  →  the validated export shape, e.g.
 *   { stages: { DefaultLogin: { component: Login, acceptedProps: [...] } } }; null on any failure
 */
async function importBundle(url: string): Promise<CustomComponentBundle | null> {
  try {
    const registered = (await import(/* @vite-ignore */ url)) as CustomComponentBundle;

    assertNoReservedKeys(registered);

    const parsed = bundleSchema.safeParse(registered);
    if (!parsed.success) {
      console.error(
        `[journey] Custom Component bundle from "${url}" has an invalid export shape: ${parsed.error.issues
          .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
          .join('; ')}`,
      );
      return null;
    }

    return parsed.data;
  } catch (cause) {
    console.error(`[journey] Custom Component bundle failed to load from "${url}":`, cause);
    return null;
  }
}

const registryEntrySchema = z.object({
  component: z.custom<CustomRegistryEntry['component']>((value) => typeof value === 'function'),
  acceptedProps: z.array(z.string()),
});

const bundleSchema = z
  .object({
    stages: z.record(z.string(), registryEntrySchema).optional(),
    callbacks: z.record(z.string(), registryEntrySchema).optional(),
    header: registryEntrySchema.optional(),
    footer: registryEntrySchema.optional(),
  })
  .refine(
    (bundle) => Boolean(bundle.stages || bundle.callbacks || bundle.header || bundle.footer),
    {
      message: 'Bundle must export at least one of "stages", "callbacks", "header", or "footer"',
    },
  );

const reservedKeys = ['__proto__', 'constructor'];

/**
 * Checks reserved keys on the RAW bundle: Zod's record parsing silently drops
 * a `__proto__` key, so checking the parsed output would never fire.
 */
const assertNoReservedKeys = (bundle: CustomComponentBundle) => {
  for (const registryName of ['stages', 'callbacks'] as const) {
    const entries = bundle?.[registryName] ?? {};
    const reserved = Object.keys(entries).filter((key) => reservedKeys.includes(key));
    if (reserved.length > 0) {
      throw new Error(
        `Custom Component bundle "${registryName}" contains reserved registry key(s): ${reserved.join(
          ', ',
        )}`,
      );
    }
  }
};
