/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { describe, expect, it } from 'vitest';

import { createPlaceholderRewriter } from './placeholder-rewrite.utilities';

/**
 * Unit tests for the hosted-build rewrite pass:
 * customer source importing placeholder handles from the artifact's
 * placeholders module gets those imports rewritten to the external runtime
 * binding module; anything else referenced through the seam is rejected
 * atomically, never partially rewritten.
 */

const ARTIFACT_SPEC = '@forgerock/shared-artifact/placeholders';
const RUNTIME_SPEC = 'host:runtime-bindings';

function makeRewriter() {
  return createPlaceholderRewriter({
    placeholdersSpecifier: ARTIFACT_SPEC,
    runtimeModuleSpecifier: RUNTIME_SPEC,
  });
}

describe('placeholder rewrite pass', () => {
  it('rewrites a placeholder import to the external runtime binding', () => {
    const rewriter = makeRewriter();
    const source = [
      `import { CallbackMapper } from '${ARTIFACT_SPEC}';`,
      '',
      'export default { render: () => null };',
    ].join('\n');

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rewritten');
    if (result.kind !== 'rewritten') {
      return;
    }
    expect(result.placeholders).toEqual(['CallbackMapper']);
    expect(result.code).toContain(`import { CallbackMapper } from '${RUNTIME_SPEC}'`);
    expect(result.code).not.toContain(ARTIFACT_SPEC);
    expect(result.code).toContain('export default { render: () => null };');
  });

  it('leaves source without placeholder imports untouched', () => {
    const rewriter = makeRewriter();
    const source = [
      "import { Button } from '@forgerock/shared-artifact';",
      "import { createCallback } from '@forgerock/journey-client/types';",
      '',
      'export default { render: () => null };',
    ].join('\n');

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rewritten');
    if (result.kind !== 'rewritten') {
      return;
    }
    expect(result.placeholders).toEqual([]);
    expect(result.code).toBe(source);
  });

  it('rewrites the placeholder import inside a svelte script block', () => {
    const rewriter = makeRewriter();
    const source = [
      '<script lang="ts">',
      `  import { CallbackMapper } from '${ARTIFACT_SPEC}';`,
      "  export let title = '';",
      '</script>',
      '',
      '<h1>{title}</h1>',
    ].join('\n');

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rewritten');
    if (result.kind !== 'rewritten') {
      return;
    }
    expect(result.placeholders).toEqual(['CallbackMapper']);
    expect(result.code).toContain(`import { CallbackMapper } from '${RUNTIME_SPEC}'`);
    expect(result.code).toContain('<h1>{title}</h1>');
  });

  it('preserves a local alias when rewriting', () => {
    const rewriter = makeRewriter();
    const source = `import { CallbackMapper as Mapper } from '${ARTIFACT_SPEC}';`;

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rewritten');
    if (result.kind !== 'rewritten') {
      return;
    }
    expect(result.code).toContain(`import { CallbackMapper as Mapper } from '${RUNTIME_SPEC}'`);
  });

  it('rewrites every placeholder import statement in the source', () => {
    const rewriter = makeRewriter();
    const source = [
      `import { CallbackMapper } from '${ARTIFACT_SPEC}';`,
      `import { CallbackMapper as HeaderMapper } from '${ARTIFACT_SPEC}';`,
    ].join('\n');

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rewritten');
    if (result.kind !== 'rewritten') {
      return;
    }
    expect(result.placeholders).toEqual(['CallbackMapper']);
    expect(result.code).toContain(`import { CallbackMapper } from '${RUNTIME_SPEC}'`);
    expect(result.code).toContain(
      `import { CallbackMapper as HeaderMapper } from '${RUNTIME_SPEC}'`,
    );
  });

  it('rewrites a multi-line named import', () => {
    const rewriter = makeRewriter();
    const source = ['import {', '  CallbackMapper,', `} from '${ARTIFACT_SPEC}';`].join('\n');

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rewritten');
    if (result.kind !== 'rewritten') {
      return;
    }
    expect(result.placeholders).toEqual(['CallbackMapper']);
    expect(result.code).not.toContain(ARTIFACT_SPEC);
  });

  it('rejects an unknown placeholder name', () => {
    const rewriter = makeRewriter();
    const source = `import { NotAPlaceholder } from '${ARTIFACT_SPEC}';`;

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]?.kind).toBe('unknown-placeholder');
    expect(result.errors[0]?.message).toContain('NotAPlaceholder');
    expect(result.errors[0]?.message).toContain('CallbackMapper');
  });

  it('rejects the whole source when one name among several is unknown', () => {
    const rewriter = makeRewriter();
    const source = [
      `import { CallbackMapper } from '${ARTIFACT_SPEC}';`,
      `import { Nope } from '${ARTIFACT_SPEC}';`,
    ].join('\n');

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors.some((error) => error.message.includes('Nope'))).toBe(true);
  });

  it('collects every unknown placeholder across statements', () => {
    const rewriter = makeRewriter();
    const source = [
      `import { Nope } from '${ARTIFACT_SPEC}';`,
      `import { AlsoNope } from '${ARTIFACT_SPEC}';`,
    ].join('\n');

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors).toHaveLength(2);
  });

  it('rejects a default import of a placeholder', () => {
    const rewriter = makeRewriter();
    const source = `import CallbackMapper from '${ARTIFACT_SPEC}';`;

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors[0]?.kind).toBe('unsupported-import-form');
  });

  it('rejects a namespace import of the placeholders module', () => {
    const rewriter = makeRewriter();
    const source = `import * as Placeholders from '${ARTIFACT_SPEC}';`;

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors[0]?.kind).toBe('unsupported-import-form');
  });

  it('rejects inline type entries in a placeholder import', () => {
    const rewriter = makeRewriter();
    const source = `import { type CallbackMapperProps, CallbackMapper } from '${ARTIFACT_SPEC}';`;

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors[0]?.kind).toBe('unsupported-import-form');
  });

  it('leaves type-only placeholder imports untouched', () => {
    const rewriter = makeRewriter();
    const source = `import type { CallbackMapperProps } from '${ARTIFACT_SPEC}';`;

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rewritten');
    if (result.kind !== 'rewritten') {
      return;
    }
    expect(result.placeholders).toEqual([]);
    expect(result.code).toBe(source);
  });

  it('keeps neighboring imports untouched when rewriting', () => {
    const rewriter = makeRewriter();
    const neighbor = "import { Button } from '@forgerock/shared-artifact';";
    const source = [`import { CallbackMapper } from '${ARTIFACT_SPEC}';`, neighbor].join('\n');

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rewritten');
    if (result.kind !== 'rewritten') {
      return;
    }
    expect(result.code).toContain(neighbor);
  });

  it('ignores placeholder-looking import statements inside comments', () => {
    const rewriter = makeRewriter();
    const source = [
      `// import { Nope } from '${ARTIFACT_SPEC}';`,
      `/* import { AlsoNope } from '${ARTIFACT_SPEC}'; */`,
      `import { CallbackMapper } from '${ARTIFACT_SPEC}';`,
    ].join('\n');

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rewritten');
    if (result.kind !== 'rewritten') {
      return;
    }
    expect(result.placeholders).toEqual(['CallbackMapper']);
    expect(result.code).toContain('// import { Nope }');
    expect(result.code).toContain('/* import { AlsoNope }');
  });

  it('rejects an import statement the pass cannot cleanly match (inline comment)', () => {
    const rewriter = makeRewriter();
    const source = `import { /* note */ CallbackMapper } from '${ARTIFACT_SPEC}';`;

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors[0]?.kind).toBe('unrewritable-import');
  });

  it('rejects same-line consecutive import statements (semicolon-separated)', () => {
    const rewriter = makeRewriter();
    const source = [
      `import { Button } from '@forgerock/shared-artifact'; import { CallbackMapper } from '${ARTIFACT_SPEC}';`,
    ].join('\n');

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors[0]?.kind).toBe('unsupported-import-form');
    expect(result.errors[0]?.message).toContain('shares its line');
  });

  it('rejects an export-from re-export of a placeholder', () => {
    const rewriter = makeRewriter();
    const source = `export { CallbackMapper } from '${ARTIFACT_SPEC}';`;

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors[0]?.kind).toBe('unsupported-import-form');
    expect(result.errors[0]?.message).toContain('Re-exporting placeholders is not supported');
  });

  it('rejects an export-from statement the pass cannot cleanly match (inline comment)', () => {
    const rewriter = makeRewriter();
    const source = `export { /* note */ CallbackMapper } from '${ARTIFACT_SPEC}';`;

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors[0]?.kind).toBe('unrewritable-import');
  });

  it('leaves export-from statements of other modules untouched', () => {
    const rewriter = makeRewriter();
    const source = `export { Button } from '@forgerock/shared-artifact';`;

    const result = rewriter.rewrite(source);

    expect(result.kind).toBe('rewritten');
    if (result.kind !== 'rewritten') {
      return;
    }
    expect(result.code).toBe(source);
  });

  it('rejects a factory built with an empty placeholders specifier', () => {
    expect(() =>
      createPlaceholderRewriter({
        placeholdersSpecifier: '',
        runtimeModuleSpecifier: RUNTIME_SPEC,
      }),
    ).toThrowError(/placeholders specifier/i);
  });

  it('rejects a factory built with an empty runtime module specifier', () => {
    expect(() =>
      createPlaceholderRewriter({
        placeholdersSpecifier: ARTIFACT_SPEC,
        runtimeModuleSpecifier: '',
      }),
    ).toThrowError(/runtime module specifier/i);
  });
});
