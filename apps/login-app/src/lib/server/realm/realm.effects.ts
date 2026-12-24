/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { z } from 'zod';

import { fetchAm } from '$server/sessions';
import {
  getCustomDomainConflict,
  isOriginInDefaultDomain,
  normalizeRealm,
  resolveOAuthRealmPath,
  resolveRequestedRealm,
} from './realm.utilities';

import type { RealmEnvironment, RealmResolution } from './realm.types';

let servedRealmCache: { readonly url: string; readonly realm: string } | undefined;

/**
 *   amUrl = "https://id.petrov.ca/am"  →  Promise<"alpha">
 *
 * The realm an origin serves is deployment-constant (it changes only when the
 * domain is re-registered in AM), so a successful probe is memoized per amUrl.
 * Failures and unparseable bodies return null uncached so an outage self-heals.
 */
export async function fetchServedRealm(amUrl: string): Promise<string | null> {
  if (servedRealmCache?.url === amUrl) return servedRealmCache.realm;

  const response = await fetchAm(`${amUrl.replace(/\/+$/, '')}/json/serverinfo/*`, {
    headers: { accept: 'application/json' },
  });
  if (response.kind !== 'response' || !response.ok) return null;

  try {
    const realm = normalizeRealm(
      z.object({ realm: z.string() }).parse(JSON.parse(response.body ?? '')).realm,
    );
    servedRealmCache = { url: amUrl, realm };
    return realm;
  } catch {
    return null;
  }
}

/**
 *   resolveRealm(requestedUrl '?realm=bravo', amUrl 'https://id.petrov.ca/am')
 *     → { kind: 'conflict', conflict }   (serverinfo answers '/alpha')
 *     → { kind: 'ok', journeyConfig }   (serverinfo answers '/')
 *
 * The conflict check runs before journey config resolution. A rejected arrival
 * never computes one. Base mode skips discovery and supplies an OIDC
 * well-known URL only when explicitly configured, using the same realm-selection
 * rules as discovery-only mode.
 */
export async function resolveRealm(
  requestedUrl: URL,
  env: RealmEnvironment,
): Promise<RealmResolution> {
  const requestedRealm = resolveRequestedRealm(requestedUrl, env.configuredRealmPath);
  const servedRealm = await fetchServedRealm(env.amUrl);

  const conflict = getCustomDomainConflict(requestedUrl, requestedRealm, servedRealm);
  if (conflict) return { kind: 'conflict', conflict };

  const requestedWellknown = new URL(
    `${env.amUrl.replace(/\/+$/, '')}${resolveOAuthRealmPath(
      requestedRealm,
    )}/.well-known/openid-configuration`,
  ).toString();
  const useRequestedWellknown =
    requestedRealm !== normalizeRealm(env.configuredRealmPath) &&
    isOriginInDefaultDomain(servedRealm);

  if (env.configuredBaseUrl !== undefined) {
    return {
      kind: 'ok',
      journeyConfig: {
        serverConfig: {
          baseUrl: env.configuredBaseUrl,
          ...(env.configuredWellknownUrl && {
            wellknown: useRequestedWellknown
              ? requestedWellknown
              : new URL(env.configuredWellknownUrl, requestedUrl.origin).toString(),
          }),
        },
        realmPath: requestedRealm,
      },
    };
  }

  const configuredWellknown = new URL(env.configuredWellknownUrl, requestedUrl.origin).toString();
  const wellknown = useRequestedWellknown ? requestedWellknown : configuredWellknown;

  return {
    kind: 'ok',
    journeyConfig: {
      serverConfig: { wellknown },
      realmPath: requestedRealm,
    },
  };
}
