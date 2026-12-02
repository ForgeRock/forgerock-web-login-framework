/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { describe, expect, it } from 'vitest';

import { createComponentValidator } from './component-validation.utilities';

/**
 * Unit tests for the hosted-build validation set over the artifact's
 * placeholder seam: malformed component exports, duplicate override targets,
 * unknown/unsupported targets, forbidden imports, and prop-contract
 * mismatches — each reported as a clear, editor-safe error, never a thrown
 * exception or a silent pass.
 */

const ARTIFACT_SPEC = '@forgerock/shared-artifact';

function makeValidator(overrides: Partial<Parameters<typeof createComponentValidator>[0]> = {}) {
  return createComponentValidator({
    artifactSpecifier: ARTIFACT_SPEC,
    ...overrides,
  });
}

const VALID_EXPORT = [
  '<script lang="ts">',
  `  import { CallbackMapper } from '${ARTIFACT_SPEC}/placeholders';`,
  '  export let callback;',
  '  export let submit;',
  '</script>',
  '',
  '<CallbackMapper {callback} {submit} />',
].join('\n');

describe('component validation: unknown/unsupported targets', () => {
  it('accepts a component importing a declared placeholder', () => {
    const validator = makeValidator();
    const result = validator.validate(VALID_EXPORT, 'step.svelte');

    expect(result.kind).toBe('accepted');
  });

  it('rejects an import of a name outside the closed placeholder set', () => {
    const validator = makeValidator();
    const source = `import { NotAPlaceholder } from '${ARTIFACT_SPEC}/placeholders';`;
    const result = validator.validate(source, 'step.svelte');

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors.some((error) => error.kind === 'unknown-target')).toBe(true);
    expect(result.errors[0]?.message).toContain('NotAPlaceholder');
    expect(result.errors[0]?.message).toContain('CallbackMapper');
  });

  it('rejects an import of an internal alias (journey internals)', () => {
    const validator = makeValidator();
    const source = `import CallbackMapper from '$journey/_utilities/callback-mapper.svelte';`;
    const result = validator.validate(source, 'step.svelte');

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors[0]?.kind).toBe('forbidden-import');
    expect(result.errors[0]?.message).toContain('$journey');
  });
});

describe('component validation: forbidden imports', () => {
  it('allows the artifact, svelte, and type-only journey-client imports', () => {
    const validator = makeValidator();
    const source = [
      `import { CallbackMapper } from '${ARTIFACT_SPEC}/placeholders';`,
      "import { onMount } from 'svelte';",
      "import { writable } from 'svelte/store';",
      "import type { JourneyStep } from '@forgerock/journey-client/types';",
      '',
      '<p>no placeholder usage here</p>',
    ].join('\n');
    const result = validator.validate(source, 'step.svelte');

    expect(result.kind).toBe('accepted');
  });

  it('rejects bare npm packages (no third-party code in the artifact seam)', () => {
    const validator = makeValidator();
    const source = ["import { v4 as uuid } from 'uuid';", '', '<p>x</p>'].join('\n');
    const result = validator.validate(source, 'step.svelte');

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors[0]?.kind).toBe('forbidden-import');
    expect(result.errors[0]?.message).toContain('uuid');
  });

  it('rejects $core, $components, and store imports', () => {
    const validator = makeValidator();
    const source = [
      "import { styleStore } from '$core/style.store';",
      "import Button from '$shared/components/primitives/button/button.svelte';",
      "import { journeyStore } from '$journey/journey.store';",
      '',
      '<p>x</p>',
    ].join('\n');
    const result = validator.validate(source, 'step.svelte');

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors).toHaveLength(3);
    expect(result.errors.every((error) => error.kind === 'forbidden-import')).toBe(true);
  });

  it('allows relative imports inside the component folder', () => {
    const validator = makeValidator();
    const source = [
      "import { helper } from './helper';",
      "import Row from './row.svelte';",
      '',
      '<Row />',
    ].join('\n');
    const result = validator.validate(source, 'step.svelte');

    expect(result.kind).toBe('accepted');
  });

  it('rejects relative imports escaping the component folder', () => {
    const validator = makeValidator();
    const source = ["import { secret } from '../../secrets';", '', '<p>x</p>'].join('\n');
    const result = validator.validate(source, 'components/step/step.svelte');

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors[0]?.kind).toBe('forbidden-import');
  });

  it('ignores placeholder-looking imports inside comments', () => {
    const validator = makeValidator();
    const source = [
      `// import { Nope } from '${ARTIFACT_SPEC}/placeholders';`,
      "/* import { AlsoNope } from '$core/store'; */",
      "import { onMount } from 'svelte';",
      '',
      '<p>x</p>',
    ].join('\n');
    const result = validator.validate(source, 'step.svelte');

    expect(result.kind).toBe('accepted');
  });
});

