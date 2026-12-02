/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Closure test for the shared artifact.
 *
 * `shared/contracts/` is the artifact: prop contracts, the closed placeholder
 * set, and the direction-clean primitives re-exports. The artifact is the
 * small, versioned, hostable module — it must never reach journey internals:
 * a placeholder declares what a component may use, and the runtime binds the
 * real implementations, so the mapper itself stays out of the artifact.
 *
 * These assertions make every artifact change a loud, reviewed event. Rather
 * than diffing against a pinned manifest file, the closure is bounded
 * structurally: every module reachable from the artifact must live in the
 * artifact or in the allowlisted core set, and `core/journey/` must stay out
 * of the artifact's graph entirely.
 *
 * The runtime lane (`shared/runtime/`) is the one sanctioned journey
 * touchpoint — it stands in for the host's module graph and is not part of
 * the artifact. Its reach is bounded in its own describe block.
 */

const REPO_ROOT = resolve(__dirname, '../..');
const CORE_ROOT = resolve(REPO_ROOT, 'core');
const SHARED_ROOT = resolve(REPO_ROOT, 'shared');
const ARTIFACT_ROOT = resolve(SHARED_ROOT, 'contracts');

/** Alias map mirrored from core/tsconfig.json paths. */
const ALIAS_MAP: Record<string, string> = {
  $core: CORE_ROOT,
  $components: resolve(CORE_ROOT, 'components'),
  $journey: resolve(CORE_ROOT, 'journey'),
  $locales: resolve(CORE_ROOT, 'locales'),
  $shared: SHARED_ROOT,
};

/**
 * Core modules the artifact may reach. The primitives pull two store-side
 * modules through their helpers: i18n interpolation reads the locale store
 * (and its fallback catalog JSON), and shared core interfaces carry the Maybe
 * type used by primitive props. Deliberate list: a new core reach means
 * editing this list, which makes the change reviewed.
 */
const ARTIFACT_CORE_FILE_ALLOWLIST = [
  resolve(CORE_ROOT, 'components'),
  resolve(CORE_ROOT, '_utilities'),
  resolve(CORE_ROOT, 'locale.store.ts'),
  resolve(CORE_ROOT, 'locales/us/en/index.json'),
  resolve(CORE_ROOT, 'interfaces.ts'),
];

/** npm specifiers allowed inside the artifact's runtime graph. */
const ARTIFACT_NPM_ALLOWLIST = ['svelte', 'svelte/store', 'svelte/elements', 'xss', 'zod'];

/**
 * npm specifiers allowed inside the runtime lane: journey-client TYPES only —
 * the mapper adapter reads the wire callback shapes without adding a runtime
 * dependency on the journey client.
 */
const RUNTIME_NPM_ALLOWLIST = ['@forgerock/journey-client/types'];

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

/**
 * Runtime-only specifiers: excludes the `} from '...'` tail of multi-line
 * `export type { ... }` / `import type` statements (no runtime edge).
 */
function runtimeSpecifiersOf(text: string): string[] {
  const clean = stripComments(text);
  return [...clean.matchAll(RUNTIME_EDGE_RE)].map((match) => match[1]);
}

const RUNTIME_EDGE_RE =
  /(?:^|\n)\s*(?:import|export)\s+(?!type\s)(?:[\w*\s{},$]+?\s+from\s+)?['"]([^'"]+)['"]/g;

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

/**
 * BFS from root files over alias + relative runtime specifiers. Returns
 * resolved absolute paths of every reached file.
 */
