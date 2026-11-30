/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import { describe, expect, it } from 'vitest';

import {
  checkCustomImports,
  isExcludedFromCustomImports,
  parseCustomImports,
  scanCustomComponents,
} from './custom-imports';

import type { CustomImportViolationKind } from './custom-imports';

const projectRoot = resolve(import.meta.dirname, '..');
const customRoot = resolve(projectRoot, 'custom/components');

/** Checks one import statement against a customer file at `custom/components/<dir>`. */
const checkOne = (specifier: string, importerDir: string, isTypeOnly = false) =>
  checkCustomImports({
    imports: parseCustomImports(
      isTypeOnly ? `import type { X } from '${specifier}';` : `import { X } from '${specifier}';`,
    ),
    importerDir: resolve(customRoot, importerDir),
    customRoot,
  });

describe('parseCustomImports', () => {
  it('parses a named import with its specifier', () => {
    const imports = parseCustomImports(`import { Stacked } from 'login-framework';`);
    expect(imports).toEqual([
      { specifier: 'login-framework', isTypeOnly: false, kind: 'import', line: 1 },
    ]);
  });

  it('parses an inline type-only specifier as type-only', () => {
    const imports = parseCustomImports(
      `import { type NameCallback } from '@forgerock/journey-client/types';`,
    );
    expect(imports).toEqual([
      {
        specifier: '@forgerock/journey-client/types',
        isTypeOnly: true,
        kind: 'import',
        line: 1,
      },
    ]);
  });

  it('parses an `import type` declaration as type-only', () => {
    const imports = parseCustomImports(
      `import type { CustomWrapperProps } from 'login-framework';`,
    );
    expect(imports).toEqual([
      { specifier: 'login-framework', isTypeOnly: true, kind: 'import', line: 1 },
    ]);
  });

  it('parses a bare default import', () => {
    const imports = parseCustomImports(`import Svelte from 'svelte';`);
    expect(imports).toEqual([{ specifier: 'svelte', isTypeOnly: false, kind: 'import', line: 1 }]);
  });

  it('parses a re-export from another module as an export declaration', () => {
    const imports = parseCustomImports(`export { AppConfig } from '$core/constants';`);
    expect(imports).toEqual([
      { specifier: '$core/constants', isTypeOnly: false, kind: 'export-from', line: 1 },
    ]);
  });

  it('parses a dynamic import call', () => {
    const imports = parseCustomImports(`const mod = import('$core/style.store');`);
    expect(imports).toEqual([
      { specifier: '$core/style.store', isTypeOnly: false, kind: 'dynamic', line: 1 },
    ]);
  });

  it('ignores imports inside block and line comments', () => {
    const imports = parseCustomImports(`
/**
 * import { X } from '$core/constants';
 */
// import { Y } from '$journey/journey.store';
import { T } from 'login-framework';
`);
    expect(imports).toEqual([
      { specifier: 'login-framework', isTypeOnly: false, kind: 'import', line: 6 },
    ]);
  });

  it('ignores import-like text inside string literals', () => {
    const imports = parseCustomImports(`const message = "import { X } from '$core/constants';";`);
    expect(imports).toEqual([]);
  });

  it('parses a side-effect-only import', () => {
    const imports = parseCustomImports(`import './theme.css';`);
    expect(imports).toEqual([
      { specifier: './theme.css', isTypeOnly: false, kind: 'import', line: 1 },
    ]);
  });

  it('strips a UTF-8 BOM so the first import is parsed', () => {
    // Built from its char code: a literal BOM trips ESLint's
    // no-irregular-whitespace rule.
    const source = `${String.fromCharCode(0xfeff)}import { X } from '$core/style.store';`;
    const imports = parseCustomImports(source);
    expect(imports).toEqual([
      { specifier: '$core/style.store', isTypeOnly: false, kind: 'import', line: 1 },
    ]);
  });

  it('catches a forbidden import inside a Svelte script block (whole-file TS parse)', () => {
    // Contract shape: a `.svelte` file's `<script>` block is ordinary
    // TypeScript to the parser, so a forbidden alias import there fails.
    const imports = parseCustomImports(
      [
        '<script lang="ts">',
        "  import { styleStore } from '$core/style.store';",
        '</script>',
        '',
        '<div>markup</div>',
      ].join('\n'),
    );
    expect(imports).toEqual([
      { specifier: '$core/style.store', isTypeOnly: false, kind: 'import', line: 2 },
    ]);
  });

  it('catches a forbidden dynamic import written in Svelte markup expression text', () => {
    // Contract shape: markup expression text with `<` and `{}` still yields
    // the dynamic import record to the whole-file parse (the spike showed
    // the baseline parse flags `{#await import(...)}` shapes).
    const imports = parseCustomImports(
      [
        '<script lang="ts">',
        "  import { Button } from 'login-framework';",
        '</script>',
        '',
        "{#await import('$core/style.store') then mod}",
        '  <p>{mod.styleStore}</p>',
        '{/await}',
      ].join('\n'),
    );
    const dynamic = imports.filter((importEntry) => importEntry.kind === 'dynamic');
    expect(dynamic).toHaveLength(1);
    expect(dynamic[0]?.specifier).toBe('$core/style.store');
  });
});

