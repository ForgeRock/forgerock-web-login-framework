/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { mkdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { frameworkCoreDist } from './vite-plugin-dist';

/**
 * The plugin only checks file existence on the mapped dist paths, so the
 * resolver contract is tested against a sandbox fixture tree instead of the
 * real build output. This keeps the tests independent of whether `core/`
 * has been built (fresh checkouts, CI test jobs) while still exercising
 * the emitted-name reconciliation rules (.ts → .js, .svelte →
 * .component.js, .json → .json.js) against real files.
 */
const sandboxRoot = join(tmpdir(), 'framework-core-dist-fixture');

const distDir = join(sandboxRoot, 'dist');
const serverDistDir = join(sandboxRoot, 'dist-server');

/** Empty file paths that mirror the real build's emitted names. */
const fixtureFiles = [
  'dist/_utilities/i18n.utilities.js',
  'dist/components/primitives/text/text.component.js',
  'dist/locales/us/en/index.json.js',
  'dist/custom/components/login-framework/index.js',
  'dist-server/_utilities/i18n.utilities.js',
  'dist-server/components/primitives/text/text.component.js',
  'dist-server/custom/components/login-framework/index.js',
  'journey/_utilities/registry/custom-registry.ts',
];

beforeAll(() => {
  rmSync(sandboxRoot, { recursive: true, force: true });
  for (const relativePath of fixtureFiles) {
    const absolutePath = join(sandboxRoot, relativePath);
    mkdirSync(join(absolutePath, '..'), { recursive: true });
    writeFileSync(absolutePath, '');
  }
});

afterAll(() => {
  rmSync(sandboxRoot, { recursive: true, force: true });
});

const plugin = frameworkCoreDist({ packageDir: sandboxRoot });
const resolveId = (source: string) => plugin.resolveId(source, undefined);
const resolveIdSsr = (source: string) => plugin.resolveId(source, undefined, { ssr: true });

describe('frameworkCoreDist', () => {
  it('maps an extensionless TS module onto its dist JS file', () => {
    const resolved = resolveId('$core/_utilities/i18n.utilities');
    expect(resolved).toBe(resolve(distDir, '_utilities/i18n.utilities.js'));
  });

  it('maps a compiled Svelte component onto its .component.js dist file', () => {
    const resolved = resolveId('$components/primitives/text/text.svelte');
    expect(resolved).toBe(resolve(distDir, 'components/primitives/text/text.component.js'));
  });

  it('maps a JSON locale catalog onto its .json.js dist file', () => {
    const resolved = resolveId('$locales/us/en/index.json');
    expect(resolved).toBe(resolve(distDir, 'locales/us/en/index.json.js'));
  });

  it('returns null for a source module that is not part of the package build', () => {
    // `constants.ts` is excluded from the package build (SvelteKit-only
    // imports); the consumer must resolve it through its own alias.
    expect(resolveId('$core/constants')).toBeNull();
  });

  it('returns null for an alias pointing at a directory in dist', () => {
    // A directory (e.g. `dist/components`) exists on disk but is not a
    // module: resolving it would hand Rollup a directory path and fail
    // opaquely. The plugin must return null so the consumer's own
    // resolution (or a clear bare-specifier error) applies.
    mkdirSync(join(distDir, 'some-dir'), { recursive: true });
    expect(resolveId('$core/some-dir')).toBeNull();
  });

  it('resolves an explicit .ts specifier only when its emitted .js exists', () => {
    // A specifier that already ends in `.ts` (e.g. `$core/foo.ts`) must not
    // silently fall back to source: the fallback would compile the source
    // file a second time alongside the dist module (duplicate module
    // state). Without an emitted JS file it returns null; with one it maps
    // onto the emitted file.
    writeFileSync(join(distDir, 'typed-module.ts'), '');
    expect(resolveId('$core/typed-module.ts')).toBeNull();
    writeFileSync(join(distDir, 'typed-module.js'), '');
    expect(resolveId('$core/typed-module.ts')).toBe(resolve(distDir, 'typed-module.js'));
  });

  it('returns null for sources outside the package aliases', () => {
    expect(resolveId('./sibling.svelte')).toBeNull();
    expect(resolveId('$app-locales/us/en')).toBeNull();
  });

  describe('curated surface specifier', () => {
    // The bare `login-framework` specifier resolves onto the Rollup-emitted
    // compiled-surface module in dist (the surface is an extra entry of the
    // package build; the surface source re-exports the package's own
    // modules, which SvelteKit miscompiles when bundled from source). The
    // storybook subpath has no dist mapping: only exempt files (stories,
    // mocks, tests) import it, and those compile inside Storybook / Vitest
    // against the source surface.
    const surfaceModule = resolve(distDir, 'custom/components/login-framework/index.js');
    const serverSurfaceModule = resolve(
      serverDistDir,
      'custom/components/login-framework/index.js',
    );

    it('maps the bare specifier onto the generated dist module (client)', () => {
      expect(resolveId('login-framework')).toBe(surfaceModule);
    });

    it('maps the bare specifier onto the generated dist module (SSR)', () => {
      expect(resolveIdSsr('login-framework')).toBe(serverSurfaceModule);
    });

    it('requires the built tree (same missing-dist contract as the aliases)', () => {
      const unbuiltRoot = join(tmpdir(), 'framework-core-dist-unbuilt-surface');
      rmSync(unbuiltRoot, { recursive: true, force: true });
      const unbuiltPlugin = frameworkCoreDist({ packageDir: unbuiltRoot });
      expect(() => unbuiltPlugin.resolveId('login-framework', undefined)).toThrow(
        /pnpm build:framework-core/,
      );
    });

    it('returns null for the storybook subpath (no dist mapping, source-resolved)', () => {
      expect(resolveId('login-framework/storybook')).toBeNull();
    });

    it('does not treat a specifier that merely shares the prefix as the surface', () => {
      expect(resolveId('login-framework-extra')).toBeNull();
      expect(resolveId('login-framework/other')).toBeNull();
    });
  });

  describe('missing build output', () => {
    const unbuiltRoot = join(tmpdir(), 'framework-core-dist-unbuilt');
    const unbuiltPlugin = frameworkCoreDist({ packageDir: unbuiltRoot });

    // Only the client tree exists, so SSR resolutions find no server tree.
    const clientOnlyRoot = join(tmpdir(), 'framework-core-dist-client-only');
    const clientOnlyPlugin = frameworkCoreDist({ packageDir: clientOnlyRoot });

    beforeAll(() => {
      rmSync(unbuiltRoot, { recursive: true, force: true });
      rmSync(clientOnlyRoot, { recursive: true, force: true });
      mkdirSync(join(clientOnlyRoot, 'dist'), { recursive: true });
    });

    afterAll(() => {
      rmSync(unbuiltRoot, { recursive: true, force: true });
      rmSync(clientOnlyRoot, { recursive: true, force: true });
    });

    it.each([
      '$core/style.store',
      '$components/primitives/text/text.svelte',
      '$journey/journey.store',
      '$locales/us/en/index.json',
      '$core',
    ])(
      'tells the user to run pnpm build:framework-core when %s is imported and dist is absent',
      (source) => {
        expect(() => unbuiltPlugin.resolveId(source, undefined)).toThrow(
          /pnpm build:framework-core/,
        );
        expect(() => unbuiltPlugin.resolveId(source, undefined)).toThrow(
          new RegExp(source.replace(/[$.]/g, '\\$&')),
        );
      },
    );

    it('names the missing tree in the message', () => {
      expect(() => unbuiltPlugin.resolveId('$core/style.store', undefined)).toThrow(
        resolve(unbuiltRoot, 'dist'),
      );
    });

    it('requires dist-server for SSR resolutions', () => {
      expect(() => unbuiltPlugin.resolveId('$core/style.store', undefined, { ssr: true })).toThrow(
        resolve(unbuiltRoot, 'dist-server'),
      );
      expect(() =>
        clientOnlyPlugin.resolveId('$core/style.store', undefined, { ssr: true }),
      ).toThrow(/pnpm build:framework-core/);
    });

    it('does not throw for the client tree when only dist-server is missing', () => {
      expect(clientOnlyPlugin.resolveId('$core/constants', undefined)).toBeNull();
    });

    it('does not throw for sources outside the package aliases', () => {
      expect(unbuiltPlugin.resolveId('./sibling.svelte', undefined)).toBeNull();
      expect(unbuiltPlugin.resolveId('svelte/store', undefined)).toBeNull();
      expect(unbuiltPlugin.resolveId('\0virtual:module', undefined)).toBeNull();
    });

    it('resolves the custom alias without requiring the package build', () => {
      // Customer components live in the repo's source tree, not the package
      // dist: resolving $custom must never depend on a built framework-core.
      const unbuiltDir = join(tmpdir(), 'framework-core-dist-unbuilt');
      const unbuiltCustomPlugin = frameworkCoreDist({ packageDir: unbuiltDir });
      expect(unbuiltCustomPlugin.resolveId('$custom/stages/demo/demo.svelte', undefined)).toBe(
        resolve(unbuiltDir, '../custom/components/stages/demo/demo.svelte'),
      );
    });
  });

  describe('SSR resolution', () => {
    it('maps a compiled Svelte component onto the server dist file', () => {
      const resolved = resolveIdSsr('$components/primitives/text/text.svelte');
      expect(resolved).toBe(resolve(serverDistDir, 'components/primitives/text/text.component.js'));
    });

    it('maps a plain TS module onto the server dist file', () => {
      const resolved = resolveIdSsr('$core/_utilities/i18n.utilities');
      expect(resolved).toBe(resolve(serverDistDir, '_utilities/i18n.utilities.js'));
    });

    it('returns null for a source module that is not part of the package build', () => {
      expect(resolveIdSsr('$core/constants')).toBeNull();
    });
  });

  describe('custom registry specifier', () => {
    const registrySpecifier = '$journey/_utilities/registry/custom-registry';
    const registrySource = resolve(sandboxRoot, 'journey/_utilities/registry/custom-registry.ts');

    // Neither tree exists and no registry file was generated.
    const registryMissingRoot = join(tmpdir(), 'framework-core-dist-registry-missing');
    const registryMissingPlugin = frameworkCoreDist({ packageDir: registryMissingRoot });

    beforeAll(() => {
      rmSync(registryMissingRoot, { recursive: true, force: true });
    });

    it('maps the registry specifier onto the source file for client resolutions', () => {
      expect(resolveId(registrySpecifier)).toBe(registrySource);
    });

    it('maps the registry specifier onto the source file for SSR resolutions', () => {
      expect(resolveIdSsr(registrySpecifier)).toBe(registrySource);
    });

    it('resolves the registry from source even when the built trees are absent', () => {
      const sourceOnlyRoot = join(tmpdir(), 'framework-core-dist-source-only');
      const registryFile = join(sourceOnlyRoot, 'journey/_utilities/registry/custom-registry.ts');
      rmSync(sourceOnlyRoot, { recursive: true, force: true });
      mkdirSync(join(registryFile, '..'), { recursive: true });
      writeFileSync(registryFile, '');
      const sourceOnlyPlugin = frameworkCoreDist({ packageDir: sourceOnlyRoot });
      try {
        expect(sourceOnlyPlugin.resolveId(registrySpecifier, undefined)).toBe(
          resolve(sourceOnlyRoot, 'journey/_utilities/registry/custom-registry.ts'),
        );
        expect(sourceOnlyPlugin.resolveId(registrySpecifier, undefined, { ssr: true })).toBe(
          resolve(sourceOnlyRoot, 'journey/_utilities/registry/custom-registry.ts'),
        );
      } finally {
        rmSync(sourceOnlyRoot, { recursive: true, force: true });
      }
    });

    it.each([
      ['client', undefined],
      ['SSR', { ssr: true }],
    ])('names the customRegistry plugin when the file is absent (%s)', (_label, options) => {
      expect(() => registryMissingPlugin.resolveId(registrySpecifier, undefined, options)).toThrow(
        /customRegistry/,
      );
      expect(() => registryMissingPlugin.resolveId(registrySpecifier, undefined, options)).toThrow(
        resolve(registryMissingRoot, 'journey/_utilities/registry/custom-registry.ts'),
      );
      expect(() =>
        registryMissingPlugin.resolveId(registrySpecifier, undefined, options),
      ).not.toThrow(/pnpm build:framework-core/);
    });

    it('does not treat a specifier that merely shares the registry prefix as the registry', () => {
      expect(resolveId('$journey/_utilities/registry/custom-registry-extra')).toBeNull();
    });

    it('keeps mapping every other alias onto dist', () => {
      expect(resolveId('$core/_utilities/i18n.utilities')).toBe(
        resolve(distDir, '_utilities/i18n.utilities.js'),
      );
    });
  });

  describe('custom alias', () => {
    // The plugin receives packageDir (`<repoRoot>/core` in every consumer);
    // the customer sandbox is the sibling `custom/components` directory.
    const customRoot = resolve(sandboxRoot, '../custom/components');

    beforeAll(() => {
      mkdirSync(join(customRoot, 'components/stages/demo'), { recursive: true });
      writeFileSync(join(customRoot, 'components/stages/demo/demo.svelte'), '');
    });

    afterAll(() => {
      rmSync(resolve(sandboxRoot, '../custom'), { recursive: true, force: true });
    });

    it('resolves a $custom/<rest> specifier onto the source tree', () => {
      expect(resolveId('$custom/components/stages/demo/demo.svelte')).toBe(
        resolve(customRoot, 'components/stages/demo/demo.svelte'),
      );
    });

    it('resolves the bare $custom specifier onto the custom root directory', () => {
      // Alias semantics: the bare alias maps to the directory itself. No
      // existence check applies (a directory is not a module); the consumer's
      // own resolution (index lookup or a clear error) handles the rest.
      expect(resolveId('$custom')).toBe(customRoot);
    });

    it('resolves $custom without touching the package build output', () => {
      // Customer source resolves from the repo tree even when no dist exists:
      // alias semantics, no dist lookup, no build hint.
      const customOnlyRoot = join(tmpdir(), 'framework-core-dist-custom-only');
      const customOnlyPlugin = frameworkCoreDist({ packageDir: customOnlyRoot });
      try {
        expect(customOnlyPlugin.resolveId('$custom/components/demo/demo.svelte', undefined)).toBe(
          resolve(customOnlyRoot, '../custom/components/components/demo/demo.svelte'),
        );
      } finally {
        rmSync(resolve(customOnlyRoot, '../custom'), { recursive: true, force: true });
      }
    });

    it('does not treat a specifier that merely shares the prefix as $custom', () => {
      // `$customary/...` starts with "$custom" but is a different specifier:
      // the boundary check must not catch it and the plugin must not map it.
      expect(resolveId('$customary/thing')).toBeNull();
    });

    it('returns null for $custom paths like the other aliases when unmatched forms appear', () => {
      // `$custom/` with a trailing slash and no rest: normalized to the bare
      // alias, which resolves to the directory.
      expect(resolveId('$custom/')).toBe(customRoot);
    });
  });
});
