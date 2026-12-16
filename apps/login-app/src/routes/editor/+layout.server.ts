/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { error } from '@sveltejs/kit';
import { Effect } from 'effect';
import { match } from 'effect/Either';

import { HttpError } from '$lib/server/custom-components/api/api.schemas';
import { publicOAuthConfig } from '$lib/server/custom-components/auth/auth.config';
import { componentApiEnabled, SettingsLive } from '$lib/server/custom-components/settings';

import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ url }) => {
  const config = componentApiEnabled.pipe(
    Effect.mapError(
      (cause) => new HttpError({ status: 503, message: 'Component API is misconfigured', cause }),
    ),
    Effect.filterOrElse(
      (enabled) => enabled,
      () => new HttpError({ status: 404, message: 'Not found' }),
    ),
    Effect.flatMap(() => publicOAuthConfig(url.origin)),
    Effect.filterOrElse(
      ({ clientId, serverConfig }) => clientId !== '' && serverConfig.wellknown !== '',
      () => new HttpError({ status: 503, message: 'Component API OAuth is not configured' }),
    ),
    Effect.map((oauthConfig) => ({ oauthConfig })),
    Effect.provide(SettingsLive),
  );
  const outcome = await Effect.runPromise(Effect.either(config));
  return match(outcome, {
    onLeft: ({ status, message }) => error(status, message),
    onRight: (oauthConfig) => oauthConfig,
  });
};
