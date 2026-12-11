/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * **/

import { writable } from 'svelte/store';

import type { Writable } from 'svelte/store';

export const customBundleUrlStore: Writable<string | null> = writable(null);

export function setCustomBundleUrl(url: string | null = null): void {
  customBundleUrlStore.set(url);
}
