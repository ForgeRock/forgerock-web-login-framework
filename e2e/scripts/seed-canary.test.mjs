/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// The script computes the sandbox path from its own location, so the test
// runs it in a scaffolded copy of the repo layout: <root>/e2e/scripts/ with
// <root>/custom/components/ beside it.
const sandboxRoot = join(tmpdir(), 'e2e-seed-canary-fixture');

describe('seed-canary script', () => {
  beforeAll(() => {
    rmSync(sandboxRoot, { recursive: true, force: true });
    mkdirSync(join(sandboxRoot, 'e2e', 'scripts'), { recursive: true });
    writeFileSync(
      join(sandboxRoot, 'e2e', 'scripts', 'seed-canary.mjs'),
      readFileSync(new URL('./seed-canary.mjs', import.meta.url), 'utf8'),
    );
    mkdirSync(join(sandboxRoot, 'e2e', 'fixtures', 'e2e-canary'), { recursive: true });
    writeFileSync(
      join(sandboxRoot, 'e2e', 'fixtures', 'e2e-canary', 'e2e-canary.svelte'),
      '<!-- fixture -->',
    );
  });

  afterAll(() => {
    rmSync(sandboxRoot, { recursive: true, force: true });
  });

  it('copies the tracked fixture into the gitignored sandbox stages dir', () => {
    const stdout = execFileSync(process.execPath, ['seed-canary.mjs'], {
      cwd: join(sandboxRoot, 'e2e', 'scripts'),
    }).toString();

    const seeded = join(
      sandboxRoot,
      'custom',
      'components',
      'stages',
      'e2e-canary',
      'e2e-canary.svelte',
    );
    expect(existsSync(seeded)).toBe(true);
    expect(readFileSync(seeded, 'utf8')).toBe('<!-- fixture -->');
    expect(stdout).toContain('custom');
  });

  it('overwrites a leftover copy with the tracked fixture', () => {
    const seeded = join(
      sandboxRoot,
      'custom',
      'components',
      'stages',
      'e2e-canary',
      'e2e-canary.svelte',
    );
    writeFileSync(seeded, '<!-- stale local edit -->');
    execFileSync(process.execPath, ['seed-canary.mjs'], {
      cwd: join(sandboxRoot, 'e2e', 'scripts'),
    });
    expect(readFileSync(seeded, 'utf8')).toBe('<!-- fixture -->');
  });
});
