/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { error, redirect } from '@sveltejs/kit';

import { createOidcClient } from '$lib/server/custom-components/oidc/oidc.effects';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
  const { oauthConfig } = await event.parent();
  if (!oauthConfig) {
    error(503, 'Component API OAuth is not configured');
  }

  const code = event.url.searchParams.get('code') ?? '';
  const state = event.url.searchParams.get('state') ?? '';
  const client = createOidcClient(event, oauthConfig);
  const { return_to } = await client.token.exchange(code, state);
  redirect(303, return_to);
};
