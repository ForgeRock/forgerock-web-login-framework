import { NodeContext } from '@effect/platform-node';
import { it } from '@effect/vitest';
import { Effect, Layer, Option } from 'effect';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect } from 'vitest';

import { updateProject } from '../src/commands/update.js';
import { Release } from '../src/services/release.js';

import type { FileSystem, Path } from '@effect/platform';

const provide = <A, E>(effect: Effect.Effect<A, E, FileSystem.FileSystem | Path.Path>) =>
  effect.pipe(Effect.provide(Layer.provideMerge(NodeContext.layer, ReleaseStubLayer)));

/** Local-source update never touches the network; the Release stub is never called. */
const ReleaseStubLayer = Layer.succeed(Release, {
  archiveUrl: () => '',
  resolveLatest: () => Effect.die('Release stub should not be called'),
  listReleases: () => Effect.die('Release stub should not be called'),
  fetch: () => Effect.die('Release stub should not be called'),
  fetchBranch: () => Effect.die('Release stub should not be called'),
});

describe('updateProject — wrapper file preservation', () => {
  let sourceDir: string;
  let projectDir: string;

  beforeEach(async () => {
    sourceDir = await mkdtemp(join(tmpdir(), 'ping-lf-upd-src-test-'));
    projectDir = await mkdtemp(join(tmpdir(), 'ping-lf-upd-prj-test-'));
  });

  afterEach(async () => {
    await rm(sourceDir, { recursive: true, force: true });
    await rm(projectDir, { recursive: true, force: true });
  });

  const seedFrameworkSource = async () => {
    await writeFile(join(sourceDir, 'package.json'), '{}', 'utf8');
    // Wrapper content comes from the CLI's own templates/wrapper/ dir (resolved
    // inside the CLI, not from the framework source tree) — no internal/ stub needed.
  };

  const seedCustomerProject = async (overrides: {
    readonly header?: string;
    readonly footerPresent?: boolean;
  }) => {
    await writeFile(
      join(projectDir, '.generator-version'),
      JSON.stringify({ version: '1.0.0', generatedAt: new Date().toISOString() }) + '\n',
      'utf8',
    );
    await mkdir(join(projectDir, 'custom', 'components', 'layout'), { recursive: true });
    await writeFile(
      join(projectDir, 'custom', 'components', 'layout', 'header.svelte'),
      overrides.header ?? '<!-- customer header -->',
      'utf8',
    );
    if (overrides.footerPresent) {
      await mkdir(join(projectDir, 'custom', 'components', 'layout'), { recursive: true });
      await writeFile(
        join(projectDir, 'custom', 'components', 'layout', 'footer.svelte'),
        '<!-- customer footer -->',
        'utf8',
      );
    }
  };

  it.effect('preserves customer-edited wrapper files on update', () =>
    Effect.promise(async () => {
      await seedFrameworkSource();
      await seedCustomerProject({ header: '<!-- customer header -->', footerPresent: true });
    }).pipe(
      Effect.andThen(
        provide(
          updateProject({
            directory: Option.some(projectDir),
            local: Option.some(sourceDir),
            tag: Option.none(),
          }),
        ),
      ),
      Effect.andThen(
        Effect.promise(async () => {
          const header = await readFile(
            join(projectDir, 'custom', 'components', 'layout', 'header.svelte'),
            'utf8',
          );
          const footer = await readFile(
            join(projectDir, 'custom', 'components', 'layout', 'footer.svelte'),
            'utf8',
          );
          expect(header).toBe('<!-- customer header -->');
          expect(footer).toBe('<!-- customer footer -->');
        }),
      ),
    ),
  );

  it.effect('does not create missing wrappers during update', () =>
    Effect.promise(async () => {
      await seedFrameworkSource();
      await seedCustomerProject({});
    }).pipe(
      Effect.andThen(
        provide(
          updateProject({
            directory: Option.some(projectDir),
            local: Option.some(sourceDir),
            tag: Option.none(),
          }),
        ),
      ),
      Effect.andThen(
        Effect.promise(async () => {
          const header = await readFile(
            join(projectDir, 'custom', 'components', 'layout', 'header.svelte'),
            'utf8',
          );
          expect(header).toBe('<!-- customer header -->');
          await expect(
            access(join(projectDir, 'custom', 'components', 'layout', 'footer.svelte')),
          ).rejects.toThrow();
        }),
      ),
    ),
  );

  it.effect('preserves every existing sandbox file and adds no source-only files', () => {
    const customerFiles: Readonly<Record<string, string>> = {
      'custom/components/README.md': '# Customer notes',
      'custom/components/demo/example.svelte': '<!-- customer demo -->',
      'custom/components/callbacks/example.svelte': '<!-- customer callback -->',
      'custom/components/stages/example.svelte': '<!-- customer stage -->',
      'custom/components/future-file.txt': 'customer future file',
      'custom/tsconfig.json': '{"customer":true}',
      'custom/theme/tokens.json': '{"customer":true}',
    };
    const frameworkFiles: Readonly<Record<string, string>> = {
      'custom/components/README.md': '# Framework guide',
      'custom/components/demo/example.svelte': '<!-- framework demo -->',
      'custom/components/callbacks/example.svelte': '<!-- framework callback -->',
      'custom/components/stages/example.svelte': '<!-- framework stage -->',
      'custom/components/future-file.txt': 'framework future file',
      'custom/components/source-only.txt': 'must not be added',
      'custom/tsconfig.json': '{"customer":false}',
      'custom/theme/tokens.json': '{"customer":false}',
    };
    const writeFixtureFiles = async (baseDir: string, files: Readonly<Record<string, string>>) =>
      Promise.all(
        Object.entries(files).map(async ([relativePath, contents]) => {
          const destination = join(baseDir, relativePath);
          await mkdir(dirname(destination), { recursive: true });
          await writeFile(destination, contents, 'utf8');
        }),
      );

    return Effect.promise(async () => {
      await seedFrameworkSource();
      await seedCustomerProject({ footerPresent: true });
      await writeFixtureFiles(projectDir, customerFiles);
      await writeFixtureFiles(sourceDir, frameworkFiles);
    }).pipe(
      Effect.andThen(
        provide(
          updateProject({
            directory: Option.some(projectDir),
            local: Option.some(sourceDir),
            tag: Option.none(),
          }),
        ),
      ),
      Effect.andThen(
        Effect.promise(async () => {
          await Promise.all(
            Object.entries(customerFiles).map(async ([relativePath, expectedContents]) => {
              await expect(readFile(join(projectDir, relativePath), 'utf8')).resolves.toBe(
                expectedContents,
              );
            }),
          );
          await expect(
            access(join(projectDir, 'custom/components/source-only.txt')),
          ).rejects.toThrow();
          await expect(readFile(join(projectDir, 'package.json'), 'utf8')).resolves.toBe('{}');
        }),
      ),
    );
  });
});
