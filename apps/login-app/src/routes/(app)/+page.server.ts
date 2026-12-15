/**
 *
 * Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { isRedirect, redirect, type RequestEvent } from '@sveltejs/kit';

import { env } from '$env/dynamic/private';
import { getLocale } from '$internal/_utilities/i18n.utilities';
import { AM_COOKIE_NAME, AM_DOMAIN_PATH } from '$server/constants';
import { log } from '$server/logger.effects';
import { resolveRequestedRealm } from '$server/realm/realm.utilities';
import {
  createRedirectContext,
  readAndClearRedirectCookie,
  storeRedirectParams,
  validateGoto,
} from '$server/redirect/redirect.effects';
import {
  buildRoleUrl,
  describeRedirectTarget,
  isOAuthAuthorizePath,
  resolveRedirect,
} from '$server/redirect/redirect.utilities';
import { tokenIdSchema } from '$server/schemas';
import { getHttpCookie, getUserRolesFromSession } from '$server/sessions';

import type { z } from 'zod';

import type { PageServerLoad } from './$types';
import type { stringsSchema } from '$internal/locale.store';

export const load: PageServerLoad = async (event) => {
  // Pre-flight: if the user already has a valid AM session, skip the login form
  // and send them straight to their portal. Skip this when a specific journey or
  // authIndexValue is requested, since the user may be intentionally headed to a
  // different flow (e.g. password reset).
  const hasIntentionalJourney =
    event.url.searchParams.has('journey') || event.url.searchParams.has('authIndexValue');
  const rawTokenId = !hasIntentionalJourney
    ? getHttpCookie(event.cookies, AM_COOKIE_NAME)
    : undefined;
  const parsedTokenId = rawTokenId ? tokenIdSchema.safeParse(rawTokenId) : undefined;
  const tokenId = parsedTokenId?.success ? parsedTokenId.data : undefined;
  if (tokenId) {
    try {
      const realm = resolveRequestedRealm(event.url, env.FR_REALM_PATH);

      // Validate the session is live before acting on it.
      const session = await getUserRolesFromSession(tokenId, realm);
      if (session.userId === null || session.unreachable) {
        throw new Error('Session invalid or expired');
      }

      const amOrigin = new URL(AM_DOMAIN_PATH).origin;

      // If goto targets AM's OAuth authorize endpoint, let AM validate it
      // (validateGoto) and only follow the URL AM validates, so the SPA's
      // iframe PKCE mechanism completes without redirecting on an app-side
      // trust decision.
      const goto = event.url.searchParams.get('goto');
      if (goto) {
        const gotoUrl = new URL(goto, amOrigin);
        if (isOAuthAuthorizePath(gotoUrl.href)) {
          const validatedUrl = await validateGoto(tokenId, gotoUrl.href, realm);
          // validateGoto echoes a trusted goto back unchanged; any other value
          // (e.g. a substituted default success URL) means AM did not trust the
          // goto, so fall through to the role redirect instead of sending the
          // browser to a URL AM did not bless for this request.
          if (validatedUrl === gotoUrl.href) {
            throw redirect(303, validatedUrl);
          }
          if (validatedUrl !== null) {
            log.warn('[redirect] AM did not trust goto, using role redirect', {
              goto: describeRedirectTarget(gotoUrl.href),
              realm,
            });
          }
        }
      }

      throw redirect(303, buildRoleUrl(amOrigin, session.roles, realm));
    } catch (err) {
      // Only re-throw SvelteKit redirects; ignore AM errors (expired/invalid session)
      if (isRedirect(err)) throw err;
    }
  }

  const userLocale = event.request.headers.get('accept-language') || 'en-US';
  const locale = getLocale(userLocale, '/');
  const [country, lang] = locale.split('/');

  let localeContent: { default: z.infer<typeof stringsSchema> };

  try {
    localeContent = await import(`$internal/locales/${country}/${lang}/index.json`);
  } catch (err) {
    console.error(`User locale content for ${userLocale} was not found.`);

    // TODO: Reevaluate use of JS versus JSON without breaking type generation for lib
    // eslint-disable-next-line
    // @ts-ignore
    localeContent = await import(`$internal/locales/us/en/index.json`);
  }

  const redirectParams = storeRedirectParams(event);

  return {
    content: localeContent.default,
    redirectParams,
  };
};

export const actions = {
  default: async (event: RequestEvent) => {
    const formData = await event.request.formData();
    const cookie = readAndClearRedirectCookie(event);
    const redirectContext = await createRedirectContext(formData, cookie);
    const url = resolveRedirect(redirectContext);
    redirect(303, url);
  },
};