describe('component validation: malformed component exports', () => {
  it('rejects a component file with no markup and no default export', () => {
    const validator = makeValidator();
    const source = ['<script lang="ts">', '  export let callback;', '</script>'].join('\n');
    const result = validator.validate(source, 'step.svelte');

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors[0]?.kind).toBe('malformed-export');
  });

  it('accepts an explicit export default in a script block', () => {
    const validator = makeValidator();
    const source = [
      '<script context="module">',
      '  export default { render: () => null };',
      '</script>',
      '',
      '<p>markup</p>',
    ].join('\n');
    const result = validator.validate(source, 'step.svelte');

    expect(result.kind).toBe('accepted');
  });
});

describe('component validation: duplicate override targets', () => {
  it('rejects a component binding the same placeholder twice', () => {
    const validator = makeValidator();
    const source = [
      `import { CallbackMapper } from '${ARTIFACT_SPEC}/placeholders';`,
      `import { CallbackMapper as Mapper2 } from '${ARTIFACT_SPEC}/placeholders';`,
    ].join('\n');
    const result = validator.validate(source, 'step.svelte');

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors[0]?.kind).toBe('duplicate-target');
    expect(result.errors[0]?.message).toContain('CallbackMapper');
  });
});

describe('component validation: prop-contract mismatches', () => {
  it('rejects a placeholder-bound component missing a required prop', () => {
    const validator = makeValidator();
    const source = [
      `<script lang="ts">`,
      `  import { CallbackMapper } from '${ARTIFACT_SPEC}/placeholders';`,
      '  export let callback;',
      '</script>',
      '',
      '<CallbackMapper {callback} />',
    ].join('\n');
    const result = validator.validate(source, 'step.svelte');

    expect(result.kind).toBe('rejected');
    if (result.kind !== 'rejected') {
      return;
    }
    expect(result.errors[0]?.kind).toBe('prop-contract-mismatch');
    expect(result.errors[0]?.message).toContain('submit');
  });

  it('accepts declared required props plus optional ones', () => {
    const validator = makeValidator();
    const source = [
      '<script lang="ts">',
      `  import { CallbackMapper } from '${ARTIFACT_SPEC}/placeholders';`,
      '  export let callback;',
      '  export let callbackMetadata;',
      '  export let submit;',
      '</script>',
      '',
      '<CallbackMapper {callback} {callbackMetadata} {submit} />',
    ].join('\n');
    const result = validator.validate(source, 'step.svelte');

    expect(result.kind).toBe('accepted');
  });

  it('accepts a component that destructures contract props in the script', () => {
    const validator = makeValidator();
    const source = [
      '<script lang="ts">',
      `  import { CallbackMapper } from '${ARTIFACT_SPEC}/placeholders';`,
      '  let { callback, submit, callbackMetadata } = $props();',
      '</script>',
      '',
      '<CallbackMapper {callback} {submit} />',
    ].join('\n');
    const result = validator.validate(source, 'step.svelte');

    expect(result.kind).toBe('accepted');
  });
});
