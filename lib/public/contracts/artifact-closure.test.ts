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
 * Closure test for the public artifact.
 *
 * The artifact is everything under `public/` except the runtime and compiler
 * lanes: the contracts module (prop contracts, the closed placeholder set),
 * the physically moved editor surface (primitives, icons, the i18n chain,
 * locale-strings, interfaces), and the preview stubs. The artifact is the
 * small, hostable module. It must never reach journey internals: a placeholder
 * declares what a component may use, and the runtime binds the real
 * implementations, so the mapper itself stays out of the artifact.
 *
 * These assertions make every artifact change a loud, reviewed event. Rather
 * than diffing against a pinned manifest file, the closure is bounded
 * structurally: every module reachable from the artifact must live inside
 * the artifact, and `internal/journey/` must stay out of the artifact's graph
 * entirely. The zero-internal-alias rule keeps the artifact physically
 * self-contained and hostable with stable URLs.
 *
 * The runtime lane (`public/runtime/`) is the one sanctioned journey
 * touchpoint. It stands in for the host's module graph and is not part of
 * the artifact. Its reach is bounded in its own describe block. The compiler
 * lane (`public/compiler/`) sits beside the artifact but is not importable
 * from it.
 */

const REPO_ROOT = resolve(__dirname, '../..');
const INTERNAL_ROOT = resolve(REPO_ROOT, 'internal');
const PUBLIC_ROOT = resolve(REPO_ROOT, 'public');
const ARTIFACT_ROOT = PUBLIC_ROOT;
const RUNTIME_LANE = resolve(PUBLIC_ROOT, 'runtime');
const COMPILER_LANE = resolve(PUBLIC_ROOT, 'compiler');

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
 * self-contained, with contracts, components, and the i18n chain under
 * `public/`, so nothing in internal is reachable at runtime. Deliberate empty
 * list: a new internal reach means editing this list, which makes the change
 * reviewed. Story and test files are excluded from the runtime sweep as
 * repo-internal; they must not become a route for internal reaches to return.
 */
const ARTIFACT_INTERNAL_FILE_ALLOWLIST: string[] = [];

/** npm specifiers allowed inside the artifact's runtime graph. */
const ARTIFACT_NPM_ALLOWLIST = ['svelte', 'svelte/store', 'svelte/elements', 'xss', 'zod'];

/**
 * npm specifiers allowed inside the runtime lane. The type imports come from
 * the journey client's types subpath (wire callback shapes only); the value
 * import of the callback factory comes from the journey client's main entry,
 * a runtime dependency of the binding itself.
 */
const RUNTIME_NPM_ALLOWLIST = ['@forgerock/journey-client', '@forgerock/journey-client/types'];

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

/**
 * Closure seeds for the artifact: everything under public/ except the
 * runtime and compiler lanes, which are separate graph members bounded in
 * their own describe block.
 */
function artifactSeedFiles(): string[] {
  return filesUnder(PUBLIC_ROOT).filter(
    (file) => !file.startsWith(RUNTIME_LANE) && !file.startsWith(COMPILER_LANE),
  );
}

describe('public artifact closure', () => {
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
      'artifact closure reaches journey internals — the placeholder must not drag the mapper in',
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
      if (file.startsWith(RUNTIME_LANE) || file.startsWith(COMPILER_LANE)) {
        continue;
      }
      const specs = runtimeSpecifiersOf(readFileSync(file, 'utf8'));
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

  it('no file in the artifact closure imports public/runtime or public/compiler (dependency direction)', () => {
    const closure = runtimeClosure(artifactSeedFiles());
    const offenders = [...closure].filter(
      (file) => file.startsWith(RUNTIME_LANE) || file.startsWith(COMPILER_LANE),
    );
    expect(
      offenders,
      'artifact reaches the runtime/compiler lanes — the lanes depend on the artifact, never the reverse',
    ).toEqual([]);
  });
});

describe('runtime lane closure (the one sanctioned journey touchpoint)', () => {
  it('runtime lane imports internal/journey ONLY via the declared callback-mapper binding', () => {
    const sanctioned = resolve(PUBLIC_ROOT, 'runtime/callback-mapper-binding.svelte');
    const violations: string[] = [];
    for (const file of filesUnder(RUNTIME_LANE)) {
      if (file === sanctioned) {
        continue;
      }
      const specs = runtimeSpecifiersOf(readFileSync(file, 'utf8'));
      for (const spec of specs) {
        const target = resolveSpecifier(spec, file);
        if (target?.startsWith(resolve(INTERNAL_ROOT, 'journey'))) {
          violations.push(`${file} -> ${spec}`);
        }
      }
    }
    expect(violations, 'runtime files outside the binding reach journey internals').toEqual([]);
  });

  it('runtime lane npm imports are journey-client types only', () => {
    const violations: string[] = [];
    for (const file of filesUnder(RUNTIME_LANE)) {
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
    for (const file of filesUnder(RUNTIME_LANE)) {
      const text = stripComments(readFileSync(file, 'utf8'));
      for (const spec of [...text.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)].map(
        (match) => match[1],
      )) {
        const target = resolveSpecifier(spec, file);
        if (target?.startsWith(COMPILER_LANE)) {
          violations.push(`${file} -> ${spec}`);
        }
      }
    }
    expect(violations, 'runtime lane imports from the compiler lane').toEqual([]);
  });
});
