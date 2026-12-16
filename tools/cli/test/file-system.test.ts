import { NodeContext } from '@effect/platform-node';
import { it } from '@effect/vitest';
import { Effect, Exit } from 'effect';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect } from 'vitest';

import { CUSTOM_COMPONENT_DIRS } from '../src/commands/init.js';
import {
  copyWithExclusions,
  copyWrapperFiles,
  CUSTOM_WRAPPER_FILES,
  expandTilde,
  WRAPPER_TEMPLATE_ELEMENTS,
} from '../src/services/file-system.js';

describe('expandTilde', () => {
  const home = process.env.HOME ?? process.env.USERPROFILE ?? '~';

  it('expands ~/... paths', () => {
    expect(expandTilde('~/Documents/projects/foo')).toBe(`${home}/Documents/projects/foo`);
  });

  it('expands bare ~', () => {
    expect(expandTilde('~')).toBe(home);
  });

  it('leaves absolute paths unchanged', () => {
    expect(expandTilde('/Users/gabriel/foo')).toBe('/Users/gabriel/foo');
  });

  it('leaves relative paths unchanged', () => {
    expect(expandTilde('./foo/bar')).toBe('./foo/bar');
    expect(expandTilde('foo/bar')).toBe('foo/bar');
  });

  it('does not expand ~ in the middle of a path', () => {
    expect(expandTilde('/foo/~/bar')).toBe('/foo/~/bar');
  });
});

const sourceFiles: Readonly<Record<string, string>> = {
  'package.json': '{"name":"updated-framework"}',
  'custom/components/README.md': '# framework authoring guide',
  'custom/components/demo/example.svelte': '<!-- framework demo -->',
  'custom/components/callbacks/framework-callback.svelte': '<!-- framework callback -->',
  'custom/components/stages/framework-stage.svelte': '<!-- framework stage -->',
  'custom/components/layout/header.svelte': '<!-- framework header -->',
  'custom/components/layout/footer.svelte': '<!-- framework footer -->',
  'custom/components/future-file.txt': 'framework future file',
  'custom/theme/tokens.json': '{"owner":"framework"}',
};

const customerFiles: Readonly<Record<string, string>> = {
  'custom/components/README.md': '# customer authoring notes',
  'custom/components/demo/example.svelte': '<!-- customer demo -->',
  'custom/components/callbacks/framework-callback.svelte': '<!-- customer callback -->',
  'custom/components/stages/framework-stage.svelte': '<!-- customer stage -->',
  'custom/components/layout/header.svelte': '<!-- customer header -->',
  'custom/components/layout/footer.svelte': '<!-- customer footer -->',
  'custom/components/unknown.txt': 'customer unknown file',
  'custom/theme/tokens.json': '{"owner":"customer"}',
};

const writeFiles = (baseDir: string, files: Readonly<Record<string, string>>) =>
  Effect.promise(() =>
    Promise.all(
      Object.entries(files).map(async ([relativePath, contents]) => {
        const destination = join(baseDir, relativePath);
        await mkdir(dirname(destination), { recursive: true });
        await writeFile(destination, contents, 'utf8');
      }),
    ),
  );

const expectFiles = (baseDir: string, files: Readonly<Record<string, string>>) =>
  Effect.forEach(
    Object.entries(files),
    ([relativePath, expectedContents]) =>
      Effect.promise(async () => {
        const contents = await readFile(join(baseDir, relativePath), 'utf8');
        expect(contents).toBe(expectedContents);
      }),
    { discard: true },
  );

describe('copyWithExclusions — customer sandbox', () => {
  let sourceDir: string;
  let targetDir: string;

  beforeEach(async () => {
    sourceDir = await mkdtemp(join(tmpdir(), 'ping-lf-fs-src-test-'));
    targetDir = await mkdtemp(join(tmpdir(), 'ping-lf-fs-tgt-test-'));
  });

  afterEach(async () => {
    await rm(sourceDir, { recursive: true, force: true });
    await rm(targetDir, { recursive: true, force: true });
  });

  it.effect('preserves the complete custom tree and copies framework-owned files', () =>
    Effect.gen(function* () {
      yield* writeFiles(sourceDir, sourceFiles);
      yield* writeFiles(targetDir, customerFiles);

      yield* copyWithExclusions(sourceDir, targetDir).pipe(Effect.provide(NodeContext.layer));

      yield* expectFiles(targetDir, customerFiles);
      const packageJson = yield* Effect.promise(() =>
        readFile(join(targetDir, 'package.json'), 'utf8'),
      );
      expect(packageJson).toBe('{"name":"updated-framework"}');
      const futureFile = yield* Effect.exit(
        Effect.promise(() => readFile(join(targetDir, 'custom/components/future-file.txt'))),
      );
      expect(Exit.isFailure(futureFile)).toBe(true);
    }),
  );

  it.effect('copies the initial custom tree only when explicitly enabled', () =>
    Effect.gen(function* () {
      yield* writeFiles(sourceDir, sourceFiles);

      yield* copyWithExclusions(sourceDir, targetDir, { includeSandbox: true }).pipe(
        Effect.provide(NodeContext.layer),
      );

      yield* expectFiles(targetDir, sourceFiles);
    }),
  );
});

