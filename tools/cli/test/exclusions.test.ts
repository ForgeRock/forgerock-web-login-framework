import { describe, expect, it } from 'vitest';

import { isExcluded, isSandboxPath } from '../src/config/exclusions.js';

describe('isExcluded', () => {
  it('excludes known files', () => {
    expect(isExcluded('.env')).toBe(true);
    expect(isExcluded('apps/login-app/.env')).toBe(true);
    expect(isExcluded('.gitignore')).toBe(true);
    expect(isExcluded('pnpm-lock.yaml')).toBe(true);
    expect(isExcluded('CLAUDE.md')).toBe(true);
    expect(isExcluded('.generator-version')).toBe(true);
    expect(isExcluded('tsconfig.json')).toBe(true);
  });

  it('excludes directory entries themselves (not just their contents)', () => {
    expect(isExcluded('.git')).toBe(true);
    expect(isExcluded('.github')).toBe(true);
    expect(isExcluded('.changeset')).toBe(true);
    expect(isExcluded('.husky')).toBe(true);
    expect(isExcluded('.vscode')).toBe(true);
    expect(isExcluded('.svelte-kit')).toBe(true);
    expect(isExcluded('node_modules')).toBe(true);
    expect(isExcluded('storybook-static')).toBe(true);
    expect(isExcluded('specs')).toBe(true);
  });

  it('excludes known directory prefixes (files inside excluded dirs)', () => {
    expect(isExcluded('.git/HEAD')).toBe(true);
    expect(isExcluded('node_modules/react/index.js')).toBe(true);
    expect(isExcluded('.github/workflows/ci.yml')).toBe(true);
    expect(isExcluded('storybook-static/index.html')).toBe(true);
  });

  it('excludes the entire tools/ directory from customer projects', () => {
    expect(isExcluded('tools')).toBe(true);
    expect(isExcluded('tools/cli/src/main.ts')).toBe(true);
    expect(isExcluded('tools/cli/package.json')).toBe(true);
    expect(isExcluded('tools/cli/dist/src/main.js')).toBe(true);
    expect(isExcluded('tools/cli/node_modules/foo')).toBe(true);
  });

  it('excludes nested node_modules in workspaces', () => {
    expect(isExcluded('apps/login-app/node_modules')).toBe(true);
    expect(isExcluded('apps/login-app/node_modules/react/index.js')).toBe(true);
    expect(isExcluded('packages/login-widget/node_modules')).toBe(true);
    expect(isExcluded('e2e/node_modules')).toBe(true);
  });

  it('excludes framework-internal root files', () => {
    expect(isExcluded('seed.spec.ts')).toBe(true);
    expect(isExcluded('CONTRIBUTING.md')).toBe(true);
    expect(isExcluded('TESTING.md')).toBe(true);
    expect(isExcluded('bashrc')).toBe(true);
    expect(isExcluded('docker-compose.yml')).toBe(true);
    expect(isExcluded('Dockerfile')).toBe(true);
    expect(isExcluded('release.tar.gz')).toBe(true);
  });

  it('excludes paths matching patterns', () => {
    expect(isExcluded('.env.production')).toBe(true);
    expect(isExcluded('.env.local')).toBe(true);
    expect(isExcluded('packages/login-widget/dist/index.d.ts')).toBe(true);
  });

  it('does not exclude files on the allowlist', () => {
    expect(isExcluded('.env.example')).toBe(false);
    expect(isExcluded('.env.docker.example')).toBe(false);
  });

  it('does not exclude normal source files', () => {
    expect(isExcluded('packages/login-widget/src/lib/index.svelte')).toBe(false);
    expect(isExcluded('lib/internal/journey/_utilities/stage-mapper.effects.ts')).toBe(false);
    expect(isExcluded('custom/components/README.md')).toBe(false);
    expect(isExcluded('README.md')).toBe(false);
  });
});

describe('isSandboxPath', () => {
  it.each([
    'custom',
    'custom/components/README.md',
    'custom/components/demo/example.svelte',
    'custom/components/future-file.txt',
    'custom/theme/tokens.json',
    'custom\\components\\callbacks\\callback.svelte',
  ])('matches the complete customer sandbox: %s', (relativePath) => {
    expect(isSandboxPath(relativePath)).toBe(true);
  });

  it.each(['customize/file.ts', 'src/custom/file.ts', 'packages/custom/file.ts'])(
    'does not match paths outside the sandbox: %s',
    (relativePath) => {
      expect(isSandboxPath(relativePath)).toBe(false);
    },
  );
});
