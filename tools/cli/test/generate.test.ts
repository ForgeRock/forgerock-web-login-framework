import { NodeContext } from '@effect/platform-node';
import { it } from '@effect/vitest';
import { Effect } from 'effect';
import { Schema } from 'effect';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect } from 'vitest';

import {
  CallbackNameSchema,
  scaffoldComponent,
  StageNameSchema,
} from '../src/commands/generate.js';

/** Creates the minimal on-disk structure that `scaffoldComponent` requires. */
async function createMinimalProject(dir: string): Promise<void> {
  // .generator-version required by assertValidProject
  await writeFile(
    join(dir, '.generator-version'),
    JSON.stringify({ version: '1.0.0', generatedAt: new Date().toISOString() }) + '\n',
    'utf8',
  );
  // empty custom component dirs (scaffoldComponent scans these)
  await mkdir(join(dir, 'custom', 'components', 'callbacks'), { recursive: true });
  await mkdir(join(dir, 'custom', 'components', 'stages'), { recursive: true });
  // registry output dir (the framework's Vite plugin writes custom-registry.ts here)
  await mkdir(join(dir, 'lib', 'public', 'journey', '_utilities', 'registry'), {
    recursive: true,
  });
}

// ── Schema helpers ─────────────────────────────────────────────────────────

const decodeCallback = Schema.decodeSync(CallbackNameSchema);
const decodeStage = Schema.decodeSync(StageNameSchema);

// ── Template substitution integration tests ─────────────────────────────────