describe('checkCustomImports (forbidden aliases)', () => {
  it.each([
    ['$core/style.store', 'layout'],
    ['$core', 'stages/login'],
    ['$components/primitives/button/button.svelte', 'callbacks/name'],
    ['$journey/journey.store', 'stages/login'],
    ['$journey/_utilities/step.utilities', 'callbacks/name'],
    ['$locales/us/en', 'layout'],
  ])('fails the internal alias %s from a customer file', (specifier, importerDir) => {
    const violations = checkOne(specifier, importerDir);
    expect(violations).toHaveLength(1);
    expect(violations[0]?.kind).toBe('forbidden-alias');
    expect(violations[0]?.specifier).toBe(specifier);
  });

  it('fails an unknown $-alias the same way (fail closed)', () => {
    const violations = checkOne('$widget/internals', 'stages/login');
    expect(violations[0]?.kind).toBe('forbidden-alias');
  });

  it('fails an internal alias even when imported type-only', () => {
    const violations = checkOne('$core/style.store', 'layout', true);
    expect(violations[0]?.kind).toBe('forbidden-alias');
  });

  it('fails a dynamic import of an internal alias', () => {
    const violations = checkCustomImports({
      imports: parseCustomImports(`const mod = import('$core/style.store');`),
      importerDir: resolve(customRoot, 'stages/login'),
      customRoot,
    });
    expect(violations[0]?.kind).toBe('forbidden-alias');
  });

  it('allows the curated surface specifier login-framework (bare name, the entry point)', () => {
    expect(checkOne('login-framework', 'layout')).toEqual([]);
    expect(checkOne('login-framework', 'stages/login', true)).toEqual([]);
  });

  it('forbids the $login-framework alias form (renamed to the bare specifier)', () => {
    // The old $-alias is gone: a customer file still importing it fails like
    // any other unknown alias (fail closed), and templates/docs all use the
    // bare name.
    const violations = checkOne('$login-framework', 'layout');
    expect(violations).toHaveLength(1);
    expect(violations[0]?.kind).toBe('forbidden-alias');
    expect(violations[0]?.specifier).toBe('$login-framework');
  });

  it('keeps the storybook subpath out of the allowed surface forms', () => {
    // The surface directory split: `login-framework/storybook` is a second
    // entry point of the curated surface, exempt-file-only. The pure checker
    // has no file context, so from its view the subpath is never allowed
    // here; the wholesale exemption for stories/mocks/tests happens at file
    // level (isExcludedFromCustomImports), before the checker runs.
    const violations = checkOne('login-framework/storybook', 'layout');
    expect(violations).toHaveLength(1);
    expect(violations[0]?.kind).toBe('forbidden-storybook-entry');
  });

  it('allows the customer-directory alias $custom', () => {
    expect(checkOne('$custom/stages/login/login.svelte', 'layout')).toEqual([]);
  });

  it('allows bare external packages (svelte, storybook, other npm)', () => {
    expect(checkOne('svelte', 'layout')).toEqual([]);
    expect(checkOne('svelte/store', 'stages/login')).toEqual([]);
    expect(checkOne('storybook/test', 'layout')).toEqual([]);
  });
});

