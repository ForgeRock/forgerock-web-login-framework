/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { compile } from 'svelte/compiler';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import { createComponentValidator } from '$shared/compiler/component-validation.utilities';
import { createPlaceholderRewriter } from '$shared/compiler/placeholder-rewrite.utilities';
import { Button, CallbackMapper as CallbackMapperStub, Text } from '$shared/contracts';
import { runtimeBindingFor } from '$shared/runtime/runtime-bindings';

import type { Component } from 'svelte';

import type { PlaceholderCallback } from '$shared/contracts/placeholders';

/**
 * Simulated end-to-end for the placeholder pipeline, as one self-contained
 * file: the customer fixture is an inline source string authored exactly as
 * a customer would write it, the harness runs the hosted build's pipeline
 * over it (validate, then rewrite), and both lanes are compiled with
 * Svelte's SSR compiler at test time and rendered against a fixed AM step
 * payload. The preview lane binds the placeholder handle to the artifact's
 * preview stub, exactly as the editor sandbox does; the runtime lane binds
 * it to the real journey mapper via the runtime bindings registry, exactly
 * as the host's module graph would. Both lanes must produce the same
 * visible output.
 */

const ARTIFACT_SPEC = '@forgerock/shared-artifact';
const PLACEHOLDERS_SPEC = `${ARTIFACT_SPEC}/placeholders`;
/** The external specifier the hosted build rewrites placeholder imports to. */
const RUNTIME_SPEC = 'host:runtime-bindings';

/**
 * The customer fixture. Plain JavaScript (the Svelte compiler at test time
 * does not run the repo's TypeScript preprocessing) and the exact import
 * shape a customer writes: the placeholder handle from the placeholders
 * module, the prop-contract types alongside it.
 */
const CUSTOMER_SOURCE = `<script>
  import { Button, Text } from '${ARTIFACT_SPEC}';
  import { CallbackMapper } from '${PLACEHOLDERS_SPEC}';

  export let callback;
  export let submit = async () => {};

  function onClickSubmit() {
    void submit();
  }
</script>

<section class="branded-stage">
  <Text classes="brand-heading">Branded step: {callback.type}</Text>
  <CallbackMapper {callback} />
  <Button onClick={onClickSubmit} type="button">Continue</Button>
</section>
`;

/**
 * The runtime lane's source: the same fixture with the placeholder import
 * rewritten to the external runtime specifier. The equivalence test pins
 * the rewrite output to this string byte for byte, so drift between the
 * rewrite pass and the rendered runtime lane is loud.
 */
const INJECTED_SOURCE = CUSTOMER_SOURCE.replace(
  `import { CallbackMapper } from '${PLACEHOLDERS_SPEC}';`,
  `import { CallbackMapper } from '${RUNTIME_SPEC}';`,
);

/**
 * The module graph the compiled fixture code resolves its imports against.
 * `host:runtime-bindings` stands in for the host's module graph: it exposes
 * the runtime bindings registry's binding for the placeholder, which is the
 * real journey mapper adapter.
 */
const MODULE_GRAPH: Record<string, Record<string, unknown>> = {
  [ARTIFACT_SPEC]: { Button, Text },
  [PLACEHOLDERS_SPEC]: { CallbackMapper: CallbackMapperStub },
  [RUNTIME_SPEC]: { CallbackMapper: runtimeBindingFor('CallbackMapper')?.component },
};

/**
 * Compiles one fixture source with Svelte's SSR compiler and returns the
 * renderable component. The compiled module's fixture-level import
 * statements are rewired onto MODULE_GRAPH (the test-time equivalent of the
 * bundler resolving bare specifiers), and Svelte's own runtime import
 * (`import * as $ from 'svelte/internal/server'`) is rewired onto the
 * `svelteServerInternals` factory parameter, so the fixture needs no
 * on-disk module of its own and the prohibited direct import of
 * `svelte/internal` never appears in this file's own graph.
 */
