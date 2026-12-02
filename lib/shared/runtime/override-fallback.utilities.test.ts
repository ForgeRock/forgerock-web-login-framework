/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { describe, expect, it } from 'vitest';

import { CONTRACT_VERSION } from '$shared/contracts';
import { resolveOverrideForRender } from './override-fallback.utilities';
import { runtimeBindingFor } from './runtime-bindings';

import type { RenderResolution } from './override-fallback.utilities';

const BUILTIN_BINDING = runtimeBindingFor('CallbackMapper');
if (BUILTIN_BINDING === undefined) {
  throw new Error('no runtime binding for CallbackMapper');
}

/** Stands in for the published component's default export (a function value). */
function customerComponent(): void {}

function acceptedRecord(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    target: 'CallbackMapper',
    contractVersion: CONTRACT_VERSION,
    validation: { kind: 'accepted' },
    component: customerComponent,
    ...overrides,
  };
}

function completeProps(): Record<string, unknown> {
  return {
    callback: Object.freeze({ type: 'NameCallback', payload: Object.freeze({}) }),
    submit: async () => {},
  };
}

function reasonOf(resolution: RenderResolution): string {
  return resolution.kind === 'builtin' ? resolution.reason : 'custom';
}

describe('resolveOverrideForRender', () => {
  it('renders the custom component when record, version, and props are all sound', () => {
    const resolution = resolveOverrideForRender(acceptedRecord(), completeProps());

    expect(resolution.kind).toBe('custom');
    if (resolution.kind !== 'custom') {
      return;
    }
    expect(resolution.target).toBe('CallbackMapper');
    expect(resolution.component).toBe(customerComponent);
    expect(resolution.props['callback']).toBeDefined();
    expect(resolution.props['submit']).toBeDefined();
    expect(Object.isFrozen(resolution.props)).toBe(true);
  });

  it('passes optional props through to the custom component', () => {
    const resolution = resolveOverrideForRender(acceptedRecord(), {
      ...completeProps(),
      callbackMetadata: Object.freeze({ idx: 0, isUserInputRequired: true }),
    });

    expect(resolution.kind).toBe('custom');
    if (resolution.kind !== 'custom') {
      return;
    }
    expect(resolution.props['callbackMetadata']).toEqual({ idx: 0, isUserInputRequired: true });
  });

  it('falls back with reason unavailable for an unreadable record', () => {
    for (const record of [null, undefined, 42, 'nope', [], true]) {
      const resolution = resolveOverrideForRender(record, completeProps());
      expect(reasonOf(resolution), `record: ${String(record)}`).toBe('unavailable');
    }
  });

  it('falls back with reason unsupported for a target outside the declared set', () => {
    const resolution = resolveOverrideForRender(
      acceptedRecord({ target: 'JourneyStore' }),
      completeProps(),
    );

    expect(reasonOf(resolution)).toBe('unsupported');
    if (resolution.kind !== 'builtin') {
      return;
    }
    expect(resolution.component).toBeUndefined();
    expect(resolution.detail).toContain('JourneyStore');
  });

  it('falls back with reason invalid when no validated result is recorded', () => {
    const resolution = resolveOverrideForRender(
      acceptedRecord({ validation: undefined }),
      completeProps(),
    );

    expect(reasonOf(resolution)).toBe('invalid');
  });

  it('falls back with reason invalid when validation rejected the source', () => {
    const resolution = resolveOverrideForRender(
      acceptedRecord({
        validation: {
          kind: 'rejected',
          errors: [{ kind: 'forbidden-import', message: 'the import is not allowed' }],
        },
      }),
      completeProps(),
    );

    expect(reasonOf(resolution)).toBe('invalid');
    if (resolution.kind !== 'builtin') {
      return;
    }
    expect(resolution.detail).toContain('the import is not allowed');
  });

  it('falls back with reason invalid for a malformed validation shape', () => {
    const resolution = resolveOverrideForRender(
      acceptedRecord({ validation: { kind: 'nonsense' } }),
      completeProps(),
    );

    expect(reasonOf(resolution)).toBe('invalid');
  });

  it('accepts the same major version with a different minor as compatible', () => {
    const resolution = resolveOverrideForRender(
      acceptedRecord({ contractVersion: '1.9.3' }),
      completeProps(),
    );

    expect(reasonOf(resolution)).toBe('custom');
  });

  it('falls back with reason incompatible across a major version boundary', () => {
    const resolution = resolveOverrideForRender(
      acceptedRecord({ contractVersion: '2.0.0' }),
      completeProps(),
    );

    expect(reasonOf(resolution)).toBe('incompatible');
    if (resolution.kind !== 'builtin') {
      return;
    }
    expect(resolution.detail).toContain('2.0.0');
    expect(resolution.detail).toContain(CONTRACT_VERSION);
  });

  it('falls back with reason incompatible for a malformed or missing version', () => {
    for (const contractVersion of [undefined, 123, 'abc', '1.0', '']) {
      const resolution = resolveOverrideForRender(
        acceptedRecord({ contractVersion }),
        completeProps(),
      );
      expect(reasonOf(resolution), `version: ${String(contractVersion)}`).toBe('incompatible');
    }
  });

  it('falls back with reason unavailable when the component export is unusable', () => {
    for (const component of [undefined, 'nope', {}]) {
      const resolution = resolveOverrideForRender(acceptedRecord({ component }), completeProps());
      expect(reasonOf(resolution), `component: ${String(component)}`).toBe('unavailable');
    }
  });

  it('a target outside the set is unsupported before validation is considered', () => {
    const resolution = resolveOverrideForRender(
      acceptedRecord({ target: 'Bogus', validation: { kind: 'rejected', errors: [] } }),
      completeProps(),
    );

    expect(reasonOf(resolution)).toBe('unsupported');
  });

  it('an invalid component is invalid before version compatibility is considered', () => {
    const resolution = resolveOverrideForRender(
      acceptedRecord({
        validation: { kind: 'rejected', errors: [] },
        contractVersion: '9.9.9',
      }),
      completeProps(),
    );

    expect(reasonOf(resolution)).toBe('invalid');
  });

  it('an incompatible version is incompatible before availability is considered', () => {
    const resolution = resolveOverrideForRender(
      acceptedRecord({ contractVersion: '2.0.0', component: undefined }),
      completeProps(),
    );

    expect(reasonOf(resolution)).toBe('incompatible');
  });

  it('never hands over partial props: a missing required prop falls back to the built-in renderer', () => {
    const resolution = resolveOverrideForRender(acceptedRecord(), {
      callback: Object.freeze({ type: 'NameCallback', payload: Object.freeze({}) }),
    });

    expect(reasonOf(resolution)).toBe('incomplete-props');
    if (resolution.kind !== 'builtin') {
      return;
    }
    expect(resolution.detail).toContain('submit');
    expect(resolution.component).toBe(BUILTIN_BINDING.component);
  });

  it('names every missing required prop in the fallback detail', () => {
    const resolution = resolveOverrideForRender(acceptedRecord(), {});

    expect(reasonOf(resolution)).toBe('incomplete-props');
    if (resolution.kind !== 'builtin') {
      return;
    }
    expect(resolution.detail).toContain('callback');
    expect(resolution.detail).toContain('submit');
  });

  it('treats a non-object prop bag as fully missing', () => {
    for (const props of [null, undefined, 42, 'nope']) {
      const resolution = resolveOverrideForRender(acceptedRecord(), props);
      expect(reasonOf(resolution), `props: ${String(props)}`).toBe('incomplete-props');
    }
  });

  it('falls back when a required prop cannot be read (hostile getter), never throwing', () => {
    const props = {
      get callback(): Record<string, never> {
        throw new Error('boom');
      },
      submit: async () => {},
    };
    const resolution = resolveOverrideForRender(acceptedRecord(), props);

    expect(reasonOf(resolution)).toBe('incomplete-props');
  });

  it('falls back when the prop set cannot be copied for the immutable handover', () => {
    const props = {
      ...completeProps(),
      get extra(): number {
        throw new Error('boom');
      },
    };
    const resolution = resolveOverrideForRender(acceptedRecord(), props);

    expect(reasonOf(resolution)).toBe('incomplete-props');
  });

  it('never throws for any record value', () => {
    const hostile = new Proxy(
      {},
      {
        get() {
          throw new Error('boom');
        },
      },
    );
    for (const record of [NaN, 'x', () => {}, new Date(), hostile]) {
      const resolution = resolveOverrideForRender(record, completeProps());
      expect(resolution.kind, `record kind for ${typeof record}`).toBe('builtin');
    }
  });
});

describe('CONTRACT_VERSION', () => {
  it('is exported from the artifact entry as a semver string', () => {
    expect(CONTRACT_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
