/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { existsSync, statSync } from 'fs';
import { resolve } from 'path';

import { customRegistrySourcePath, customRegistrySpecifier } from './vite-shared';

/**
 * The bare specifier of the curated custom-component surface (the one entry
 * point customer source imports). Resolved by this plugin onto the generated
 * compiled-surface module in the package dist; every other consumer config
 * type (tsconfig paths, the Storybook alias) maps the same name. The name is
 * also special-cased in the customer import boundary (`custom-imports.ts`),
 * which allows exactly this specifier (and no other bare package) to stand
 * for the framework.
 */
const SURFACE_SPECIFIER = 'login-framework';

/** Options for {@link frameworkCoreDist}. */
interface FrameworkCoreDistOptions {
  /**
   * Absolute path to the `core/` package directory (consumers pass
   * `resolve('../../core')`). Used to locate the built trees and verify that
   * the mapped dist file exists.
   */
  packageDir: string;
}

// Structural subset of vite's Plugin type this plugin fills in. Declared
// locally so core/ doesn't import vite's types (same approach as the
// registry's customRegistry plugin).
interface DistResolverPlugin {
  name: string;
  enforce: 'pre';
  resolveId(source: string, importer: unknown, options?: { ssr?: boolean }): string | null;
}

/**
 * Vite plugin for consumers of the `framework-core` package (`core/`).
 *
 * Maps the source-tree aliases (`$core`, `$components`, `$journey`,
 * `$locales`) onto the package's BUILT output, so consumers import the
 * compiled modules instead of re-compiling the sources. Returns the
 * absolute dist path; both consumers (widget ESM and IIFE, login-app)
 * bundle the returned files into their own output.
 *
 * One alias is not a package alias: `$custom` (`$custom/<rest>`) resolves
 * onto the repo's customer sandbox `<repoRoot>/custom/components` with plain
 * alias semantics (no dist lookup, no existence check), so customer source
 * importing `$custom/...` builds identically in the published-widget, app
 * and Storybook builds.
 *
 * Two built trees exist, one per Svelte compile condition:
 *   - `dist/`     client compilation — browser bundles and client hydration
 *   - `dist-server/` SSR compilation — SvelteKit's server bundle picks these
 *     when the plugin sees an SSR resolution (`options.ssr`), so server
 *     rendering never executes client-only compiled templates (which touch
 *     `document` at module scope).
 *
 * Both trees mirror the source tree with three emitted-name differences that
 * this plugin reconciles:
 *   1. Compiled Svelte components: `foo.svelte` (source) is emitted as
 *      `foo.component.js` — vite-plugin-svelte re-compiles `*.svelte.js`
 *      as runes source in a consumer dev server, so the build renames them.
 *   2. JSON locale catalogs: `index.json` (source) is emitted as
 *      `index.json.js` (Rollup turns JSON imports into JS modules).
 *   3. TypeScript sources: `foo.ts` is emitted as `foo.js`.
 *
 * Sources with nothing built inside an existing tree (e.g. `$core/constants`,
 * excluded from the package build) resolve to `null`, so the consumer's own
 * alias or module resolution applies. When the tree itself is missing (the
 * package was never built), resolution throws with a `pnpm build:framework-core`
 * hint instead.
 *
 * One specifier is the exception: the custom registry import
 * (`customRegistrySpecifier`) resolves to the generated SOURCE file for both
 * trees, because the package builds leave it external and each consumer's
 * `customRegistry` plugin generates it. A missing file throws with a hint.
 *
 * The plugin never touches resolution of the package's own dependencies
 * (`svelte`, `@forgerock/*`, ...), which stay external to the package and
 * resolve from the consumer's install.
 */