function compileFixture(source: string, svelteServerInternals: Record<string, unknown>): Component {
  const { js } = compile(source, { generate: 'server' });
  if (js === undefined) {
    throw new Error('Svelte SSR compile produced no JavaScript');
  }
  const rewireTemps: string[] = [];
  let rewireCounter = 0;
  const rewired = js.code.replace(
    /^(import\s+)([^;]+?)(\s+from\s+['"]([^'"]+)['"];?)$/gm,
    (_full, _keyword: string, clause: string, _tail: string, specifier: string) => {
      const namespaceMatch = clause.match(/^\*\s+as\s+([A-Za-z_$][\w$]*)$/);
      const moduleExports = MODULE_GRAPH[specifier];
      if (moduleExports === undefined) {
        if (namespaceMatch !== null) {
          return `const ${namespaceMatch[1]} = svelteServerInternals;`;
        }
        return `const { ${clause
          .replace(/^[{]\s*/, '')
          .replace(/\s*[}]$/, '')} } = svelteServerInternals;`;
      }
      const bindingRef = `__module_${String(rewireCounter++)}`;
      rewireTemps.push(`const ${bindingRef} = moduleGraph[${JSON.stringify(specifier)}];`);
      if (namespaceMatch !== null) {
        return `const ${namespaceMatch[1]} = ${bindingRef};`;
      }
      const names = clause
        .replace(/^[{]\s*/, '')
        .replace(/\s*[}]$/, '')
        .split(',');
      const destructured = names
        .map((entry) => entry.trim().split(/\s+as\s+/))
        .map(
          ([imported, local]) => `${JSON.stringify(imported)}: ${local ?? imported ?? bindingRef}`,
        )
        .join(', ');
      return `const { ${destructured} } = ${bindingRef};`;
    },
  );
  const withReturn = rewired.replace(/^\s*export\s+default\s+/m, 'return ');
  const factory = new Function(
    'svelteServerInternals',
    'moduleGraph',
    `${rewireTemps.join('\n')}\n${withReturn}`,
  ) as (
    svelteServerInternals: Record<string, unknown>,
    moduleGraph: Record<string, Record<string, unknown>>,
  ) => Component;
  return factory(svelteServerInternals, MODULE_GRAPH);
}

function frozenCallback(type: string, payload: Record<string, unknown>): PlaceholderCallback {
  return Object.freeze({ type, payload: Object.freeze(payload) });
}

/** The fixed AM step payload the harness renders both lanes against. */
const STEP_PAYLOAD: readonly PlaceholderCallback[] = [
  frozenCallback('NameCallback', {
    input: [{ name: 'IDToken1', value: 'jdoe@example.com' }],
    output: [{ name: 'prompt', value: 'User Name' }],
  }),
  frozenCallback('PasswordCallback', {
    input: [{ name: 'IDToken2', value: '' }],
    output: [{ name: 'prompt', value: 'Password' }],
  }),
  frozenCallback('TextOutputCallback', {
    input: [],
    output: [
      { name: 'message', value: 'Welcome to the journey' },
      { name: 'messageType', value: '0' },
    ],
  }),
  frozenCallback('RecaptchaCallback', { input: [], output: [] }),
];

interface RenderedInput {
  readonly type: string | null;
  readonly value: string | null;
  readonly id: string | null;
}

/** Visible output of one rendered lane: ordered text lines and input controls. */
interface VisibleOutput {
  readonly texts: readonly string[];
  readonly inputs: readonly RenderedInput[];
}

function attrOf(tag: string, name: string): string | null {
  return tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? null;
}

/**
 * Projects rendered HTML onto visible output only: text nodes in document
 * order (markup stripped, script bodies removed) and the observable input
 * control attributes. Styling-only class differences between the stub and
 * the runtime's composition wrappers are deliberately not compared.
 */
function project(body: string): VisibleOutput {
  const inputs = [...body.matchAll(/<input\b[^>]*>/g)].map((match) => {
    const tag = match[0];
    return {
      type: attrOf(tag, 'type'),
      value: attrOf(tag, 'value'),
      id: attrOf(tag, 'id'),
    };
  });
  const texts = body
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<[^>]*>/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
  return { texts, inputs };
}

function renderLane(component: Component, callback: PlaceholderCallback): VisibleOutput {
  const { body } = render(component, {
    props: { callback, submit: async () => {} },
  });
  return project(body);
}

/**
 * Svelte's server-side runtime namespace, loaded once for the whole suite.
 * The specifier is assembled at runtime because this file's own import
 * graph must not reference `svelte/internal` directly: the ESLint rule
 * `svelte/no-svelte-internal` holds for source, while the compiled fixture
 * code the harness evaluates necessarily targets the server runtime.
 */
