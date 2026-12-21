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

import { listComponents } from '$lib/server/custom-components/api/api';
import {
  removeAccessToken,
  requireAccessToken,
} from '$lib/server/custom-components/oidc/oidc.effects';
import { ComponentApiLive } from '$lib/server/custom-components/runtime';
import { findTab } from '../tabs';

import type { ComponentRecord } from '../commands.remote';
import type { PageServerLoad } from './$types';
import type { ComponentType } from '$lib/server/custom-components/api/api.schemas';

interface Entry {
  readonly type: ComponentType;
  readonly record: ComponentRecord;
}

export const load: PageServerLoad = async (event) => {
  const tab = findTab(event.params.tab);
  if (!tab) {
    error(404, `Unknown component tab: ${event.params.tab}`);
  }

  const results = await Promise.allSettled(
    tab.types.map(async (type) => ({
      type,
      response: await Effect.runPromise(
        Effect.provide(
          listComponents(
            new Request(new URL(`/api/components/${type}`, event.url), {
              method: 'GET',
              headers: { authorization: `Bearer ${requireAccessToken(event.cookies)}` },
            }),
            type,
          ),
          ComponentApiLive,
        ),
      ),
    })),
  );
  const responses = results.flatMap((result) =>
    result.status === 'fulfilled' ? [result.value] : [],
  );
  if (responses.some(({ response }) => response.status === 401)) {
    removeAccessToken(event.cookies);
    redirect(303, `${event.url.pathname}${event.url.search}`);
  }

  const failed = results.some((result) => result.status === 'rejected');
  const entries: Entry[] = [];
  if (!failed) {
    for (const { type, response } of responses) {
      if (response.status === 404) {
        continue;
      }
      if (!response.ok) {
        error(response.status, (await response.text()) || 'Component API request failed');
      }
      const records = (await response.json()) as Entry['record'][];
      entries.push(...records.map((record) => ({ type, record })));
    }
  }
  return { tabId: tab.id, tabTypes: tab.types, entries, failed };
};
