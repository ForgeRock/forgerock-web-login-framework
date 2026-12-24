/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildDependencyGraph,
  extractSvelteImportSpecifiers,
  findCircularDependencies,
} from './check.mjs';

const repositoryRoot = fileURLToPath(new URL('../..', import.meta.url));

const createFixture = (context, files) => {
  const rootDirectory = mkdtempSync(join(tmpdir(), 'dependency-check-'));
  context.after(() => {
    rmSync(rootDirectory, { recursive: true, force: true });
  });

  Object.entries(files).forEach(([filePath, content]) => {
    const absolutePath = join(rootDirectory, filePath);
    mkdirSync(dirname(absolutePath), { recursive: true });
    writeFileSync(absolutePath, content);
  });

  return rootDirectory;
};

test('extracts unique imports from instance and module scripts', () => {
  const source = `
    <script module lang="ts">
      import { first } from './first.ts';
      export { second } from './second.ts';
    </script>
    <script lang="ts">
      import Component from './component.svelte';
      import './side-effects.ts';
      export * from './first.ts';
      const lazy = import('./lazy.ts');
      const legacy = require('./legacy.cjs');
    </script>
    <Component />
  `;

  assert.deepEqual(extractSvelteImportSpecifiers(source), [
    './component.svelte',
    './first.ts',
    './lazy.ts',
    './legacy.cjs',
    './second.ts',
    './side-effects.ts',
  ]);
});

test('builds outgoing edges for the repository Svelte route', async () => {
  const graph = await buildDependencyGraph(repositoryRoot);

  assert.ok(graph['apps/login-app/src/routes/(app)/+page.svelte'].length > 0);
  assert.ok(
    graph['apps/login-app/src/routes/(app)/+page.svelte'].includes(
      'lib/internal/_effects/theme.effects.ts',
    ),
  );
  assert.ok(
    graph['apps/login-app/src/routes/(app)/register/+page.svelte'].includes(
      'apps/login-app/src/lib/stages/index.ts',
    ),
  );
  assert.ok(
    graph['lib/internal/journey/_utilities/stage-mapper.effects.test.ts'].includes(
      'custom/components/demo/stages/custom-login/custom-login.svelte',
    ),
  );
});

test('builds repository TypeScript edges using app-specific aliases', async () => {
  const graph = await buildDependencyGraph(repositoryRoot);

  assert.ok(
    graph['apps/login-app/src/routes/api/tokens/+server.ts'].includes(
      'apps/login-app/src/lib/server/sessions.ts',
    ),
  );
});

test('resolves aliases from multiple TypeScript project configs', async (context) => {
  const rootDirectory = createFixture(context, {
    '.madgerc': JSON.stringify({
      fileExtensions: ['ts', 'svelte'],
      tsConfigs: ['app/tsconfig.json', 'widget/tsconfig.json'],
    }),
    'app/tsconfig.json': JSON.stringify({
      compilerOptions: { baseUrl: '.', paths: { '$app/*': ['./src/*'] } },
    }),
    'widget/tsconfig.json': JSON.stringify({
      compilerOptions: { baseUrl: '.', paths: { '$widget/*': ['./src/*'] } },
    }),
    'app/entry.svelte': `<script lang="ts">import '$app/shared.ts'; import '$widget/shared.ts';</script>`,
    'app/src/shared.ts': `export const app = true;`,
    'widget/src/shared.ts': `export const widget = true;`,
  });

  const graph = await buildDependencyGraph(rootDirectory);

  assert.ok(graph['app/entry.svelte'].includes('app/src/shared.ts'));
  assert.ok(graph['app/entry.svelte'].includes('widget/src/shared.ts'));
});

test('detects a mixed Svelte and TypeScript cycle', async (context) => {
  const rootDirectory = createFixture(context, {
    'a.svelte': `<script lang="ts">import './b.ts'; export let name;</script><p>{name}</p>`,
    'b.ts': `import './a.svelte'; export const name = 'cycle';`,
  });

  assert.deepEqual(await findCircularDependencies(rootDirectory), [['a.svelte', 'b.ts']]);
});

test('CLI exits nonzero and reports a mixed cycle', (context) => {
  const rootDirectory = createFixture(context, {
    'a.svelte': `<script lang="ts">import './b.ts';</script>`,
    'b.ts': `import './a.svelte'; export const name = 'cycle';`,
  });

  const result = spawnSync(
    process.execPath,
    [fileURLToPath(new URL('./check.mjs', import.meta.url))],
    {
      cwd: rootDirectory,
      encoding: 'utf8',
    },
  );

  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout), [['a.svelte', 'b.ts']]);
});

test('detects a Svelte-only cycle', async (context) => {
  const rootDirectory = createFixture(context, {
    'a.svelte': `<script>import B from './b.svelte';</script><B />`,
    'b.svelte': `<script>import A from './a.svelte';</script><A />`,
  });

  assert.deepEqual(await findCircularDependencies(rootDirectory), [['a.svelte', 'b.svelte']]);
});

test('detects a JavaScript cycle', async (context) => {
  const rootDirectory = createFixture(context, {
    'a.js': `import './b.js'; export const first = 'first';`,
    'b.js': `import './a.js'; export const second = 'second';`,
  });

  assert.deepEqual(await findCircularDependencies(rootDirectory), [['a.js', 'b.js']]);
});

test('detects a cycle across Node JavaScript module variants', async (context) => {
  const rootDirectory = createFixture(context, {
    'a.mjs': `import './b.cjs'; export const first = 'first';`,
    'b.cjs': `require('./a.mjs'); module.exports = { second: 'second' };`,
  });

  assert.deepEqual(await findCircularDependencies(rootDirectory), [['a.mjs', 'b.cjs']]);
});

test('resolves configured aliases inside Svelte scripts', async (context) => {
  const rootDirectory = createFixture(context, {
    '.madgerc': JSON.stringify({ fileExtensions: ['ts', 'svelte'], tsConfig: 'tsconfig.json' }),
    'tsconfig.json': JSON.stringify({
      compilerOptions: {
        baseUrl: '.',
        paths: { '$lib/*': ['./*'] },
      },
    }),
    'a.svelte': `<script lang="ts">import '$lib/b.ts';</script>`,
    'b.ts': `import './a.svelte'; export const name = 'alias';`,
  });

  assert.deepEqual(await findCircularDependencies(rootDirectory), [['a.svelte', 'b.ts']]);
});

test('ignores cycles inside generated output', async (context) => {
  const rootDirectory = createFixture(context, {
    'a.js': `export const source = 'source';`,
    'storybook-static/a.js': `import './b.js';`,
    'storybook-static/b.js': `import './a.js';`,
  });

  assert.deepEqual(await findCircularDependencies(rootDirectory), []);
});

test('returns no cycles for an acyclic mixed graph', async (context) => {
  const rootDirectory = createFixture(context, {
    'a.svelte': `<script lang="ts">import { name } from './b.ts';</script><p>{name}</p>`,
    'b.ts': `export const name = 'acyclic';`,
  });

  assert.deepEqual(await findCircularDependencies(rootDirectory), []);
});
