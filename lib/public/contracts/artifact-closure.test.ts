/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Closure test for the public artifact.
 *
 * The artifact is everything under `public/` except the generated
 * custom-component registry lane. It includes real callback rendering and
 * every dependency those renderers require. Every reachable built-in module
 * must remain under public/, with no public-to-internal edge.
 *
 * The generated registry is host code: populated entries import customer
 * components outside the artifact. It is excluded explicitly rather than
 * weakening the closure rule for built-in modules.
 */

const REPO_ROOT = resolve(__dirname, '../..');
const INTERNAL_ROOT = resolve(REPO_ROOT, 'internal');
const PUBLIC_ROOT = resolve(REPO_ROOT, 'public');
const ARTIFACT_ROOT = PUBLIC_ROOT;
const GENERATED_HOST_REGISTRY = resolve(
  PUBLIC_ROOT,
  'journey/_utilities/registry/custom-registry.ts',
);
const WORKSPACE_ROOT = resolve(REPO_ROOT, '..');

const REMOVED_MODULE_PATHS = [
  ['contracts', 'placeholders.ts'].join('/'),
  ['contracts', ['callback-mapper', 'stub.svelte'].join('-')].join('/'),
  ['contracts', ['callback-mapper', 'stub.test.ts'].join('-')].join('/'),
  ['contracts', ['preview', 'stubs.ts'].join('-')].join('/'),
  ['contracts', ['preview', 'stubs.test.ts'].join('-')].join('/'),
  ['compiler', ['placeholder', 'rewrite.utilities.ts'].join('-')].join('/'),
  ['compiler', ['placeholder', 'rewrite.utilities.test.ts'].join('-')].join('/'),
  ['runtime', ['runtime', 'bindings.ts'].join('-')].join('/'),
  ['runtime', ['runtime', 'bindings.test.ts'].join('-')].join('/'),
  ['runtime', ['override', 'fallback.utilities.ts'].join('-')].join('/'),
  ['runtime', ['override', 'fallback.utilities.test.ts'].join('-')].join('/'),
  ['placeholder', 'equivalence.test.ts'].join('-'),
  ['runtime', ['callback-mapper', 'binding.svelte'].join('-')].join('/'),
  'compiler',
  'runtime',
];

const REMOVED_REFERENCE_TOKENS = [
  ['contracts', 'placeholders'].join('/'),
  ['.', 'placeholders'].join('/'),
  ['@forgerock/shared-artifact', 'placeholders'].join('/'),
  ['callback-mapper', 'stub'].join('-'),
  ['preview', 'stubs'].join('-'),
  ['placeholder', 'rewrite'].join('-'),
  ['callback-mapper', 'binding'].join('-'),
  ['runtime', 'bindings'].join('-'),
  ['override', 'fallback'].join('-'),
  ['placeholder', 'equivalence'].join('-'),
  ['Placeholder', 'Callback'].join(''),
  ['CallbackMapper', 'Props'].join(''),
  ['CompiledPlaceholder', 'Contract'].join(''),
  ['Placeholder', 'Name'].join(''),
  ['PLACEHOLDER', 'NAMES'].join('_'),
  ['compiledPlaceholder', 'Contract'].join(''),
  ['isPlaceholder', 'Name'].join(''),
  ['previewStub', 'For'].join(''),
  ['Preview', 'Stub'].join(''),
  ['runtimeBinding', 'For'].join(''),
  ['resolveOverride', 'ForRender'].join(''),
  ['createPlaceholder', 'Rewriter'].join(''),
];

/** Alias map mirrored from the consumer configs' paths. */
const ALIAS_MAP: Record<string, string> = {
  $internal: INTERNAL_ROOT,
  $components: resolve(INTERNAL_ROOT, 'components'),
  $journey: resolve(INTERNAL_ROOT, 'journey'),
  $locales: resolve(PUBLIC_ROOT, 'locales'),
  $public: PUBLIC_ROOT,
};