describe('scaffoldComponent — template substitution', () => {
  let tmpDir: string;

  beforeEach(async () => {
    const { mkdtemp } = await import('node:fs/promises');
    tmpDir = await mkdtemp(join(tmpdir(), 'ping-lf-gen-test-'));
    await createMinimalProject(tmpDir);
  });

  afterEach(async () => {
    await rm(tmpDir, { recursive: true, force: true });
  });

  it.effect('replaces __COMPONENT_NAME_PASCAL__ in callback template files', () =>
    Effect.gen(function* () {
      yield* scaffoldComponent('callback', 'MyCallback', tmpDir);

      const componentFile = join(
        tmpDir,
        'custom',
        'components',
        'callbacks',
        'my-callback',
        'my-callback.svelte',
      );
      const content = yield* Effect.promise(() => readFile(componentFile, 'utf8'));

      expect(content).not.toContain('__COMPONENT_NAME_PASCAL__');
      expect(content).toContain('MyCallback');
      expect(content).toContain('@forgerock/journey-client/types');
      expect(content).not.toContain('@forgerock/javascript-sdk');
    }).pipe(Effect.provide(NodeContext.layer)),
  );

  it.effect(
    'replaces __COMPONENT_NAME_PASCAL__ with toPascalCase(name) for stage names with spaces',
    () =>
      Effect.gen(function* () {
        yield* scaffoldComponent('stage', 'My Login Stage', tmpDir);

        const componentFile = join(
          tmpDir,
          'custom',
          'components',
          'stages',
          'my-login-stage',
          'my-login-stage.svelte',
        );
        const content = yield* Effect.promise(() => readFile(componentFile, 'utf8'));
        const utilityContent = yield* Effect.promise(() =>
          readFile(
            join(
              tmpDir,
              'custom',
              'components',
              'stages',
              'my-login-stage',
              'my-login-stage.utilities.ts',
            ),
            'utf8',
          ),
        );

        expect(content).not.toContain('__COMPONENT_NAME_PASCAL__');
        expect(utilityContent).toContain('formatMyLoginStageLabel');
        expect(content).toContain('Name: My Login Stage');
        expect(content).not.toContain('@forgerock/javascript-sdk');
      }).pipe(Effect.provide(NodeContext.layer)),
  );

  it.effect('replaces __COMPONENT_NAME_PASCAL__ in utilities.ts and utilities.test.ts', () =>
    Effect.gen(function* () {
      yield* scaffoldComponent('callback', 'JWTLogin', tmpDir);

      const utilsFile = join(
        tmpDir,
        'custom',
        'components',
        'callbacks',
        'jwt-login',
        'jwt-login.utilities.ts',
      );
      const testFile = join(
        tmpDir,
        'custom',
        'components',
        'callbacks',
        'jwt-login',
        'jwt-login.utilities.test.ts',
      );

      const [utils, test] = yield* Effect.promise(() =>
        Promise.all([readFile(utilsFile, 'utf8'), readFile(testFile, 'utf8')]),
      );

      expect(utils).not.toContain('__COMPONENT_NAME_PASCAL__');
      expect(utils).toContain('formatJWTLoginLabel');
      expect(test).not.toContain('__COMPONENT_NAME_PASCAL__');
      expect(test).toContain('formatJWTLoginLabel');
    }).pipe(Effect.provide(NodeContext.layer)),
  );
  it.effect('generates callback source against the curated prop contract', () =>
    Effect.gen(function* () {
      yield* scaffoldComponent('callback', 'MyCallback', tmpDir);

      const content = yield* Effect.promise(() =>
        readFile(
          join(tmpDir, 'custom', 'components', 'callbacks', 'my-callback', 'my-callback.svelte'),
          'utf8',
        ),
      );

      expect(content).toContain('CallbackProps');
      expect(content).toContain("from 'login-framework'");
      expect(content).toContain("from '@forgerock/journey-client/types'");
      expect(content).toContain('Do not add required props');
      expect(content).not.toContain('$login-framework');
    }).pipe(Effect.provide(NodeContext.layer)),
  );

  it.effect('generates stage source against the curated prop contract', () =>
    Effect.gen(function* () {
      yield* scaffoldComponent('stage', 'My Login Stage', tmpDir);

      const content = yield* Effect.promise(() =>
        readFile(
          join(tmpDir, 'custom', 'components', 'stages', 'my-login-stage', 'my-login-stage.svelte'),
          'utf8',
        ),
      );

      expect(content).toContain('StageProps');
      expect(content).toContain('StageMetadata');
      expect(content).toContain("from 'login-framework'");
      expect(content).toContain('submit={async () => form.submit()}');
      expect(content).toContain('Do not add required props');
      expect(content).not.toContain('styleStore');
      expect(content).not.toContain('$login-framework');
      expect(content).not.toContain('StageFormObject');
      expect(content).not.toContain('StageJourneyObject');
    }).pipe(Effect.provide(NodeContext.layer)),
  );

  it.effect('keeps host-only helpers in generated story and mock files', () =>
    Effect.gen(function* () {
      yield* scaffoldComponent('callback', 'MyCallback', tmpDir);
      yield* scaffoldComponent('stage', 'My Login Stage', tmpDir);

      const componentDirs = [
        join(tmpDir, 'custom', 'components', 'callbacks', 'my-callback'),
        join(tmpDir, 'custom', 'components', 'stages', 'my-login-stage'),
      ];

      yield* Effect.promise(async () => {
        for (const componentDir of componentDirs) {
          const files = await import('node:fs/promises').then((fs) => fs.readdir(componentDir));
          const supportFiles = files.filter(
            (file) => file.endsWith('.mock.ts') || file.endsWith('.story.svelte'),
          );

          for (const file of supportFiles) {
            const content = await readFile(join(componentDir, file), 'utf8');
            expect(content, `${file} uses the retired author facade`).not.toContain(
              '$login-framework',
            );
          }

          const mock = await readFile(
            join(
              componentDir,
              `${
                componentDir.includes('my-login-stage') ? 'my-login-stage' : 'my-callback'
              }.mock.ts`,
            ),
            'utf8',
          );
          expect(mock).toContain("from '$public/journey/_utilities/step.mock'");
        }
      });
    }).pipe(Effect.provide(NodeContext.layer)),
  );

  it.effect('generates complete stage story args with runtime form status', () =>
    Effect.gen(function* () {
      yield* scaffoldComponent('stage', 'My Login Stage', tmpDir);

      const stories = yield* Effect.promise(() =>
        readFile(
          join(
            tmpDir,
            'custom',
            'components',
            'stages',
            'my-login-stage',
            'my-login-stage.stories.js',
          ),
          'utf8',
        ),
      );

      expect(stories).toContain("status: 'ok'");
      expect(stories).toContain('configuredJourneys: configuredJourneysStore');
      expect(stories).toContain('redirect: fn()');
      expect(stories).not.toContain("status: ''");
    }).pipe(Effect.provide(NodeContext.layer)),
  );
});

