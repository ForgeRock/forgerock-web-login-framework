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
import { getComponentBundleImportMap } from '$server/custom-components/import-map.config';
import { componentConfigDir, SettingsLive } from '$server/custom-components/settings';
import { fetchIdmTheme } from '$server/idm-theme.effects';
import { resolveRealm } from '$server/realm/realm.effects';

import type { LayoutServerLoad } from './$types';

/** Services for the manifest read, matching the manifest endpoint's composition. */
const ManifestLive = Layer.mergeAll(NodeFileSystem.layer, Path.layer, SettingsLive);

export const load: LayoutServerLoad = async ({ url }) => {
  const amUrl = env.FR_AM_URL;
  const configuredWellknownUrl = env.FR_AM_WELLKNOWN_URL;
  const idmBaseUrl = env.FR_IDM_URL ?? amUrl;

  if (!amUrl || !configuredWellknownUrl) {
    throw error(
      500,
      'Login App is not configured. Ensure the required environment variables FR_AM_URL, FR_AM_COOKIE_NAME, FR_REALM_PATH, and FR_AM_WELLKNOWN_URL are set before starting the app.',
    );
  }

  try {
    new URL(amUrl);
  } catch {
    throw error(500, 'Login App is not configured: FR_AM_URL must be an absolute URL.');
  }

  const realmResolution = await resolveRealm(url, {
    amUrl,
    configuredRealmPath: env.FR_REALM_PATH,
    configuredWellknownUrl,
  });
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
  const customComponentsBundleUrl = await Effect.runPromise(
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
        componentsBundle: string;
      };
      return manifest.componentsBundle;
    }).pipe(
      Effect.provide(ManifestLive),
      Effect.orElseSucceed(() => null),
    ),
  );

  return {
    amUrl,
    backgroundImageUrl,
    bundleImportMap: getComponentBundleImportMap(),
    customComponentsBundleUrl,
    idmTheme,
    themeCatalog,
    wellknown: realmResolution.wellknown,
    fallbackJourney: env.FR_AM_JOURNEY_LOGIN ?? null,
  };
};