describe('checkCustomImports (journey-client contract)', () => {
  it('allows the type-only journey-client types contract', () => {
    expect(checkOne('@forgerock/journey-client/types', 'stages/login', true)).toEqual([]);
    expect(
      checkCustomImports({
        imports: parseCustomImports(
          `import { type NameCallback } from '@forgerock/journey-client/types';`,
        ),
        importerDir: resolve(customRoot, 'callbacks/name'),
        customRoot,
      }),
    ).toEqual([]);
  });

  it('fails a runtime import of the journey-client package root', () => {
    const violations = checkOne('@forgerock/journey-client', 'callbacks/name');
    expect(violations).toHaveLength(1);
    expect(violations[0]?.kind).toBe('forbidden-external');
  });

  it('fails a runtime import of a journey-client subpath', () => {
    expect(checkOne('@forgerock/journey-client/webauthn', 'callbacks/name')[0]?.kind).toBe(
      'forbidden-external',
    );
  });

  it('fails a runtime (non-type) import of the types subpath', () => {
    const violations = checkOne('@forgerock/journey-client/types', 'stages/login');
    expect(violations[0]?.kind).toBe('forbidden-external');
  });

  it('fails a re-export from the journey-client package root', () => {
    const violations = checkCustomImports({
      imports: parseCustomImports(`export { callbackType } from '@forgerock/journey-client';`),
      importerDir: resolve(customRoot, 'callbacks/name'),
      customRoot,
    });
    expect(violations[0]?.kind).toBe('forbidden-external');
  });
});

describe('checkCustomImports (internal framework-core package)', () => {
  it('fails a bare subpath import of the private framework package', () => {
    // framework-core is the framework's internal compile contract (the dist
    // trees the package build emits), not a customer surface: customer source
    // imports the curated login-framework module instead.
    const violations = checkOne('framework-core/dist/journey/journey.store.js', 'stages/login');
    expect(violations).toHaveLength(1);
    expect(violations[0]?.kind).toBe('forbidden-internal-package');
    expect(violations[0]?.specifier).toBe('framework-core/dist/journey/journey.store.js');
  });

  it('fails a bare import of the package root', () => {
    const violations = checkOne('framework-core', 'layout');
    expect(violations).toHaveLength(1);
    expect(violations[0]?.kind).toBe('forbidden-internal-package');
  });

  it('fails a type-only import of the private package the same way', () => {
    // The package is private (never published), so even its types are not a
    // customer contract.
    expect(checkOne('framework-core/dist/journey/journey.store.js', 'layout', true)[0]?.kind).toBe(
      'forbidden-internal-package',
    );
    expect(checkOne('framework-core', 'layout', true)[0]?.kind).toBe('forbidden-internal-package');
  });

  it('fails a re-export from the private package', () => {
    const violations = checkCustomImports({
      imports: parseCustomImports(`export { styleStore } from 'framework-core/dist/style.store';`),
      importerDir: resolve(customRoot, 'layout'),
      customRoot,
    });
    expect(violations).toHaveLength(1);
    expect(violations[0]?.kind).toBe('forbidden-internal-package');
  });

  it('still allows ordinary bare npm packages', () => {
    // Guard against over-matching: only the framework-core prefix is banned.
    expect(checkOne('svelte', 'layout')).toEqual([]);
    expect(checkOne('svelte/store', 'stages/login')).toEqual([]);
    expect(checkOne('qrcode', 'callbacks/name')).toEqual([]);
    expect(checkOne('zod', 'layout')).toEqual([]);
  });

  it('fails a dynamic import of the private package', () => {
    const violations = checkCustomImports({
      imports: parseCustomImports(`const mod = import('framework-core/dist/style.store');`),
      importerDir: resolve(customRoot, 'stages/login'),
      customRoot,
    });
    expect(violations).toHaveLength(1);
    expect(violations[0]?.kind).toBe('forbidden-internal-package');
  });
});