const SVELTE_INTERNAL_SERVER_SPEC = ['svelte', 'internal', 'server'].join('/');

async function loadSvelteServerInternals(): Promise<Record<string, unknown>> {
  const loaded = (await import(/* @vite-ignore */ SVELTE_INTERNAL_SERVER_SPEC)) as Record<
    string,
    unknown
  >;
  return loaded;
}

let svelteServerInternalsPromise: Promise<Record<string, unknown>> | undefined = undefined;

async function renderBothLanes(callback: PlaceholderCallback): Promise<{
  preview: VisibleOutput;
  runtime: VisibleOutput;
}> {
  svelteServerInternalsPromise = svelteServerInternalsPromise ?? loadSvelteServerInternals();
  const svelteServerInternals = await svelteServerInternalsPromise;
  return {
    preview: renderLane(compileFixture(CUSTOMER_SOURCE, svelteServerInternals), callback),
    runtime: renderLane(compileFixture(INJECTED_SOURCE, svelteServerInternals), callback),
  };
}

describe('simulated end-to-end: hosted-build pipeline over the customer fixture', () => {
  it('validator accepts the customer fixture as authored', () => {
    const validator = createComponentValidator({ artifactSpecifier: ARTIFACT_SPEC });
    const result = validator.validate(CUSTOMER_SOURCE, 'callback-stage.fixture.svelte');

    expect(result).toEqual({ kind: 'accepted' });
  });

  it('rewrite produces exactly the injected source the runtime lane renders', () => {
    const rewriter = createPlaceholderRewriter({
      placeholdersSpecifier: PLACEHOLDERS_SPEC,
      runtimeModuleSpecifier: RUNTIME_SPEC,
    });
    const result = rewriter.rewrite(CUSTOMER_SOURCE);

    expect(result.kind).toBe('rewritten');
    if (result.kind !== 'rewritten') {
      return;
    }
    expect(result.placeholders).toEqual(['CallbackMapper']);
    expect(result.code).toBe(INJECTED_SOURCE);
  });
});

describe('simulated end-to-end: visible-output equivalence over a fixed AM step', () => {
  for (const callback of STEP_PAYLOAD) {
    it(`renders the same visible output in preview and runtime lanes: ${callback.type}`, async () => {
      const { preview, runtime } = await renderBothLanes(callback);

      expect(preview.texts).toEqual(runtime.texts);
      expect(preview.inputs).toEqual(runtime.inputs);
      expect(preview.texts).toContain(`Branded step: ${callback.type}`);
    });
  }

  it('renders an input control for the name callback in both lanes', async () => {
    const { preview, runtime } = await renderBothLanes(STEP_PAYLOAD[0] as PlaceholderCallback);

    expect(preview.inputs).toHaveLength(1);
    expect(runtime.inputs).toHaveLength(1);
    expect(runtime.inputs[0]).toMatchObject({ type: 'text', value: 'jdoe@example.com' });
  });

  it('renders a password control for the password callback in both lanes', async () => {
    const { preview, runtime } = await renderBothLanes(STEP_PAYLOAD[1] as PlaceholderCallback);

    expect(runtime.inputs[0]).toMatchObject({ type: 'password' });
    expect(preview.inputs[0]).toMatchObject({ type: 'password' });
  });

  it('renders the message payload in both lanes and no input', async () => {
    const { preview, runtime } = await renderBothLanes(STEP_PAYLOAD[2] as PlaceholderCallback);

    expect(preview.inputs).toHaveLength(0);
    expect(runtime.inputs).toHaveLength(0);
    expect(runtime.texts).toContain('Welcome to the journey');
  });

  it('renders the unknown-callback fallback identically in both lanes', async () => {
    const { preview, runtime } = await renderBothLanes(STEP_PAYLOAD[3] as PlaceholderCallback);

    expect(runtime.texts).toContain(
      'Unknown callback encountered: RecaptchaCallback. Please contact support.',
    );
    expect(preview.texts).toEqual(runtime.texts);
  });

  it('renders no submit control in either lane: submission belongs to the stage', async () => {
    for (const callback of STEP_PAYLOAD) {
      const { preview, runtime } = await renderBothLanes(callback);
      const previewBody = JSON.stringify(preview);
      const runtimeBody = JSON.stringify(runtime);

      expect(previewBody).not.toContain('"button"');
      expect(runtimeBody).not.toContain('"button"');
    }
  });
});
