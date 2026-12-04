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
 * Checks reserved keys on the RAW bundle, not the parsed output: Zod's record
 * parsing silently drops a `__proto__` key, so a check there would never fire.
 * Optional chaining lets non-objects pass through to the schema's type error.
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

let bundlePromise: Promise<CustomComponentBundle | null> = Promise.resolve(null);

/**
 * Loads the runtime custom component bundle for this host and makes it
 * available to all consumers. Called once at startup by the host (app page or
 * widget configure) with the bundle URL — or null for no bundle, which keeps
 * consumers on core components. The load never throws: a failed import or
 * invalid export shape resolves null, so journeys fall back safely.
 *
 *   url = 'https://host.example.com/custom/bundle.js'  →  bundlePromise resolves the validated
 *   export shape, e.g. { stages: { DefaultLogin: { component: Login, acceptedProps: [...] } } }
 *
 * The browser's module registry caches by URL, so repeated calls from separate
 * consumers resolve from cache after the first fetch.
 */
export function loadCustomBundle(url: string | null): void {
  bundlePromise = url ? importBundle(url) : Promise.resolve(null);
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

/**
 * The bundle promise for `{#await}` consumers — resolves the validated bundle,
 * or null for core components.
 */
export function getCustomBundle(): Promise<CustomComponentBundle | null> {
  return bundlePromise;
}