function runtimeClosure(rootFiles: string[]): Set<string> {
  const seen = new Set<string>();
  const queue = [...rootFiles];
  const edgeRe = /(?:^|\n)\s*(?:import|export)\s+(?!type\s)[^'"]*?from\s+['"]([^'"]+)['"]/g;

  while (queue.length > 0) {
    const current = queue.shift() as string;
    if (!current || seen.has(current)) {
      continue;
    }
    seen.add(current);
    const text = readFileSync(current, 'utf8');
    for (const match of text.matchAll(edgeRe)) {
      const target = resolveSpecifier(match[1], current);
      if (target) {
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
      } else if (/\.(ts|svelte)$/.test(full) && !/\.test\.ts$/.test(full)) {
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

/** Recreate the closure BFS but seeded from one root directory. */
function closureFrom(root: string): Set<string> {
  return runtimeClosure(filesUnder(root));
}

describe('shared artifact closure', () => {
  it('artifact entry contains no wildcard re-exports (contract parity rule)', () => {
    const text = readFileSync(resolve(ARTIFACT_ROOT, 'index.ts'), 'utf8');
    expect(text.match(/export\s+\*\s+from/), 'artifact entry has export *').toBeNull();
    expect(text.match(/export\s+\*\s+as/), 'artifact entry has export * as').toBeNull();
  });

  it('every artifact module stays out of core/journey entirely (the D3 property)', () => {
    const closure = closureFrom(ARTIFACT_ROOT);
    const journeyFiles = [...closure].filter((file) =>
      file.startsWith(resolve(CORE_ROOT, 'journey')),
    );
    expect(
      journeyFiles,
      'artifact closure reaches journey internals — the placeholder must not drag the mapper in',
    ).toEqual([]);
  });

  it('every artifact module lives in the artifact or the allowlisted core set', () => {
    const closure = closureFrom(ARTIFACT_ROOT);
    const offenders = [...closure].filter((file) => {
      if (file.startsWith(ARTIFACT_ROOT)) {
        return false;
      }
      return !ARTIFACT_CORE_FILE_ALLOWLIST.some(
        (allowed) => file.startsWith(allowed) || file === allowed,
      );
    });
    expect(
      offenders,
      'artifact closure reaches outside the artifact and its allowlisted core set — extend the allowlist deliberately if the artifact grows',
    ).toEqual([]);
  });

  it('artifact modules import only allowlisted npm specifiers or in-graph files', () => {
    const violations: string[] = [];
    for (const file of filesUnder(ARTIFACT_ROOT)) {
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

  it('no file in the artifact closure imports shared/runtime or shared/compiler (dependency direction)', () => {
    const closure = closureFrom(ARTIFACT_ROOT);
    const offenders = [...closure].filter(
      (file) =>
        file.startsWith(resolve(SHARED_ROOT, 'runtime')) ||
        file.startsWith(resolve(SHARED_ROOT, 'compiler')),
    );
    expect(
      offenders,
      'artifact reaches the runtime/compiler lanes — the lanes depend on the artifact, never the reverse',
    ).toEqual([]);
  });
});

describe('runtime lane closure (the one sanctioned journey touchpoint)', () => {
  it('runtime lane imports core/journey ONLY via the declared callback-mapper binding', () => {
    const sanctioned = resolve(SHARED_ROOT, 'runtime/callback-mapper-binding.svelte');
    const violations: string[] = [];
    for (const file of filesUnder(resolve(SHARED_ROOT, 'runtime'))) {
      if (file === sanctioned) {
        continue;
      }
      const specs = runtimeSpecifiersOf(readFileSync(file, 'utf8'));
      for (const spec of specs) {
        const target = resolveSpecifier(spec, file);
        if (target?.startsWith(resolve(CORE_ROOT, 'journey'))) {
          violations.push(`${file} -> ${spec}`);
        }
      }
    }
    expect(violations, 'runtime files outside the binding reach journey internals').toEqual([]);
  });

  it('runtime lane npm imports are journey-client types only', () => {
    const violations: string[] = [];
    for (const file of filesUnder(resolve(SHARED_ROOT, 'runtime'))) {
      const specs = runtimeSpecifiersOf(readFileSync(file, 'utf8'));
      for (const spec of specs) {
        const allowlisted = RUNTIME_NPM_ALLOWLIST.includes(spec) || spec.startsWith('svelte');
        if (!allowlisted && resolveSpecifier(spec, file) === null) {
          violations.push(`${file} -> ${spec}`);
        }
      }
    }
    expect(
      violations,
      'runtime lane imports a runtime npm dependency outside journey-client/types',
    ).toEqual([]);
  });

  it('runtime lane never imports the compiler lane', () => {
    const violations: string[] = [];
    for (const file of filesUnder(resolve(SHARED_ROOT, 'runtime'))) {
      const text = stripComments(readFileSync(file, 'utf8'));
      for (const spec of [...text.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)].map(
        (match) => match[1],
      )) {
        const target = resolveSpecifier(spec, file);
        if (target?.startsWith(resolve(SHARED_ROOT, 'compiler'))) {
          violations.push(`${file} -> ${spec}`);
        }
      }
    }
    expect(violations, 'runtime lane imports from the compiler lane').toEqual([]);
  });
});