describe('CallbackNameSchema', () => {
  describe('valid names — slug generation', () => {
    it('converts simple PascalCase', () => {
      expect(decodeCallback('MyCallback').slug).toBe('my-callback');
      expect(decodeCallback('DefaultLogin').slug).toBe('default-login');
    });

    it('handles acronyms at the end', () => {
      expect(decodeCallback('MyURL').slug).toBe('my-url');
      expect(decodeCallback('ParseJSON').slug).toBe('parse-json');
    });

    it('handles acronyms at the start', () => {
      expect(decodeCallback('JWTCallback').slug).toBe('jwt-callback');
      expect(decodeCallback('OTPLogin').slug).toBe('otp-login');
    });

    it('handles acronyms in the middle', () => {
      expect(decodeCallback('MyURLCallback').slug).toBe('my-url-callback');
      expect(decodeCallback('ParseJSONResponse').slug).toBe('parse-json-response');
    });

    it('handles single-segment names', () => {
      expect(decodeCallback('Login').slug).toBe('login');
    });

    it('does not mistake a single leading capital for an acronym run', () => {
      expect(decodeCallback('OAuth2Login').slug).toBe('oauth2-login');
    });

    it('preserves the original PascalCase name', () => {
      expect(decodeCallback('MyCallback').name).toBe('MyCallback');
    });
  });

  describe('invalid names — Java class names only', () => {
    const reject = (name: string) => expect(() => decodeCallback(name)).toThrow();

    it('rejects empty string', () => reject(''));
    it('rejects single character', () => reject('A'));

    it('rejects names starting with lowercase', () => {
      reject('myCallback');
      reject('callback');
    });

    it('rejects names starting with a digit', () => reject('2FA'));

    it('rejects names with spaces or special characters', () => {
      reject('My Callback');
      reject('My-Callback');
      reject('My/Callback');
      reject('My.Callback');
      reject('../evil');
    });
  });
});

describe('StageNameSchema', () => {
  describe('valid names — AM stage names are arbitrary strings', () => {
    it('accepts PascalCase (common AM convention)', () => {
      expect(decodeStage('DefaultLogin').name).toBe('DefaultLogin');
      expect(decodeStage('DefaultLogin').slug).toBe('default-login');
    });

    it('hyphenates PascalCase stage names at word boundaries', () => {
      expect(decodeStage('MyCustomStage').slug).toBe('my-custom-stage');
    });

    it('accepts names with spaces', () => {
      expect(decodeStage('My Login Stage').slug).toBe('my-login-stage');
      expect(decodeStage('My Login Stage').name).toBe('My Login Stage');
    });

    it('accepts names with hyphens', () => {
      expect(decodeStage('my-login').slug).toBe('my-login');
    });

    it('accepts names with mixed separators', () => {
      expect(decodeStage('OTP Login').slug).toBe('otp-login');
    });

    it('hyphenates acronym runs in PascalCase stage names', () => {
      expect(decodeStage('JWTLoginStage').slug).toBe('jwt-login-stage');
    });

    it('handles digit-adjacent acronym boundaries', () => {
      expect(decodeStage('OAuth2Login').slug).toBe('oauth2-login');
      expect(decodeStage('SAML2Stage').slug).toBe('saml2-stage');
    });

    it('preserves the original name', () => {
      expect(decodeStage('My Stage').name).toBe('My Stage');
    });
  });

  describe('invalid names — path traversal and empty strings rejected', () => {
    const reject = (name: string) => expect(() => decodeStage(name)).toThrow();

    it('rejects empty string', () => reject(''));
    it('rejects single character with no letters', () => reject('1'));
    it('rejects path traversal', () => {
      reject('../evil');
      reject('..\\evil');
    });
    it('rejects newlines', () => reject('My\nStage'));
    it('rejects null bytes', () => reject('My\x00Stage'));
  });
});