describe('checkCustomImports (relative escapes)', () => {
  it('fails a relative import that escapes custom/components/', () => {
    const violations = checkOne('../../core/style.store', 'layout');
    expect(violations).toHaveLength(1);
    expect(violations[0]?.kind).toBe('relative-escape');
  });

  it('fails a deep relative escape from a nested directory', () => {
    expect(checkOne('../../../../core/journey/journey.store', 'stages/login')[0]?.kind).toBe(
      'relative-escape',
    );
  });

  it('allows a relative import inside custom/components/', () => {
    expect(checkOne('./login.svelte', 'stages/login')).toEqual([]);
    expect(checkOne('../shared/helpers', 'callbacks/name')).toEqual([]);
  });

  it('fails a type-only relative escape', () => {
    const violations = checkOne('../../core/interfaces', 'layout', true);
    expect(violations[0]?.kind).toBe('relative-escape');
  });

  it('fails a $custom specifier whose escape only appears after alias resolution', () => {
    // $custom/... passes the alias allowlist, so the violation can surface
    // only when the rest of the specifier resolves against the custom root.
    const violations = checkOne('$custom/..', 'layout');
    expect(violations).toHaveLength(1);
    expect(violations[0]?.kind).toBe('relative-escape');
  });

  it('fails a $custom traversal climbing out through two levels', () => {
    const violations = checkOne('$custom/../../core/journey/journey.store', 'stages/login');
    expect(violations).toHaveLength(1);
    expect(violations[0]?.kind).toBe('relative-escape');
    expect(violations[0]?.specifier).toBe('$custom/../../core/journey/journey.store');
  });
});

describe('checkCustomImports (storybook entry point)', () => {
  // CCAPI-1: the surface's storybook helpers live behind a second entry
  // point (`login-framework/storybook`) that only exempt files (stories,
  // mocks, tests) may import. A production file importing the subpath fails
  // with a dedicated violation kind; the full surface entry stays allowed.
  it('fails a production import of login-framework/storybook', () => {
    const violations = checkOne('login-framework/storybook', 'stages/login');
    expect(violations).toHaveLength(1);
    expect(violations[0]?.kind).toBe('forbidden-storybook-entry');
    expect(violations[0]?.specifier).toBe('login-framework/storybook');
  });

  it('fails the storybook subpath even when imported type-only', () => {
    expect(checkOne('login-framework/storybook', 'layout', true)[0]?.kind).toBe(
      'forbidden-storybook-entry',
    );
  });

  it('fails a dynamic import of the storybook subpath', () => {
    const violations = checkCustomImports({
      imports: parseCustomImports(`const mod = import('login-framework/storybook');`),
      importerDir: resolve(customRoot, 'stages/login'),
      customRoot,
    });
    expect(violations[0]?.kind).toBe('forbidden-storybook-entry');
  });

  it('fails a re-export from the storybook subpath', () => {
    const violations = checkCustomImports({
      imports: parseCustomImports(`export { createJourneyStep } from 'login-framework/storybook';`),
      importerDir: resolve(customRoot, 'callbacks/name'),
      customRoot,
    });
    expect(violations[0]?.kind).toBe('forbidden-storybook-entry');
  });

  it('does not confuse the storybook subpath with the surface root (collision guard)', () => {
    // A bare npm package named `login-framework-something`, or a subpath like
    // `login-framework/storybook2`, is NOT the storybook entry. The exact-
    // subpath match keeps the allowlist narrow: only the exact entry is
    // storybook-only, every other bare specifier stays an ordinary npm import.
    expect(checkOne('login-framework-storybook', 'layout')).toEqual([]);
    expect(checkOne('login-framework/storybook-extra', 'layout')).toEqual([]);
    expect(checkOne('some-package/login-framework/storybook', 'layout')).toEqual([]);
  });
});

