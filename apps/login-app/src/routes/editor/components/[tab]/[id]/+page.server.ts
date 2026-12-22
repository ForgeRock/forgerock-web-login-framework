/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { error, redirect } from '@sveltejs/kit';
import { Effect } from 'effect';

import { getComponent } from '$lib/server/custom-components/api/api';
import {
  removeAccessToken,
  requireAccessToken,
} from '$lib/server/custom-components/oidc/oidc.effects';
import { ComponentApiLive } from '$lib/server/custom-components/runtime';
import { findTab } from '../../tabs';

import type { ComponentRecord } from '../../commands.remote';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
  const tab = findTab(event.params.tab);
  if (!tab) {
    error(404, `Unknown component tab: ${event.params.tab}`);
  }

  for (const type of tab.types) {
    const request = new Request(new URL(`/api/components/${type}/${event.params.id}`, event.url), {
      method: 'GET',
      headers: { authorization: `Bearer ${requireAccessToken(event.cookies)}` },
    });
    const response = await Effect.runPromise(
      Effect.provide(getComponent(request, type, event.params.id), ComponentApiLive),
    );
    if (response.status === 401) {
      removeAccessToken(event.cookies);
      redirect(303, `${event.url.pathname}${event.url.search}`);
    }
    if (response.status === 404) {
      continue;
    }
    if (!response.ok) {
      error(response.status, (await response.text()) || 'Component API request failed');
    }
    const record = (await response.json()) as ComponentRecord;
    return { tabId: tab.id, type, id: event.params.id, record };
  }
  error(404, 'Component not found');
};
