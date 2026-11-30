/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

/**
 * Seeds the e2e canary stage fixture into the customer sandbox so the
 * login-app e2e suite can drive it (`e2e/tests/login-app/custom-stage.test.ts`).
 *
 * The canary is a repo-local test fixture, not customer code: it lives under
 * `e2e/fixtures/e2e-canary/` (tracked) and is copied into the gitignored
 * `custom/components/stages/e2e-canary/` only for e2e runs. Release builds
 * and the widget artifact job never run this script, so nothing under
 * `custom/components/` is the canary at release time and no published-build
 * registry exclusion exists.
 *
 * Run from the repository root before building the login-app for e2e:
 *   pnpm seed:canary
 * A leftover local copy is gitignored (the custom/components/stages glob),
 * and a rerun overwrites it with the tracked fixture.
 */

import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const e2eDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(e2eDir, '..');

const source = join(e2eDir, 'fixtures', 'e2e-canary', 'e2e-canary.svelte');
const targetDir = join(repoRoot, 'custom', 'components', 'stages', 'e2e-canary');

mkdirSync(targetDir, { recursive: true });
copyFileSync(source, join(targetDir, 'e2e-canary.svelte'));
console.log(`Seeded e2e canary stage into ${join('custom', 'components', 'stages', 'e2e-canary')}`);