describe('checkCustomImports (violation detail)', () => {
  it('reports the source line of the offending import', () => {
    const violations = checkCustomImports({
      imports: parseCustomImports(
        `import { T } from 'login-framework';\nimport { styleStore } from '$core/style.store';`,
      ),
      importerDir: resolve(customRoot, 'layout'),
      customRoot,
    });
    expect(violations).toHaveLength(1);
    expect(violations[0]?.line).toBe(2);
  });

  it('reports every violation in one file, not just the first', () => {
    const violations = checkCustomImports({
      imports: parseCustomImports(`
import { styleStore } from '$core/style.store';
import { callbackType } from '@forgerock/journey-client';
import { missing } from '$journey/journey.store';
`),
      importerDir: resolve(customRoot, 'stages/login'),
      customRoot,
    });
    expect(violations.map((violation) => violation.kind)).toEqual([
      'forbidden-alias',
      'forbidden-external',
      'forbidden-alias',
    ]);
  });
});

describe('isExcludedFromCustomImports', () => {
  it('excludes the curated surface files (they re-export internals by design)', () => {
    expect(isExcludedFromCustomImports('login-framework/index.ts')).toBe(true);
    expect(isExcludedFromCustomImports('login-framework/storybook.ts')).toBe(true);
  });

  it('excludes Storybook story and mock files', () => {
    expect(isExcludedFromCustomImports('stages/login/login.stories.js')).toBe(true);
    expect(isExcludedFromCustomImports('stages/login/login.story.svelte')).toBe(true);
    expect(isExcludedFromCustomImports('stages/login/login.mock.ts')).toBe(true);
    expect(isExcludedFromCustomImports('callbacks/name/name.stories.ts')).toBe(true);
  });

  it('excludes test files and declarations', () => {
    expect(isExcludedFromCustomImports('stages/login/login.test.ts')).toBe(true);
    expect(isExcludedFromCustomImports('stages/login/login.d.ts')).toBe(true);
  });

  it('keeps production component and utility files', () => {
    expect(isExcludedFromCustomImports('layout/header.svelte')).toBe(false);
    expect(isExcludedFromCustomImports('stages/login/login.svelte')).toBe(false);
    expect(isExcludedFromCustomImports('stages/login/helpers.utilities.ts')).toBe(false);
    expect(isExcludedFromCustomImports('callbacks/name/name.ts')).toBe(false);
  });
});

