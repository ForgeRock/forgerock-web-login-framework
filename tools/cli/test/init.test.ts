import { NodeContext } from '@effect/platform-node';
import { it } from '@effect/vitest';
import { Effect, Layer, Option } from 'effect';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect } from 'vitest';

import { initProject } from '../src/commands/init.js';
import { isFrameworkDirectory } from '../src/services/file-system.js';
import { Release } from '../src/services/release.js';

import type { FileSystem, Path } from '@effect/platform';

const provide = <A, E>(effect: Effect.Effect<A, E, FileSystem.FileSystem | Path.Path>) =>
  effect.pipe(Effect.provide(Layer.provideMerge(NodeContext.layer, ReleaseStubLayer)));

/** Local-source init never touches the network; the Release stub is never called. */
const ReleaseStubLayer = Layer.succeed(Release, {
  archiveUrl: () => '',
  resolveLatest: () => Effect.die('Release stub should not be called'),
  listReleases: () => Effect.die('Release stub should not be called'),
  fetch: () => Effect.die('Release stub should not be called'),
  fetchBranch: () => Effect.die('Release stub should not be called'),
});

let tmpDir: string;

beforeEach(async () => {
  tmpDir = await mkdtemp(join(tmpdir(), 'ping-lf-init-test-'));
});

afterEach(async () => {
  await rm(tmpDir, { recursive: true, force: true });
});

describe('isFrameworkDirectory', () => {
  const expectFrameworkDirectory = (setup: () => Promise<unknown>, expected: boolean) =>
    Effect.promise(setup).pipe(
      Effect.andThen(provide(isFrameworkDirectory(tmpDir))),
      Effect.map((result) => {
        expect(result).toBe(expected);
      }),
    );

  it.effect('returns true for a dir with package.json + custom/', () =>
    expectFrameworkDirectory(async () => {
      await writeFile(join(tmpDir, 'package.json'), JSON.stringify({ name: 'my-project' }));
      await mkdir(join(tmpDir, 'custom'), { recursive: true });
    }, true),
  );

  it.effect('returns true for a dir with package.json + pnpm-workspace.yaml', () =>
    expectFrameworkDirectory(async () => {
      await writeFile(join(tmpDir, 'package.json'), JSON.stringify({ name: 'my-project' }));
      await writeFile(join(tmpDir, 'pnpm-workspace.yaml'), "packages:\n  - 'packages/*'\n");
    }, true),
  );

  it.effect('returns true for a dir with all three indicators', () =>
    expectFrameworkDirectory(async () => {
      await writeFile(join(tmpDir, 'package.json'), JSON.stringify({ name: 'my-project' }));
      await mkdir(join(tmpDir, 'experimental'), { recursive: true });
      await writeFile(join(tmpDir, 'pnpm-workspace.yaml'), "packages:\n  - 'packages/*'\n");
    }, true),
  );

  it.effect('returns false for an empty directory', () =>
    expectFrameworkDirectory(() => Promise.resolve(), false),
  );

  it.effect('returns false for package.json without framework indicators', () =>
    expectFrameworkDirectory(async () => {
      await writeFile(join(tmpDir, 'package.json'), JSON.stringify({ name: 'unrelated-project' }));
    }, false),
  );

  it.effect('returns false for experimental/ without package.json', () =>
    expectFrameworkDirectory(async () => {
      await mkdir(join(tmpDir, 'experimental'), { recursive: true });
    }, false),
  );

  it.effect('returns false for a non-existent directory', () =>
    provide(isFrameworkDirectory(join(tmpDir, 'does-not-exist'))).pipe(
      Effect.map((result) => {
        expect(result).toBe(false);
      }),
    ),
  );

  it.effect('returns false for a directory with unrelated files only', () =>
    expectFrameworkDirectory(async () => {
      await writeFile(join(tmpDir, 'README.md'), '# hello');
      await writeFile(join(tmpDir, 'index.js'), 'console.log("hi");');
    }, false),
  );
});

describe('initProject — wrapper files + scaffold dirs', () => {
  let sourceDir: string;
  let targetDir: string;

  beforeEach(async () => {
    sourceDir = await mkdtemp(join(tmpdir(), 'ping-lf-init-src-test-'));
    targetDir = await mkdtemp(join(tmpdir(), 'ping-lf-init-tgt-test-'));
  });

  afterEach(async () => {
    await rm(sourceDir, { recursive: true, force: true });
    await rm(targetDir, { recursive: true, force: true });
  });

  const seedFrameworkSource = async () => {
    await writeFile(join(sourceDir, 'package.json'), '{}', 'utf8');
    await mkdir(join(sourceDir, 'custom', 'components', 'callbacks'), { recursive: true });
    await mkdir(join(sourceDir, 'custom', 'components', 'stages'), { recursive: true });
    await mkdir(join(sourceDir, 'custom', 'components', 'demo'), { recursive: true });
    await writeFile(join(sourceDir, 'custom', 'components', 'README.md'), '# Authoring', 'utf8');
    await writeFile(
      join(sourceDir, 'custom', 'components', 'demo', 'example.svelte'),
      '<p>Demo component</p>',
      'utf8',
    );
    await writeFile(join(sourceDir, '.gitignore'), 'custom/\n', 'utf8');
  };

  it.effect('copies the initial sandbox and writes a customer gitignore', () =>
    Effect.promise(seedFrameworkSource).pipe(
      Effect.andThen(
        provide(
          initProject({
            directory: targetDir,
            local: Option.some(sourceDir),
            version: Option.none(),
          }),
        ),
      ),
      Effect.andThen(
        Effect.promise(async () => {
          // callbacks/stages scaffolded with .gitkeep
          for (const dir of ['callbacks', 'stages']) {
            await expect(
              readFile(join(targetDir, 'custom', 'components', dir, '.gitkeep'), 'utf8'),
            ).resolves.toBe('');
          }
          // headers/ and footers/ (registry-era dirs) are NOT scaffolded
          await expect(
            access(join(targetDir, 'custom', 'components', 'headers')),
          ).rejects.toThrow();
          await expect(
            access(join(targetDir, 'custom', 'components', 'footers')),
          ).rejects.toThrow();
          // wrapper files placed from the CLI's own wrapper templates
          for (const element of ['header', 'footer']) {
            const wrapper = await readFile(
              join(targetDir, 'custom', 'components', 'layout', `${element}.svelte`),
              'utf8',
            );
            expect(wrapper.length).toBeGreaterThan(0);
            expect(wrapper).toContain('journeyName');
          }
          await expect(access(join(targetDir, 'experimental'))).rejects.toThrow();
          await expect(
            readFile(join(targetDir, 'custom', 'components', 'README.md'), 'utf8'),
          ).resolves.toBe('# Authoring');
          await expect(
            readFile(join(targetDir, 'custom', 'components', 'demo', 'example.svelte'), 'utf8'),
          ).resolves.toBe('<p>Demo component</p>');
          const gitignore = await readFile(join(targetDir, '.gitignore'), 'utf8');
          expect(gitignore).toContain('node_modules');
          expect(
            gitignore
              .split('\n')
              .some((line) => line.trim().startsWith('custom/') && !line.trim().startsWith('#')),
          ).toBe(false);
          const workspace = await readFile(join(targetDir, 'pnpm-workspace.yaml'), 'utf8');
          expect(workspace).toContain("- 'themes'");
          expect(workspace).toContain('catalog:\n  svelte: ^5.57.3');
          expect(workspace).toContain("overrides:\n  vite>rollup: 'npm:@rollup/wasm-node'");
        }),
      ),
    ),
  );
});
