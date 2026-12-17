/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { error } from '@sveltejs/kit';

import { findTab } from '../../tabs';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
  const tab = findTab(params.tab);
  if (!tab) {
    error(404, `Unknown component tab: ${params.tab}`);
  }
  return { tabId: tab.id, tabTypes: tab.types, id: params.id };
};