/**
 * Internal modules the artifact may reach. The artifact is physically
 * self-contained, with contracts, real callback rendering, UI components,
 * stores, and the i18n chain under public/. Deliberate empty
 * list: a new internal reach means editing this list, which makes the change
 * reviewed. Story and test files are excluded from the runtime sweep as
 * repo-internal; they must not become a route for internal reaches to return.
 */
const ARTIFACT_INTERNAL_FILE_ALLOWLIST: string[] = [];

/** npm specifiers allowed inside the artifact's runtime graph. */
const ARTIFACT_NPM_ALLOWLIST = [
  '@forgerock/journey-client',
  '@forgerock/protect',
  'qrcode',
  'svelte',
  'svelte/store',
  'svelte/elements',
  'xss',
  'zod',
];

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

/**
 * Runtime-only specifiers: excludes the `} from '...'` tail of multi-line
 * `export type { ... }` / `import type` statements (no runtime edge).
 */
function runtimeSpecifiersOf(text: string): string[] {
  const clean = stripComments(text);
  return [...clean.matchAll(RUNTIME_EDGE_RE), ...clean.matchAll(DYNAMIC_IMPORT_RE)].map(
    (match) => match[1],
  );
}

const RUNTIME_EDGE_RE =
  /(?:^|\n)\s*(?:import|export)\s+(?!type\s)(?:[\w*\s{},$]+?\s+from\s+)?['"]([^'"]+)['"]/g;
const DYNAMIC_IMPORT_RE = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

function resolveSpecifier(spec: string, fromFile: string): string | null {
  if (spec.startsWith('.')) {
    const base = resolve(fromFile, '..', spec);
    const candidates = [base, `${base}.ts`, `${base}.svelte`, resolve(base, 'index.ts')];
    return candidates.find((candidate) => exists(candidate)) ?? null;
  }
  for (const [alias, target] of Object.entries(ALIAS_MAP)) {
    if (spec === alias) {
      return target;
    }
    if (spec.startsWith(`${alias}/`)) {
      const targetPath = resolve(target, spec.slice(alias.length + 1));
      const candidates = [
        targetPath,
        `${targetPath}.ts`,
        `${targetPath}.svelte`,
        resolve(targetPath, 'index.ts'),
      ];
      return candidates.find((candidate) => exists(candidate)) ?? null;
    }
  }
  return null; // npm specifier
}

function exists(path: string): boolean {
  try {
    readFileSync(path, 'utf8');
    return true;
  } catch {
    return false;
  }
}

function pathExists(path: string): boolean {
  try {
    statSync(path);
    return true;
  } catch {
    return false;
  }
}

function trackedTextFiles(): string[] {
  return execFileSync('git', ['ls-files'], {
    cwd: WORKSPACE_ROOT,
    encoding: 'utf8',
  })
    .split('\n')
    .filter(
      (path) =>
        path !== '' &&
        /\.(?:cjs|css|html|js|json|md|mjs|svelte|ts|yaml|yml)$/.test(path) &&
        pathExists(resolve(WORKSPACE_ROOT, path)),
    );
}

/**
 * BFS from root files over alias + relative runtime specifiers. Returns
 * resolved absolute paths of every reached file.
 */
function runtimeClosure(rootFiles: string[]): Set<string> {
  const seen = new Set<string>();
  const queue = [...rootFiles];

  while (queue.length > 0) {
    const current = queue.shift() as string;
    if (!current || seen.has(current)) {
      continue;
    }
    seen.add(current);
    for (const specifier of runtimeSpecifiersOf(readFileSync(current, 'utf8'))) {
      const target = resolveSpecifier(specifier, current);
      if (target && target !== GENERATED_HOST_REGISTRY) {
        queue.push(target);
      }
    }
  }
  return seen;
}

