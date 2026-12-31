/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * */

import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { describe, expect, it } from 'vitest';

import { ssrCustomComponentGate } from '$internal/journey/_utilities/registry/ssr-custom-component-gate';
import { parseCustomComponentModule } from '$internal/journey/_utilities/registry/ssr-custom-component-gate.utilities';

import type { Plugin } from 'vite';

const loginAppRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const loginAppConfigPath = resolve(loginAppRoot, 'vite.config.ts');
const projectRoot = resolve(
  loginAppRoot,
  '../../lib/internal/journey/_utilities/registry/ssr-gate-fixtures',
);

const BUILD_TIMEOUT_MS = 120_000;
const WIDGET_DIST_PATTERN = /packages\/login-widget\/dist/;
const ROUTE_MODULE_SUFFIX = 'src/routes/(app)/+page.svelte';
const SCRIPT_TAG = '<script lang="ts">';
// Loader entries are imported and called by the route, not rendered as a component.
const LOADER_ENTRIES = ['entry-guarded.ts', 'entry-unguarded.ts'];

function fixtureImportPlugin(entryFile: string, entryPath: string): Plugin {
  const loaderEntry = LOADER_ENTRIES.includes(entryFile);
  const importPath = JSON.stringify(entryPath);
  const importStatement = loaderEntry
    ? `import { loadComponent } from ${importPath};\nvoid loadComponent();`
    : `import FixtureComponent from ${importPath};`;

  return {
    name: 'ssr-gate-fixture-import',
    enforce: 'pre',
    async load(id) {
      if (!id.endsWith(ROUTE_MODULE_SUFFIX)) {
        return null;
      }

      const code = await readFile(id, 'utf8');
      if (!code.includes(SCRIPT_TAG)) {
        this.error(`Expected a TypeScript instance script in ${ROUTE_MODULE_SUFFIX}`);
      }

      const transformedCode = code.replace(SCRIPT_TAG, `${SCRIPT_TAG}\n${importStatement}`);
      return loaderEntry
        ? transformedCode
        : `${transformedCode}\n<svelte:component this={FixtureComponent} />`;
    },
  };
}

async function buildFixture(entryFile: string) {
  const entryPath = resolve(projectRoot, entryFile);
  return build({
    build: {
      ssr: true,
      write: false,
      // The e2e routes import the widget's built dist, which unit-test CI does not build.
      // Keeping it external leaves the gate's view of custom modules unchanged.
      rollupOptions: { external: [WIDGET_DIST_PATTERN] },
    },
    configFile: loginAppConfigPath,
    envFile: false,
    logLevel: 'silent',
    plugins: [fixtureImportPlugin(entryFile, entryPath), ssrCustomComponentGate({ projectRoot })],
    root: loginAppRoot,
  });
}

async function buildFixtureFailure(entryFile: string): Promise<Error> {
  const failure = await buildFixture(entryFile).then(
    () => null,
    (cause: unknown) => cause,
  );
  if (!(failure instanceof Error)) {
    throw new Error('Expected the SSR build to reject the violating fixture');
  }
  return failure;
}

describe('parseCustomComponentModule', () => {
  it('classifies delivered component modules and ignores support files', () => {
    expect(
      parseCustomComponentModule(
        projectRoot,
        resolve(projectRoot, 'custom/components/stages/example/welcome.svelte'),
      ),
    ).toEqual({
      relativePath: 'custom/components/stages/example/welcome.svelte',
      type: 'stage',
    });
    expect(
      parseCustomComponentModule(
        projectRoot,
        resolve(projectRoot, 'custom/components/layout/footer.svelte'),
      ),
    ).toEqual({ relativePath: 'custom/components/layout/footer.svelte', type: 'footer' });
    expect(
      parseCustomComponentModule(
        projectRoot,
        resolve(projectRoot, 'custom/components/demo/example.svelte'),
      ),
    ).toBeNull();
    expect(
      parseCustomComponentModule(
        projectRoot,
        resolve(projectRoot, 'custom/components/stages/example.story.svelte'),
      ),
    ).toBeNull();
    expect(
      parseCustomComponentModule(
        projectRoot,
        `${resolve(projectRoot, 'custom/components/stages/example.svelte')}?svelte&type=style`,
      ),
    ).toBeNull();
  });
});

describe('ssrCustomComponentGate', () => {
  it.each([
    {
      componentType: 'stage',
      entryFile: 'entry-stage.ts',
      relativePath: 'custom/components/stages/violating-stage.svelte',
    },
    {
      componentType: 'callback',
      entryFile: 'entry-callback.ts',
      relativePath: 'custom/components/callbacks/violating-callback.svelte',
    },
    {
      componentType: 'header',
      entryFile: 'entry-header.ts',
      relativePath: 'custom/components/layout/violating-header.svelte',
    },
    {
      componentType: 'footer',
      entryFile: 'entry-footer.ts',
      relativePath: 'custom/components/layout/violating-footer.svelte',
    },
  ])(
    'rejects an SSR build containing a $componentType',
    async ({ componentType, entryFile, relativePath }) => {
      const failure = await buildFixtureFailure(entryFile);

      expect(failure.message).toContain(
        `[ssr-custom-component-gate] ${componentType} "${relativePath}" is included in the server bundle.`,
      );
      expect(failure.message).toContain(`${entryFile} -> ${relativePath}`);
      expect(failure.message).toContain(
        'Custom components must load only when !import.meta.env.SSR. ' +
          'See custom/components/README.md#server-side-rendering.',
      );
    },
    BUILD_TIMEOUT_MS,
  );

  it(
    'rejects an unguarded dynamic import in the SSR build',
    { timeout: BUILD_TIMEOUT_MS },
    async () => {
      const failure = await buildFixtureFailure('entry-unguarded.ts');

      expect(failure.message).toContain(
        '[ssr-custom-component-gate] stage "custom/components/stages/violating-stage.svelte" is included in the server bundle.',
      );
      expect(failure.message).toContain(
        'entry-unguarded.ts -> custom/components/stages/violating-stage.svelte',
      );
    },
  );

  it(
    'allows a client-only dynamic import in the SSR build',
    { timeout: BUILD_TIMEOUT_MS },
    async () => {
      await expect(buildFixture('entry-guarded.ts')).resolves.toBeDefined();
    },
  );
});
