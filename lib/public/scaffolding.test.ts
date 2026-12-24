import { NodeContext } from '@effect/platform-node';
import { it } from '@effect/vitest';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { Effect } from 'effect';
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { build } from 'vite';
import { afterEach, beforeAll, beforeEach, describe, expect } from 'vitest';

import { step3 } from './journey/_utilities/step.mock';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const artifactAliases = {
  '$internal/_utilities/i18n.utilities': resolve(repositoryRoot, 'lib/public/i18n.utilities'),
  '$internal/locale.store': resolve(repositoryRoot, 'lib/public/locale.store'),
  '$internal/locales': resolve(repositoryRoot, 'lib/public/locales'),
  $internal: resolve(repositoryRoot, 'lib/internal'),
  '$components/primitives': resolve(repositoryRoot, 'lib/public/components/primitives'),
  '$components/icons': resolve(repositoryRoot, 'lib/public/components/icons'),
  '$components/compositions/checkbox': resolve(
    repositoryRoot,
    'lib/public/components/compositions/checkbox',
  ),
  '$components/compositions/input-floating': resolve(
    repositoryRoot,
    'lib/public/components/compositions/input-floating',
  ),
  '$components/compositions/input-stacked': resolve(
    repositoryRoot,
    'lib/public/components/compositions/input-stacked',
  ),
  '$components/compositions/radio': resolve(
    repositoryRoot,
    'lib/public/components/compositions/radio',
  ),
  '$components/compositions/select-floating': resolve(
    repositoryRoot,
    'lib/public/components/compositions/select-floating',
  ),
  '$components/compositions/select-stacked': resolve(
    repositoryRoot,
    'lib/public/components/compositions/select-stacked',
  ),
  '$components/_utilities/locale-strings.svelte': resolve(
    repositoryRoot,
    'lib/public/components/_utilities/locale-strings.svelte',
  ),
  $components: resolve(repositoryRoot, 'lib/internal/components'),
  $journey: resolve(repositoryRoot, 'lib/internal/journey'),
  $public: resolve(repositoryRoot, 'lib/public'),
  'login-framework': resolve(repositoryRoot, 'lib/public/index.ts'),
  $custom: resolve(repositoryRoot, 'custom/components'),
};

const executeFile = promisify(execFile);
const cliPath = resolve(repositoryRoot, 'tools/cli/dist/src/main.js');

async function generateWithCli(
  projectRoot: string,
  componentType: 'callback' | 'stage',
  name: string,
): Promise<void> {
  await executeFile(
    process.execPath,
    [cliPath, 'generate', componentType, name, '--log-level', 'none'],
    {
      cwd: projectRoot,
    },
  );
}

function getOutputDirectory(projectRoot: string): string {
  return resolve(repositoryRoot, 'node_modules/.cache/ping-lf-scaffolding', basename(projectRoot));
}

async function buildAndRender(
  projectRoot: string,
  componentPath: string,
  props: Record<string, unknown>,
): Promise<string> {
  const outputDirectory = getOutputDirectory(projectRoot);
  const entryPath = resolve(projectRoot, 'render.mjs');
  await writeFile(
    entryPath,
    `import Component from ${JSON.stringify(componentPath)};\n` +
      `import { render } from 'svelte/server';\n` +
      `export function renderComponent(props) { return render(Component, { props }).body; }\n`,
  );
  await build({
    build: {
      emptyOutDir: true,
      outDir: outputDirectory,
      rollupOptions: {
        external: [/^svelte(?:\/.*)?$/],
        output: { entryFileNames: 'component.mjs' },
      },
      ssr: entryPath,
    },
    configFile: false,
    css: { postcss: { plugins: [] } },
    envFile: false,
    logLevel: 'silent',
    plugins: [svelte()],
    resolve: { alias: artifactAliases, dedupe: ['svelte'] },
    root: repositoryRoot,
  });

  const componentModule = await import(
    pathToFileURL(resolve(outputDirectory, 'component.mjs')).href
  );
  return componentModule.renderComponent(props);
}

describe('generated component compilation', () => {
  let temporaryDirectory: string;

  beforeAll(async () => {
    await executeFile('pnpm', ['--filter', '@forgerock/login-framework-cli', 'run', 'build'], {
      cwd: repositoryRoot,
    });
  });

  beforeEach(async () => {
    temporaryDirectory = await mkdtemp(resolve(tmpdir(), 'ping-lf-generated-component-'));
    await writeFile(
      resolve(temporaryDirectory, '.generator-version'),
      `${JSON.stringify({ version: '1.0.0', generatedAt: new Date().toISOString() })}\n`,
    );
  });

  afterEach(async () => {
    await Promise.all([
      rm(temporaryDirectory, { recursive: true, force: true }),
      rm(getOutputDirectory(temporaryDirectory), { recursive: true, force: true }),
    ]);
  });

  it.effect('builds and renders a generated callback', () =>
    Effect.gen(function* () {
      yield* Effect.promise(() => generateWithCli(temporaryDirectory, 'callback', 'MyCallback'));
      const body = yield* Effect.promise(() =>
        buildAndRender(
          temporaryDirectory,
          resolve(temporaryDirectory, 'custom/components/callbacks/my-callback/my-callback.svelte'),
          { callback: {} },
        ),
      );

      expect(body).toContain('MyCallback callback');
    }).pipe(Effect.provide(NodeContext.layer)),
  );

  it.effect('builds and renders a generated stage', () =>
    Effect.gen(function* () {
      yield* Effect.promise(() => generateWithCli(temporaryDirectory, 'stage', 'My Login Stage'));
      const body = yield* Effect.promise(() =>
        buildAndRender(
          temporaryDirectory,
          resolve(
            temporaryDirectory,
            'custom/components/stages/my-login-stage/my-login-stage.svelte',
          ),
          {
            componentStyle: 'app',
            form: { message: '', submit: () => {} },
            formEl: null,
            journey: { loading: false },
            metadata: null,
            step: step3,
          },
        ),
      );

      expect(body).toContain('my-login-stageFailureAlert');
      expect(body).toContain('Login Header');
      expect(body).toContain('Login Button');
      expect(body).toContain('User Name');
      expect(body).toContain('Password');
      expect(body).toContain('type="text"');
      expect(body).toContain('type="password"');
    }).pipe(Effect.provide(NodeContext.layer)),
  );
});