describe('scanCustomComponents (real tree)', () => {
  it('finds zero violations in the checked-in custom/components/ tree', () => {
    const files = scanCustomComponents(projectRoot);
    expect(files).toEqual([]);
  });

  it('excluded files are not part of the scan (demo stories use internals legitimately)', () => {
    // The demo story files import $core/$journey directly; they compile only
    // inside Storybook. The scan must therefore cover only production files.
    const excludedFiles = [
      'custom/components/demo/callbacks/custom-name/custom-name.mock.ts',
      'custom/components/demo/callbacks/custom-name/custom-name.story.svelte',
      'custom/components/demo/stages/custom-login/custom-login.mock.ts',
      'custom/components/demo/stages/custom-login/custom-login.story.svelte',
    ];
    for (const file of excludedFiles) {
      expect(isExcludedFromCustomImports(file), file).toBe(true);
    }
    expect(isExcludedFromCustomImports('login-framework/index.ts')).toBe(true);
  });

  it('flags a forbidden import in a production file inside a fixture tree', () => {
    // Negative sweep fixture: a real file on disk with a forbidden import
    // must be caught by the scanner, not only by the pure checker.
    const fixtureRoot = mkdtempSync(join(tmpdir(), 'custom-imports-'));
    try {
      mkdirSync(join(fixtureRoot, 'custom/components/stages/broken'), { recursive: true });
      writeFileSync(
        join(fixtureRoot, 'custom/components/stages/broken/broken.svelte'),
        `<script lang="ts">\n  import { styleStore } from '$core/style.store';\n</script>\n`,
      );
      const files = scanCustomComponents(fixtureRoot);
      expect(files).toHaveLength(1);
      expect(files[0]?.file).toContain('broken.svelte');
      expect(files[0]?.violations[0]?.kind).toBe('forbidden-alias');
    } finally {
      rmSync(fixtureRoot, { recursive: true, force: true });
    }
  });

  it('sweeps every CCAPI-1 forbidden category from real files on disk', () => {
    // Negative fixtures, one per CCAPI-1 category (Confluence 3612181504,
    // "Prohibited imports"): a production customer file on disk importing
    // each forbidden import form must fail the sweep. Each fixture is a
    // standalone temp project so the categories cannot mask each other.
    const cases: readonly {
      readonly label: string;
      readonly specifier: string;
      readonly kind: CustomImportViolationKind;
      readonly typeOnly?: boolean;
    }[] = [
      { label: 'core alias', specifier: '$core/style.store', kind: 'forbidden-alias' },
      { label: 'journey alias', specifier: '$journey/journey.store', kind: 'forbidden-alias' },
      {
        label: 'components alias',
        specifier: '$components/primitives/button/button.svelte',
        kind: 'forbidden-alias',
      },
      { label: 'locales alias', specifier: '$locales/us/en', kind: 'forbidden-alias' },
      {
        label: 'old surface alias',
        specifier: '$login-framework',
        kind: 'forbidden-alias',
      },
      {
        label: 'private package',
        specifier: 'framework-core/dist/style.store',
        kind: 'forbidden-internal-package',
      },
      {
        label: 'runtime journey-client',
        specifier: '@forgerock/journey-client',
        kind: 'forbidden-external',
      },
      {
        label: 'storybook entry in production code',
        specifier: 'login-framework/storybook',
        kind: 'forbidden-storybook-entry',
      },
      {
        label: 'relative escape',
        specifier: '../../../core/style.store',
        kind: 'relative-escape',
      },
    ];
    for (const { label, specifier, kind, typeOnly } of cases) {
      const fixtureRoot = mkdtempSync(join(tmpdir(), 'custom-imports-category-'));
      try {
        mkdirSync(join(fixtureRoot, 'custom/components/callbacks/fixture'), { recursive: true });
        const importLine = typeOnly
          ? `  import type { X } from '${specifier}';`
          : `  import { X } from '${specifier}';`;
        writeFileSync(
          join(fixtureRoot, 'custom/components/callbacks/fixture/fixture.svelte'),
          `<script lang="ts">\n${importLine}\n</script>\n`,
        );
        const files = scanCustomComponents(fixtureRoot);
        expect(files, label).toHaveLength(1);
        expect(files[0]?.violations[0]?.kind, label).toBe(kind);
      } finally {
        rmSync(fixtureRoot, { recursive: true, force: true });
      }
    }
  });

  it('passes a positive fixture that imports only the SDK entry point', () => {
    // The positive CCAPI-1 fixture: a realistic production component using
    // only the curated surface entry (runtime + type imports), a relative
    // sibling, bare npm, and the type-only Journey Client contract. The sweep
    // must find nothing.
    const fixtureRoot = mkdtempSync(join(tmpdir(), 'custom-imports-positive-'));
    try {
      mkdirSync(join(fixtureRoot, 'custom/components/stages/fixture'), { recursive: true });
      writeFileSync(
        join(fixtureRoot, 'custom/components/stages/fixture/shared-label.svelte'),
        '<span />',
      );
      writeFileSync(
        join(fixtureRoot, 'custom/components/stages/fixture/positive.svelte'),
        [
          '<script lang="ts">',
          "  import { Alert, Button, Form, interpolate } from 'login-framework';",
          "  import type { CallbackMetadata, JourneyStep, Maybe, StageFormObject } from 'login-framework';",
          "  import type { NameCallback } from '@forgerock/journey-client/types';",
          "  import { get } from 'svelte/store';",
          "  import Label from './shared-label.svelte';",
          '',
          '  export let step: Maybe<JourneyStep> = undefined;',
          '  export let form: Maybe<StageFormObject> = undefined;',
          '',
          '  const callbacks: Maybe<CallbackMetadata[]> = undefined;',
          '  const nameCallback = callbacks?.[0] as Maybe<NameCallback>;',
          '</script>',
          '',
          '<Form onSubmitWhenValid={form?.submit}>',
          '  <Label>{interpolate(nameCallback?.label ?? "Sign In", null)}</Label>',
          '  <Button type="submit">Go</Button>',
          '</Form>',
        ].join('\n'),
      );
      const files = scanCustomComponents(fixtureRoot);
      expect(files).toEqual([]);
    } finally {
      rmSync(fixtureRoot, { recursive: true, force: true });
    }
  });
});
