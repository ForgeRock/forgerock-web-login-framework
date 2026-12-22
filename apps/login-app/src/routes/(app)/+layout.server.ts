/**
 *
 * Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { FileSystem, Path } from '@effect/platform';
import { NodeFileSystem } from '@effect/platform-node';
import { error } from '@sveltejs/kit';
import { Effect, Layer } from 'effect';

import { env } from '$env/dynamic/private';
import { getBundleManifest } from '$server/custom-components/api/api';
import { getImportMap } from '$server/custom-components/import-map.config';
import { componentConfigDir, SettingsLive } from '$server/custom-components/settings';
import { fetchIdmTheme } from '$server/idm-theme.effects';
import { resolveRealm } from '$server/realm/realm.effects';

import type { LayoutServerLoad } from './$types';

/** Services for the manifest read, matching the manifest endpoint's composition. */
const ManifestLive = Layer.mergeAll(NodeFileSystem.layer, Path.layer, SettingsLive);

function parseAbsoluteUrl(rawUrl: string, variableName: string): URL {
  try {
    return new URL(rawUrl);
  } catch {
    throw error(500, `Login App is not configured: ${variableName} must be an absolute URL.`);
  }
}

function parseAbsoluteHttpUrl(rawUrl: string, variableName: string): URL {
  const parsedUrl = parseAbsoluteUrl(rawUrl, variableName);
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw error(
      500,
      `Login App is not configured: ${variableName} must be an absolute HTTP(S) URL.`,
    );
  }
  return parsedUrl;
}

export const load: LayoutServerLoad = async ({ url }) => {
  const rawAmUrl = env.FR_AM_URL;
  const rawBaseUrl = env.FR_AM_BASE_URL;
  const configuredWellknownUrl = env.FR_AM_WELLKNOWN_URL;

  if (!rawAmUrl || (!rawBaseUrl && !configuredWellknownUrl)) {
    throw error(
      500,
      'Login App is not configured. Ensure the required environment variables FR_AM_URL, FR_AM_COOKIE_NAME, FR_REALM_PATH, and either FR_AM_BASE_URL or FR_AM_WELLKNOWN_URL are set before starting the app.',
    );
  }

  const amUrl = parseAbsoluteUrl(rawAmUrl, 'FR_AM_URL').toString();
  const configuredBaseUrl = rawBaseUrl
    ? parseAbsoluteHttpUrl(rawBaseUrl, 'FR_AM_BASE_URL').toString()
    : undefined;
  const idmBaseUrl = env.FR_IDM_URL ?? amUrl;

  const realmResolution = await resolveRealm(
    url,
    configuredBaseUrl
      ? {
          amUrl,
          configuredRealmPath: env.FR_REALM_PATH,
          configuredBaseUrl,
          configuredWellknownUrl,
        }
      : {
          amUrl,
          configuredRealmPath: env.FR_REALM_PATH,
          configuredWellknownUrl,
        },
  );
  if (realmResolution.kind === 'conflict') throw error(404, realmResolution.conflict);

  const journeyName = url.searchParams.get('journey') ?? env.FR_AM_JOURNEY_LOGIN ?? null;
  const {
    theme: idmTheme,
    themeCatalog,
    backgroundImageUrl,
  } = idmBaseUrl
    ? await fetchIdmTheme(idmBaseUrl, realmResolution.requestedRealm, journeyName)
    : { theme: undefined, themeCatalog: {}, backgroundImageUrl: undefined };

  // The bundle URL resolves server-side through the manifest contract; null
  // (nothing published or unreadable) leaves the client on core components.
  const customBundleUrl = await Effect.runPromise(
    Effect.gen(function* () {
      const configDir = yield* componentConfigDir;
      const fileSystem = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const response = yield* getBundleManifest(configDir, fileSystem, path);
      // 200 carries the pointer JSON; any other status is "nothing to import".
      if (response.status !== 200) {
        return null;
      }
      const manifest = (yield* Effect.promise(() => response.json())) as {
        customBundleUrl: string;
      };
      return manifest.customBundleUrl;
    }).pipe(
      Effect.provide(ManifestLive),
      Effect.orElseSucceed(() => null),
    ),
  );

  return {
    amUrl,
    backgroundImageUrl,
    importMap: getImportMap(),
    customBundleUrl,
    idmTheme,
    themeCatalog,
    serverConfig: realmResolution.serverConfig,
    realmPath: realmResolution.requestedRealm,
    fallbackJourney: env.FR_AM_JOURNEY_LOGIN ?? null,
  };
};