export function frameworkCoreDist({ packageDir }: FrameworkCoreDistOptions): DistResolverPlugin {
  const distDir = resolve(packageDir, 'dist');
  const serverDistDir = resolve(packageDir, 'dist-server');
  const registrySource = resolve(packageDir, customRegistrySourcePath);
  // The customer sandbox is the sibling of the core package directory, so a
  // consumer passing `resolve('../../core')` resolves
  // `<repoRoot>/custom/components` here.
  const customRoot = resolve(packageDir, '../custom/components');

  const aliasRoots = [
    { prefix: '$core', subPath: '' },
    { prefix: '$components', subPath: 'components' },
    { prefix: '$journey', subPath: 'journey' },
    { prefix: '$locales', subPath: 'locales' },
  ];

  /**
   * True only for a regular file. A directory (e.g. `dist/components`)
   * must not resolve as a module: handing Rollup a directory path fails
   * opaquely, while returning null lets the consumer's own resolution (or
   * a clear bare-specifier error) apply.
   */
  const isFile = (absolute: string): boolean => {
    try {
      return statSync(absolute).isFile();
    } catch {
      return false;
    }
  };

  const emittedPath = (absolute: string): string | null => {
    // An explicit `.ts` specifier (e.g. `$core/foo.ts`) never resolves to a
    // `.ts` file and never falls back to source: the dist tree holds only
    // emitted JS, so a `.ts` path in dist is not an emitted artifact. It
    // maps onto the emitted `.js` twin when that exists, otherwise null.
    if (absolute.endsWith('.ts')) {
      const jsModule = `${absolute.slice(0, -'.ts'.length)}.js`;
      return isFile(jsModule) ? jsModule : null;
    }
    // Already points at an emitted file (e.g. `.js`).
    if (isFile(absolute)) {
      return absolute;
    }
    // Extensionless TS source: `foo` → `foo.js`.
    if (!/\.[jt]s$/.test(absolute) && !absolute.endsWith('.json')) {
      const jsModule = `${absolute}.js`;
      if (isFile(jsModule)) {
        return jsModule;
      }
    }
    // Compiled component: `foo.svelte` → `foo.component.js`.
    if (absolute.endsWith('.svelte')) {
      const component = absolute.replace(/\.svelte$/, '.component.js');
      if (isFile(component)) {
        return component;
      }
    }
    // JSON catalog: `index.json` → `index.json.js`.
    if (absolute.endsWith('.json')) {
      const jsonModule = `${absolute}.js`;
      if (isFile(jsonModule)) {
        return jsonModule;
      }
    }
    return null;
  };

  return {
    name: 'framework-core-dist-resolver',
    enforce: 'pre',
    resolveId(source: string, _importer: unknown, options?: { ssr?: boolean }) {
      if (source.startsWith('\0')) {
        return null;
      }

      // Consumer-owned: the consumer's `customRegistry` plugin generates this file.
      if (source === customRegistrySpecifier) {
        if (!existsSync(registrySource)) {
          throw new Error(
            `Custom component registry not found at ${registrySource}, needed to resolve "${source}". ` +
              'Add the customRegistry Vite plugin (core/journey/_utilities/registry/vite-plugin.ts) to this build; it generates the file at buildStart.',
          );
        }
        return registrySource;
      }

      // The curated custom-component surface: the bare specifier is the one
      // entry point customer source imports, resolved onto the
      // Rollup-emitted compiled module (`custom/components/login-framework/index.js`
      // in the package dist — the surface file is an extra entry of both
      // package builds, emitted under `preserveModules`). Bundling the
      // surface source instead miscompiles in SvelteKit builds: TypeScript
      // strips its template-only value re-exports (`Form is not defined` at
      // runtime; see the resolver's verbatimModuleSyntax notes in the repo
      // tsconfigs). The bare name is exact-match, so a specifier merely
      // sharing the prefix (`login-framework-extra`) or a subpath other than
      // the compiled surface (`login-framework/other`) is not the surface
      // and falls through. The `storybook` subpath has no dist mapping:
      // only stories, mocks and tests import it, and those resolve the
      // surface source.
      if (source === SURFACE_SPECIFIER) {
        const generated = resolve(
          options?.ssr ? serverDistDir : distDir,
          'custom/components/login-framework/index.js',
        );
        if (!existsSync(generated)) {
          throw new Error(
            `Compiled curated surface not found at ${generated}, needed to resolve "${source}". ` +
              'Run "pnpm build:framework-core" from the repository root.',
          );
        }
        return generated;
      }

      const match = aliasRoots.find(
        ({ prefix }) => source === prefix || source.startsWith(`${prefix}/`),
      );

      // The customer sandbox resolves from the repo's source tree (alias
      // semantics, like the consumer configs' `$custom` key): no dist lookup,
      // no existence check, and no dependency on a built framework-core.
      // Everything that is exactly `$custom` or starts `$custom/` maps here;
      // a specifier that merely shares the prefix (e.g. `$customary`) is not
      // this alias and falls through to the consumer's own resolution.
      if (source === '$custom' || source.startsWith('$custom/')) {
        const customRest = source.slice('$custom'.length).replace(/^\//, '');
        return customRest ? resolve(customRoot, customRest) : customRoot;
      }

      if (!match) {
        return null;
      }

      // SSR resolutions (SvelteKit server bundle, dev SSR) pick the
      // server-compiled tree; everything else the client one. The alias's
      // sub-path applies inside whichever tree is selected.
      const treeRoot = options?.ssr ? serverDistDir : distDir;

      // The tree itself is absent: the package was never built. Fail with the
      // fix instead of returning null, which surfaces as Vite's opaque
      // "Failed to resolve import" error.
      if (!existsSync(treeRoot)) {
        throw new Error(
          `framework-core build output not found at ${treeRoot}, needed to resolve "${source}". ` +
            'Run "pnpm build:framework-core" from the repository root.',
        );
      }
      const treePrefix = resolve(treeRoot, match.subPath);
      const rest = source.slice(match.prefix.length).replace(/^\//, '');
      const absolute = rest ? resolve(treePrefix, rest) : treePrefix;
      const emitted = emittedPath(absolute);

      // Nothing built at that path (e.g. `$core/constants`, excluded from
      // the package build, or a directory inside the dist tree): return
      // null so the consumer's own resolution (alias or bare-specifier
      // failure) applies.
      if (emitted === null) {
        return null;
      }

      // Return the resolved absolute dist path. Both consumers bundle the
      // returned files into their own output.
      return emitted;
    },
  };
}
