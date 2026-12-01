/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Closure test for the shared artifact (IAM-12133 D3 prototype, task 1).
 *
 * `shared/contracts/index.ts` is the entire artifact surface: prop contracts,
 * the closed placeholder set, and the direction-clean primitives re-exports.
 * The artifact is the small, versioned, hostable module — it must never reach
 * journey internals: a placeholder declares what a component may use, and the
 * runtime binds the real implementations, so the mapper itself stays out.
 *
 * These assertions make every artifact change a loud, reviewed event: no
 * wildcard re-exports, no specifiers outside the allowlists, and the runtime
 * closure stays out of `core/journey/` entirely.
 *
 * Machinery adapted from the IAM-12133-ccapi-barrel prototype
 * (experimental/custom/login-framework.closure.test.ts, commit 36d66633).
 */

const REPO_ROOT = resolve(__dirname, '../..');
const CORE_ROOT = resolve(REPO_ROOT, 'core');
const ENTRY = resolve(__dirname, 'index.ts');

/** Alias map mirrored from core/tsconfig.json paths. */
const ALIAS_MAP: Record<string, string> = {
  $core: CORE_ROOT,
  $components: resolve(CORE_ROOT, 'components'),
  $journey: resolve(CORE_ROOT, 'journey'),
  $locales: resolve(CORE_ROOT, 'locales'),
  $shared: resolve(REPO_ROOT, 'shared'),
};

/** npm specifiers allowed inside the artifact's runtime graph. */
const NPM_ALLOWLIST = ['svelte', 'svelte/store', 'svelte/elements', 'xss', 'zod'];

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
    const candidates = [
      resolve(fromFile, '..', spec),
      `${resolve(fromFile, '..', spec)}.ts`,
      `${resolve(fromFile, '..', spec)}.svelte`,
      resolve(fromFile, '..', spec, 'index.ts'),
    ];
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
 * BFS from a root file over alias + relative runtime specifiers. Returns
 * resolved absolute paths of every reached artifact or core file.
 */
function runtimeClosure(rootFiles: string[]): Set<string> {
  const seen = new Set<string>();
  const queue = [...rootFiles];
  const edgeRe = /(?:^|\n)\s*(?:import|export)\s+(?!type\s)[^'"]*?from\s+['"]([^'"]+)['"]/g;

  const inScope = (path: string): boolean =>
    path.startsWith(resolve(REPO_ROOT, 'shared')) || path.startsWith(CORE_ROOT);

  while (queue.length > 0) {
    const current = queue.shift() as string;
    if (!current || seen.has(current) || !inScope(current)) {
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

describe('shared artifact closure (IAM-12133 D3, task 1)', () => {
  it('artifact entry contains no wildcard re-exports (SDKS-5510 parity rule)', () => {
    const text = readFileSync(ENTRY, 'utf8');
    expect(text.match(/export\s+\*\s+from/), 'artifact entry has export *').toBeNull();
    expect(text.match(/export\s+\*\s+as/), 'artifact entry has export * as').toBeNull();
  });

  it('runtime closure stays out of core/journey entirely (the D3 property)', () => {
    const closure = runtimeClosure([ENTRY]);
    const journeyFiles = [...closure].filter((file) =>
      file.startsWith(resolve(CORE_ROOT, 'journey')),
    );
    expect(
      journeyFiles,
      'artifact closure reaches journey internals — the placeholder must not drag the mapper in',
    ).toEqual([]);
  });

  it('entry runtime specifiers are npm-allowlisted or resolve inside the artifact/core', () => {
    const specs = runtimeSpecifiersOf(readFileSync(ENTRY, 'utf8'));
    const violations = specs.filter((spec) => {
      if (
        NPM_ALLOWLIST.includes(spec) ||
        NPM_ALLOWLIST.some((allowed) => spec.startsWith(`${allowed}/`))
      ) {
        return false;
      }
      return resolveSpecifier(spec, ENTRY) === null;
    });
    expect(violations, `entry imports outside the allowlist: ${violations.join(', ')}`).toEqual([]);
  });
});
