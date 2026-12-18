import { NodeContext } from '@effect/platform-node';
import { it } from '@effect/vitest';
import { Effect, Either, Option } from 'effect';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect } from 'vitest';

import { scaffoldComponent } from '../src/commands/generate.js';
import { initProject } from '../src/commands/init.js';
import { handlerLayer, mcpToolkit } from '../src/mcp.js';

import type { FileSystem } from '@effect/platform';

const runEither = <A, E>(eff: Effect.Effect<A, E, FileSystem.FileSystem>) =>
  Effect.runPromise(
    Effect.either(Effect.provide(eff, NodeContext.layer) as Effect.Effect<A, E, never>),
  );

let tmpDir: string;

beforeEach(async () => {
  tmpDir = await mkdtemp(join(tmpdir(), 'ping-lf-mcp-test-'));
});

afterEach(async () => {
  await rm(tmpDir, { recursive: true, force: true });
});

describe('scaffoldComponent (exported)', () => {
  it('returns an Effect when called with valid arguments', () => {
    expect(Effect.isEffect(scaffoldComponent('callback', 'MyCallback'))).toBe(true);
  });

  it('returns an Effect when called with an explicit directory', () => {
    expect(Effect.isEffect(scaffoldComponent('callback', 'MyCallback', '/some/path'))).toBe(true);
  });
});