/** Every source file under a directory, for closure seeds. */
function filesUnder(dir: string): string[] {
  const visited: string[] = [];
  const walk = (path: string): void => {
    for (const entry of readdirSafe(path)) {
      const full = resolve(path, entry);
      if (isDirectory(full)) {
        walk(full);
      } else if (
        /\.(ts|svelte)$/.test(full) &&
        !/\.test\.ts$/.test(full) &&
        !/\.stories\.(js|ts)$/.test(full) &&
        !/\.story\.svelte$/.test(full)
      ) {
        visited.push(full);
      }
    }
  };
  walk(dir);
  return visited;
}

function readdirSafe(path: string): string[] {
  try {
    return readdirSync(path);
  } catch {
    return [];
  }
}

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

/** Closure seeds: every built-in module under public/. */
function artifactSeedFiles(): string[] {
  return filesUnder(PUBLIC_ROOT).filter((file) => file !== GENERATED_HOST_REGISTRY);
}

describe('public artifact closure', () => {
  it('tracks dynamic runtime imports', () => {
    expect(runtimeSpecifiersOf("const qrModule = import('qrcode');")).toContain('qrcode');
  });

  it('uses internal/public architectural roots without legacy directories or aliases', () => {
    expect(isDirectory(INTERNAL_ROOT), 'lib/internal must exist').toBe(true);
    expect(isDirectory(PUBLIC_ROOT), 'lib/public must exist').toBe(true);
    expect(exists(resolve(PUBLIC_ROOT, 'contracts/index.ts'))).toBe(true);
    expect(isDirectory(resolve(REPO_ROOT, 'core')), 'lib/core must be renamed').toBe(false);
    expect(isDirectory(resolve(REPO_ROOT, 'shared')), 'lib/shared must be renamed').toBe(false);
    expect(ALIAS_MAP).not.toHaveProperty('$core');
    expect(ALIAS_MAP).not.toHaveProperty('$shared');
    expect(ALIAS_MAP.$internal).toBe(INTERNAL_ROOT);
    expect(ALIAS_MAP.$public).toBe(PUBLIC_ROOT);
  });

  it('hosts the real mapper and callback components under public/', () => {
    expect(exists(resolve(PUBLIC_ROOT, 'journey/_utilities/callback-mapper.svelte'))).toBe(true);
    expect(exists(resolve(PUBLIC_ROOT, 'journey/callback-mapper.svelte'))).toBe(true);
    expect(exists(resolve(PUBLIC_ROOT, 'journey/callbacks/username/name.svelte'))).toBe(true);
    expect(exists(resolve(INTERNAL_ROOT, 'journey/_utilities/callback-mapper.svelte'))).toBe(false);
    expect(exists(resolve(INTERNAL_ROOT, 'journey/callbacks/username/name.svelte'))).toBe(false);
  });

  it('hosts every authored stage and its local support modules under public/', () => {
    const stagePaths = [
      'email-suspend.svelte',
      'generic.svelte',
      'login.svelte',
      'one-time-password.svelte',
      'qr-code.svelte',
      'recovery-codes.svelte',
      'registration.svelte',
      'webauthn.svelte',
      '_effects/webauthn.effects.ts',
      '_utilities/back-to.svelte',
      '_utilities/stage.utilities.ts',
      '_utilities/step.utilities.ts',
      '_utilities/webauthn.utilities.ts',
    ];

    for (const path of stagePaths) {
      expect(exists(resolve(PUBLIC_ROOT, `journey/stages/${path}`)), `public ${path}`).toBe(true);
      expect(exists(resolve(INTERNAL_ROOT, `journey/stages/${path}`)), `internal ${path}`).toBe(
        false,
      );
    }
  });

  it('contains no retired callback placeholder modules or directories', () => {
    const remainingPaths = REMOVED_MODULE_PATHS.filter((path) =>
      pathExists(resolve(PUBLIC_ROOT, path)),
    );

    expect(remainingPaths, 'retired placeholder paths still exist').toEqual([]);
  });

  it('contains no retired callback placeholder references in tracked text files', () => {
    const violations = trackedTextFiles().flatMap((path) => {
      const text = readFileSync(resolve(WORKSPACE_ROOT, path), 'utf8');
      return REMOVED_REFERENCE_TOKENS.filter((token) => text.includes(token)).map(
        (token) => `${path}: ${token}`,
      );
    });
    const staleDocumentation = ['README.md', 'AGENTS.md', 'lib/public/README.md'].filter((path) =>
      /placeholder/i.test(readFileSync(resolve(WORKSPACE_ROOT, path), 'utf8')),
    );

    expect([...violations, ...staleDocumentation], 'retired placeholder references remain').toEqual(
      [],
    );
  });

  it('artifact entries contain no wildcard re-exports (contract parity rule)', () => {
    for (const entry of ['contracts/index.ts', 'components/primitives/index.ts'].filter((path) =>
      exists(resolve(ARTIFACT_ROOT, path)),
    )) {
      const text = readFileSync(resolve(ARTIFACT_ROOT, entry), 'utf8');
      expect(text.match(/export\s+\*\s+from/), `${entry} has export *`).toBeNull();
      expect(text.match(/export\s+\*\s+as/), `${entry} has export * as`).toBeNull();
    }
  });

  it('every artifact module stays out of internal/journey entirely (the D3 property)', () => {
    const closure = runtimeClosure(artifactSeedFiles());
    const journeyFiles = [...closure].filter((file) =>
      file.startsWith(resolve(INTERNAL_ROOT, 'journey')),
    );
    expect(
      journeyFiles,
      'artifact closure reaches journey internals; move required dependencies into public/',
    ).toEqual([]);
  });

  it('every artifact module lives in the artifact or the allowlisted internal set', () => {
    const closure = runtimeClosure(artifactSeedFiles());
    const offenders = [...closure].filter((file) => {
      if (file.startsWith(ARTIFACT_ROOT)) {
        return false;
      }
      return !ARTIFACT_INTERNAL_FILE_ALLOWLIST.some(
        (allowed) => file.startsWith(allowed) || file === allowed,
      );
    });
    expect(
      offenders,
      'artifact closure reaches outside the artifact and its allowlisted internal set — extend the allowlist deliberately if the artifact grows',
    ).toEqual([]);
  });

  it('artifact modules import only allowlisted npm specifiers or in-graph files', () => {
    const violations: string[] = [];
    for (const file of artifactSeedFiles()) {
      const specs = runtimeSpecifiersOf(readFileSync(file, 'utf8'));
      for (const spec of specs) {
        const allowlisted =
          ARTIFACT_NPM_ALLOWLIST.includes(spec) ||
          ARTIFACT_NPM_ALLOWLIST.some((allowed) => spec.startsWith(`${allowed}/`));
        if (!allowlisted && resolveSpecifier(spec, file) === null) {
          violations.push(`${file} -> ${spec}`);
        }
      }
    }
    expect(violations, 'artifact imports outside the npm/alias allowlist').toEqual([]);
  });

  it('public/ imports no internal aliases at all (the artifact is physically self-contained)', () => {
    const internalAliases = ['$internal', '$components', '$journey', '$locales'];
    const violations: string[] = [];
    for (const file of filesUnder(PUBLIC_ROOT)) {
      const text = stripComments(readFileSync(file, 'utf8'));
      const specs = [...text.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)].map(
        (match) => match[1],
      );
      for (const spec of specs) {
        if (internalAliases.some((alias) => spec === alias || spec.startsWith(`${alias}/`))) {
          violations.push(`${file} -> ${spec}`);
        }
      }
    }
    expect(
      violations,
      'public/ still imports internal aliases; the editor surface must live physically in public/',
    ).toEqual([]);
  });
});