describe('copyWrapperFiles — fill-if-absent wrapper backfill from the CLI wrapper templates', () => {
  let templatesDir: string;
  let targetDir: string;

  beforeEach(async () => {
    templatesDir = await mkdtemp(join(tmpdir(), 'ping-lf-wrap-tpl-test-'));
    targetDir = await mkdtemp(join(tmpdir(), 'ping-lf-wrap-tgt-test-'));
  });

  afterEach(async () => {
    await rm(templatesDir, { recursive: true, force: true });
    await rm(targetDir, { recursive: true, force: true });
  });

  // The copy source is the CLI's own shipped templates (templates/wrapper/),
  // mirroring the callback/stage scaffold templates. The CLI never reads the
  // framework's internal/ tree: build-time vs. runtime boundary.
  const seedWrapperTemplates = () =>
    Effect.gen(function* () {
      yield* Effect.promise(() => mkdir(join(templatesDir, 'wrapper'), { recursive: true }));
      yield* Effect.promise(() =>
        Promise.all([
          writeFile(
            join(templatesDir, 'wrapper', 'header.svelte'),
            '<!-- framework header -->',
            'utf8',
          ),
          writeFile(
            join(templatesDir, 'wrapper', 'footer.svelte'),
            '<!-- framework footer -->',
            'utf8',
          ),
        ]),
      );
    });

  it.effect('copies wrapper files that are absent from the target', () =>
    Effect.gen(function* () {
      yield* seedWrapperTemplates();

      yield* copyWrapperFiles(targetDir, templatesDir).pipe(Effect.provide(NodeContext.layer));

      const header = yield* Effect.promise(() =>
        readFile(join(targetDir, 'custom', 'components', 'layout', 'header.svelte'), 'utf8'),
      );
      const footer = yield* Effect.promise(() =>
        readFile(join(targetDir, 'custom', 'components', 'layout', 'footer.svelte'), 'utf8'),
      );
      expect(header).toBe('<!-- framework header -->');
      expect(footer).toBe('<!-- framework footer -->');
    }),
  );

  it.effect('never overwrites wrapper files the target already has', () =>
    Effect.gen(function* () {
      yield* seedWrapperTemplates();

      yield* Effect.promise(() =>
        mkdir(join(targetDir, 'custom', 'components', 'layout'), { recursive: true }),
      );
      yield* Effect.promise(() =>
        writeFile(
          join(targetDir, 'custom', 'components', 'layout', 'header.svelte'),
          '<!-- customer header -->',
          'utf8',
        ),
      );

      yield* copyWrapperFiles(targetDir, templatesDir).pipe(Effect.provide(NodeContext.layer));

      const header = yield* Effect.promise(() =>
        readFile(join(targetDir, 'custom', 'components', 'layout', 'header.svelte'), 'utf8'),
      );
      const footer = yield* Effect.promise(() =>
        readFile(join(targetDir, 'custom', 'components', 'layout', 'footer.svelte'), 'utf8'),
      );
      expect(header).toBe('<!-- customer header -->');
      expect(footer).toBe('<!-- framework footer -->');
    }),
  );

  it.effect('no-ops when no wrapper templates are shipped', () =>
    Effect.gen(function* () {
      // templatesDir stays empty. Older CLI versions ship no wrapper
      // templates, and the framework versions they pair with do not import
      // wrappers either, so skipping is safe.

      yield* copyWrapperFiles(targetDir, templatesDir).pipe(Effect.provide(NodeContext.layer));

      const headerExit = yield* Effect.exit(
        Effect.promise(() =>
          readFile(join(targetDir, 'custom', 'components', 'layout', 'header.svelte'), 'utf8'),
        ),
      );
      expect(Exit.isFailure(headerExit)).toBe(true);
    }),
  );
});

describe('init scaffold coverage', () => {
  it('scaffolds callbacks/stages and pins the wrapper file paths', () => {
    expect([...CUSTOM_COMPONENT_DIRS]).toEqual(['callbacks', 'stages']);
    expect([...CUSTOM_WRAPPER_FILES]).toEqual([
      'custom/components/layout/header.svelte',
      'custom/components/layout/footer.svelte',
    ]);
  });

  it('wrapper backfill pairs one CLI-shipped template per element', () => {
    // The copy source is the CLI's own templates/wrapper/ dir (shipped in
    // dist like the callback/stage templates), one per element, never a internal/
    // path: tools/cli cannot depend on internal/.
    expect([...WRAPPER_TEMPLATE_ELEMENTS]).toEqual(['header', 'footer']);
    expect([...CUSTOM_WRAPPER_FILES]).toEqual([
      'custom/components/layout/header.svelte',
      'custom/components/layout/footer.svelte',
    ]);
  });
});