describe('scaffoldComponent — directory parameter', () => {
  it('fails with GeneratorVersionError when directory has no .generator-version', async () => {
    const result = await runEither(
      scaffoldComponent('callback', 'MyCallback', tmpDir) as Effect.Effect<
        void,
        unknown,
        FileSystem.FileSystem
      >,
    );
    expect(Either.isLeft(result)).toBe(true);
    if (Either.isLeft(result)) {
      expect((result.left as { _tag: string })._tag).toBe('GeneratorVersionError');
    }
  });

  it('uses the explicit directory, not cwd', async () => {
    // otherDir has no .generator-version. If the directory param is respected,
    // the error path points into otherDir — not process.cwd().
    const otherDir = await mkdtemp(join(tmpdir(), 'ping-lf-other-'));
    try {
      const result = await runEither(
        scaffoldComponent('callback', 'MyCallback', otherDir) as Effect.Effect<
          void,
          unknown,
          FileSystem.FileSystem
        >,
      );
      expect(Either.isLeft(result)).toBe(true);
      if (Either.isLeft(result)) {
        const err = result.left as { _tag: string; path?: string };
        expect(err._tag).toBe('GeneratorVersionError');
        expect(err.path).toContain('ping-lf-other-');
      }
    } finally {
      await rm(otherDir, { recursive: true, force: true });
    }
  });

  it('expands tilde in the directory parameter', async () => {
    // ~/nonexistent-ping-lf-test should expand to homedir()/nonexistent-ping-lf-test.
    // The error path must contain homedir(), not a literal "~/".
    const result = await runEither(
      scaffoldComponent('callback', 'MyCallback', '~/nonexistent-ping-lf-test') as Effect.Effect<
        void,
        unknown,
        FileSystem.FileSystem
      >,
    );
    expect(Either.isLeft(result)).toBe(true);
    if (Either.isLeft(result)) {
      const err = result.left as { _tag: string; path?: string };
      expect(err._tag).toBe('GeneratorVersionError');
      expect(err.path).toContain(homedir());
      expect(err.path).not.toMatch(/^~\//);
    }
  });
});

describe('initProject (exported)', () => {
  it('returns an Effect when called with valid arguments', () => {
    const result = initProject({
      directory: './test-project',
      local: Option.none(),
      version: Option.none(),
    });
    expect(Effect.isEffect(result)).toBe(true);
  });
});

describe('MCP tools', () => {
  it('defines five tools with correct names', async () => {
    const { mcpToolkit } = await import('../src/mcp.js');
    const toolNames = Object.keys((mcpToolkit as { tools: Record<string, unknown> })['tools']);
    expect(toolNames.sort()).toEqual(
      ['generate_callback', 'generate_stage', 'init', 'list_releases', 'update'].sort(),
    );
  });

  it('mcpCommand is exported', async () => {
    const { mcpCommand } = await import('../src/mcp.js');
    expect(mcpCommand).toBeDefined();
  });
});

function executeTool<Result, Failure>(
  handle: (
    toolkit: Effect.Effect.Success<typeof mcpToolkit>,
  ) => Effect.Effect<Result, Failure, never>,
) {
  return mcpToolkit.pipe(Effect.provide(handlerLayer), Effect.flatMap(handle), Effect.scoped);
}

describe('MCP update tool handler', () => {
  it.effect('uses update preservation semantics for the complete sandbox', () =>
    Effect.gen(function* () {
      const sourceDir = join(tmpDir, 'source');
      const projectDir = join(tmpDir, 'project');
      yield* Effect.promise(() =>
        Promise.all([
          mkdir(join(sourceDir, 'custom/components/demo'), { recursive: true }),
          mkdir(join(projectDir, 'custom/components/demo'), { recursive: true }),
        ]),
      );
      yield* Effect.promise(() =>
        Promise.all([
          writeFile(
            join(projectDir, '.generator-version'),
            `${JSON.stringify({ version: '1.0.0', generatedAt: new Date().toISOString() })}\n`,
          ),
          writeFile(join(projectDir, 'custom/components/README.md'), '# Customer notes'),
          writeFile(join(projectDir, 'custom/components/demo/example.svelte'), 'customer demo'),
          writeFile(join(sourceDir, 'package.json'), '{"name":"updated-framework"}'),
          writeFile(join(sourceDir, 'custom/components/README.md'), '# Framework guide'),
          writeFile(join(sourceDir, 'custom/components/demo/example.svelte'), 'framework demo'),
          writeFile(join(sourceDir, 'custom/components/source-only.txt'), 'must not be added'),
        ]),
      );

      const result = yield* executeTool((toolkit) =>
        toolkit.handle('update', { directory: projectDir, local: sourceDir }),
      );

      expect(result.isFailure).toBe(false);
      yield* Effect.promise(async () => {
        await expect(
          readFile(join(projectDir, 'custom/components/README.md'), 'utf8'),
        ).resolves.toBe('# Customer notes');
        await expect(
          readFile(join(projectDir, 'custom/components/demo/example.svelte'), 'utf8'),
        ).resolves.toBe('customer demo');
        await expect(
          access(join(projectDir, 'custom/components/source-only.txt')),
        ).rejects.toThrow();
        await expect(readFile(join(projectDir, 'package.json'), 'utf8')).resolves.toBe(
          '{"name":"updated-framework"}',
        );
      });
    }),
  );
});

describe('MCP generation tool handlers', () => {
  beforeEach(async () => {
    await writeFile(
      join(tmpDir, '.generator-version'),
      `${JSON.stringify({ version: '1.0.0', generatedAt: new Date().toISOString() })}\n`,
    );
  });

  it.effect('generates a callback in the requested project', () =>
    Effect.gen(function* () {
      const result = yield* executeTool((toolkit) =>
        toolkit.handle('generate_callback', {
          name: 'MyCallback',
          directory: tmpDir,
        }),
      );
      const source = yield* Effect.promise(() =>
        readFile(
          join(tmpDir, 'custom/components/callbacks/my-callback/my-callback.svelte'),
          'utf8',
        ),
      );

      expect(result.isFailure).toBe(false);
      expect(source).toContain('MyCallback callback');
      expect(source).toContain("from 'login-framework'");
    }),
  );

  it.effect('generates a spaced stage name with curated contracts', () =>
    Effect.gen(function* () {
      const result = yield* executeTool((toolkit) =>
        toolkit.handle('generate_stage', {
          name: 'My Login Stage',
          directory: tmpDir,
        }),
      );
      const source = yield* Effect.promise(() =>
        readFile(
          join(tmpDir, 'custom/components/stages/my-login-stage/my-login-stage.svelte'),
          'utf8',
        ),
      );

      expect(result.isFailure).toBe(false);
      expect(result.encodedResult).toContain('My Login Stage');
      expect(source).toContain('Name: My Login Stage');
      expect(source).toContain("from 'login-framework'");
      expect(source).toContain('StageProps');
    }),
  );
});
