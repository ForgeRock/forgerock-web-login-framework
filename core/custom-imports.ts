/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import * as ts from 'typescript';

import type { SourceFile } from 'typescript';

/**
 * Forbidden-import enforcement for customer source (`custom/components/`),
 * per the Custom Components public API contract ("Prohibited imports"):
 *
 *   Customer components must not import `$core`, `$journey`, `$components`,
 *   stores, callback or stage mappers, registries, server code, internal
 *   effects, or Storybook helpers. The custom-component compiler and CI
 *   enforce this with an import allowlist and compile-fail fixtures.
 *
 * Customer source may import:
 *   - the curated surface entry point (the bare specifier `login-framework`),
 *   - the customer-directory alias (`$custom/...`) and relative paths that
 *     stay inside `custom/components/`,
 *   - bare npm packages (`svelte`, `svelte/store`, ...), and
 *   - the Journey Client **type-only** contract (`@forgerock/journey-client/types`).
 *
 * Everything else fails: internal `$`-aliases (fail closed, including
 * unknown ones and the pre-GA `$login-framework` alias), the surface's
 * Storybook-only entry (`login-framework/storybook`: exempt files only), the
 * private `framework-core` package (runtime and type imports: it is the
 * framework's internal compile contract, never published), the Journey
 * Client package at runtime, and relative paths escaping
 * `custom/components/` (including `$custom/...` paths whose `..` segments
 * climb out of the sandbox). Story, mock, and test files are exempt
 * (they compile only inside Storybook / Vitest), the same exclusion set
 * `collect-entries.ts` uses for the package build surface.
 *
 * The file is parsed with the TypeScript compiler API, like
 * `login-framework-surface.ts`: imports are classified from real AST nodes,
 * so comments and string literals cannot smuggle a specifier through. The
 * whole file is parsed as TypeScript: a `.svelte` file's `<script>` block is
 * ordinary TypeScript to the parser, and the contract tests pin the shapes
 * that matter (forbidden imports inside `<script>` and in markup expression
 * text are both caught).
 *
 * Known gaps, accepted for GA (the hardened checks were dropped with the
 * SDKS-5511 scope trim; the backup branch `SDKS-5511-backup-pre-rebase`
 * holds them for a follow-up): a computed `import(x)` or `require(x)`
 * argument, `import.meta.glob(...)`, an absolute or `file://` specifier,
 * and an import naming an exempt file (story, mock, test, declaration, the
 * surface itself) are not detected.
 *
 * Build tooling, colocated with `login-framework-surface.ts` and excluded
 * from the package build by `collect-entries.ts`.
 */

/** One import (or re-export / dynamic import) found in a customer file. */
export interface CustomImport {
  /** Module specifier text exactly as written in the source. */
  readonly specifier: string;
  /** `true` for `import type`, `export type ... from`, and inline `type` modifiers. */
  readonly isTypeOnly: boolean;
  /** Statement form the specifier was found in. */
  readonly kind: 'import' | 'export-from' | 'dynamic';
}

/** A parsed import plus its location, carried through to violations. */
type LocatedImport = CustomImport & { readonly line: number };

/** Why a customer-source import fails the boundary check. */
export type CustomImportViolationKind =
  | 'forbidden-alias'
  | 'forbidden-external'
  | 'forbidden-internal-package'
  | 'forbidden-storybook-entry'
  | 'relative-escape';

/** A boundary-check failure, with the offending specifier and source line. */
export interface CustomImportViolation {
  readonly kind: CustomImportViolationKind;
  readonly specifier: string;
  /** 1-based line of the offending import statement. */
  readonly line: number;
}

/**
 * The one curated surface entry point customer production source imports
 * from: a bare specifier resolved by the build (the compiled curated-surface
 * module in the package dist). Bare specifiers are ordinary npm names, so
 * the checker special-cases this exact string; a same-named npm package
 * would be indistinguishable at the specifier level (accepted risk, see the
 * scope analysis: every build resolves the name before npm is consulted).
 */
const SURFACE_SPECIFIER = 'login-framework';

/**
 * The surface's second entry point, imported only by exempt files (stories,
 * mocks, tests): the Storybook helpers moved out of the customer-facing
 * entry so production imports cannot reach them. A production file importing
 * this exact subpath fails with {@link CustomImportViolationKind}
 * `forbidden-storybook-entry`.
 */
const STORYBOOK_SPECIFIER = `${SURFACE_SPECIFIER}/storybook`;

/**
 * True when a specifier names the Storybook-only surface entry. Exact-subpath
 * match: a bare package named `login-framework-storybook`, or a deeper path
 * like `login-framework/storybook-extra`, is not this entry and stays an
 * ordinary npm import.
 */
const isStorybookEntry = (specifier: string): boolean => specifier === STORYBOOK_SPECIFIER;

/**
 * The specifier of a dynamic `import(...)`. The compiler API has no
 * dedicated node type, so model the shape this parser reads: the first
 * argument, when it is a string literal.
 */
interface DynamicImportCall {
  readonly expression: { readonly kind: number };
  readonly arguments?: readonly { readonly kind: number; readonly text?: string }[];
}

/**
 * The internal `$`-aliases the framework resolves (`$core`, `$components`,
 * `$journey`, `$locales`). A customer file that imports one reaches into
 * framework internals instead of the curated surface. Any `$`-prefixed
 * specifier outside the customer alias also fails (fail closed): an unknown
 * alias is by definition not a documented customer import form. This
 * includes the pre-GA `$login-framework` alias, renamed to the bare
 * {@link SURFACE_SPECIFIER}.
 */

/** The customer-directory alias, resolving inside `custom/components/`. */
const CUSTOM_ALIAS = '$custom';

/**
 * The only external package contract customer source may use, and only
 * type-only: the Journey Client types. A runtime import of the package (or
 * any other subpath) reaches into the SDK's network client, which is the
 * framework's dependency, not the customer's.
 */
const JOURNEY_CLIENT_PACKAGE = '@forgerock/journey-client';
const JOURNEY_CLIENT_TYPES_SUBPATH = `${JOURNEY_CLIENT_PACKAGE}/types`;

/**
 * The framework's own private package name (the compiled `core/` workspace
 * package, never published to npm). A specifier of exactly this name or any
 * subpath of it reaches the framework's internal dist contract, which the
 * customer's allowlist never names: customer code imports the curated
 * `login-framework` surface instead. Runtime AND type-only imports are
 * forbidden, because the package is private and both forms break on every
 * framework upgrade.
 */
const FRAMEWORK_CORE_PACKAGE = 'framework-core';

/**
 * True when a specifier is one of the internal `$`-aliases (or any unknown
 * `$`-alias, fail closed). `$custom` (with a subpath) is the customer's one
 * allowed `$` form; the curated surface is the bare specifier, not an alias.
 */
const isForbiddenAlias = (specifier: string): boolean => {
  if (specifier.startsWith(`${CUSTOM_ALIAS}/`)) {
    return false;
  }
  return specifier.startsWith('$');
};

/** True when a specifier reaches the Journey Client package outside its type-only types contract. */
const isForbiddenJourneyClient = (specifier: string, isTypeOnly: boolean): boolean => {
  if (specifier !== JOURNEY_CLIENT_PACKAGE && !specifier.startsWith(`${JOURNEY_CLIENT_PACKAGE}/`)) {
    return false;
  }
  return !isTypeOnly || specifier !== JOURNEY_CLIENT_TYPES_SUBPATH;
};

/**
 * True when a specifier is the private framework package or a subpath of it.
 * The package is never published, so the runtime and type forms are both
 * outside the customer contract (no `isTypeOnly` exception, unlike the
 * Journey Client types subpath).
 */
const isForbiddenFrameworkCore = (specifier: string): boolean =>
  specifier === FRAMEWORK_CORE_PACKAGE || specifier.startsWith(`${FRAMEWORK_CORE_PACKAGE}/`);

/**
 * Resolves a relative specifier against the importer's directory and
 * normalizes `.`/`..` segments. Returns the resolved path or `null` when
 * the specifier is not relative.
 */
const resolveRelative = (specifier: string, importerDir: string): string | null => {
  if (!specifier.startsWith('./') && !specifier.startsWith('../')) {
    return null;
  }
  const withoutQuery = specifier.split('?')[0] ?? specifier;
  const segments: string[] = [];
  const pushAll = (path: string): void => {
    for (const segment of path.split('\\').join('/').split('/')) {
      if (segment === '' || segment === '.') {
        continue;
      }
      if (segment === '..') {
        segments.pop();
        continue;
      }
      segments.push(segment);
    }
  };
  pushAll(importerDir);
  pushAll(withoutQuery);
  return `/${segments.join('/')}`;
};

/**
 * True when a relative specifier resolves outside `custom/components/`.
 * Virtual modules (`\0...`) are never relative, so they fall through here.
 */
const isRelativeEscape = (specifier: string, importerDir: string, customRoot: string): boolean => {
  const resolved = resolveRelative(specifier, importerDir);
  if (resolved === null) {
    return false;
  }
  const root = `/${customRoot.split('\\').join('/').replace(/^\/+/, '').replace(/\/+$/, '')}`;
  return !resolved.startsWith(`${root}/`) && resolved !== root;
};

/**
 * Resolves a `$custom/<rest>` specifier against the custom root, collapsing
 * `.` and `..` segments. A `..` at the top of the stack stays: the result
 * then starts above the root, which the escape check below treats as
 * outside. Returns `null` when the specifier is not a `$custom/...` path.
 */
const resolveCustomAlias = (specifier: string, customRoot: string): string | null => {
  if (!specifier.startsWith(`${CUSTOM_ALIAS}/`)) {
    return null;
  }
  const segments: string[] = [];
  const pushAll = (path: string): void => {
    for (const segment of path.split('\\').join('/').split('/')) {
      if (segment === '' || segment === '.') {
        continue;
      }
      if (segment === '..') {
        segments.pop();
        continue;
      }
      segments.push(segment);
    }
  };
  pushAll(customRoot);
  pushAll(specifier.slice(CUSTOM_ALIAS.length + 1).split('?')[0] ?? '');
  return `/${segments.join('/')}`;
};

/**
 * True when a `$custom/...` specifier resolves outside `custom/components/`.
 * The alias check above allows every `$custom/` specifier by prefix, so the
 * violation can surface only after the rest of the specifier resolves
 * against the custom root: `$custom/..` and `$custom/../../core/x` climb out
 * of the sandbox.
 */
const isCustomAliasEscape = (specifier: string, customRoot: string): boolean => {
  const resolved = resolveCustomAlias(specifier, customRoot);
  if (resolved === null) {
    return false;
  }
  const root = `/${customRoot.split('\\').join('/').replace(/^\/+/, '').replace(/\/+$/, '')}`;
  return resolved !== root && !resolved.startsWith(`${root}/`);
};

/**
 * Line of a node's first token, 1-based. `ts.getLineAndCharacterOfPosition`
 * needs the originating source file, which the walk carries.
 */
const lineOf = (node: ts.Node, sourceFile: SourceFile): number =>
  sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;

/**
 * Walks every node collecting import specifiers: import declarations,
 * re-exports, and dynamic `import(...)` calls with a string-literal
 * argument. Specifier text comes from real AST nodes, so comments and string
 * literals cannot smuggle an import through.
 */
const collectImports = (sourceFile: SourceFile): readonly LocatedImport[] => {
  const imports: LocatedImport[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const clause = node.importClause;
      const inlineTypeOnly =
        clause?.namedBindings !== undefined && ts.isNamedImports(clause.namedBindings)
          ? clause.namedBindings.elements.some((element) => element.isTypeOnly)
          : false;
      imports.push({
        specifier: node.moduleSpecifier.text,
        isTypeOnly: (clause?.isTypeOnly ?? false) || inlineTypeOnly,
        kind: 'import',
        line: lineOf(node, sourceFile),
      });
      return;
    }
    if (
      ts.isExportDeclaration(node) &&
      node.moduleSpecifier !== undefined &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      imports.push({
        specifier: node.moduleSpecifier.text,
        isTypeOnly: node.isTypeOnly,
        kind: 'export-from',
        line: lineOf(node, sourceFile),
      });
      return;
    }
    const call = node as unknown as DynamicImportCall;
    if (call.expression?.kind === ts.SyntaxKind.ImportKeyword && call.arguments?.[0]) {
      const argument = call.arguments[0];
      if (argument !== undefined && ts.isStringLiteral(argument as ts.Node)) {
        imports.push({
          specifier: (argument as { readonly text: string }).text,
          isTypeOnly: false,
          kind: 'dynamic',
          line: lineOf(node, sourceFile),
        });
      }
      return;
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(sourceFile, visit);
  return imports;
};

/**
 * Parses customer source text into its import records, keeping each import's
 * 1-based line so violations can point at the statement. The whole text is
 * parsed as TypeScript; a UTF-8 BOM is stripped first so the first import of
 * a BOM-prefixed file is never missed.
 */
export const parseCustomImports = (sourceText: string): readonly LocatedImport[] => {
  // The UTF-8 BOM (U+FEFF), built from its char code: a literal in source
  // trips ESLint's no-irregular-whitespace rule.
  const bom = String.fromCharCode(0xfeff);
  const withoutBom = sourceText.startsWith(bom) ? sourceText.slice(1) : sourceText;
  return collectImports(
    ts.createSourceFile('customer.ts', withoutBom, ts.ScriptTarget.Latest, true),
  );
};

/**
 * Checks parsed imports against the customer boundary. `importerDir` is the
 * absolute directory of the file being checked; `customRoot` the absolute
 * `custom/components/` root. Pure: no filesystem access.
 */
export const checkCustomImports = ({
  imports,
  importerDir,
  customRoot,
}: {
  readonly imports: readonly (CustomImport & { readonly line?: number })[];
  readonly importerDir: string;
  readonly customRoot: string;
}): readonly CustomImportViolation[] =>
  imports.flatMap((importEntry) => {
    const violation = (kind: CustomImportViolationKind): CustomImportViolation => ({
      kind,
      specifier: importEntry.specifier,
      line: importEntry.line ?? 0,
    });
    if (isForbiddenAlias(importEntry.specifier)) {
      return [violation('forbidden-alias')];
    }
    if (isStorybookEntry(importEntry.specifier)) {
      return [violation('forbidden-storybook-entry')];
    }
    if (isForbiddenFrameworkCore(importEntry.specifier)) {
      return [violation('forbidden-internal-package')];
    }
    if (isForbiddenJourneyClient(importEntry.specifier, importEntry.isTypeOnly)) {
      return [violation('forbidden-external')];
    }
    if (isCustomAliasEscape(importEntry.specifier, customRoot)) {
      return [violation('relative-escape')];
    }
    if (isRelativeEscape(importEntry.specifier, importerDir, customRoot)) {
      return [violation('relative-escape')];
    }
    return [];
  });

/**
 * File-selection predicate shared by the Vite plugin and the tree sweep:
 * true when a `custom/components/`-relative file is exempt from the
 * boundary. Exempt files compile only inside Storybook or Vitest, which
 * resolve the internal aliases themselves.
 */
export const isExcludedFromCustomImports = (relativePath: string): boolean => {
  const normalized = relativePath.split('\\').join('/');
  // The curated surface directory (the `login-framework` entry point and its
  // storybook twin): framework-owned files that re-export internals by
  // design, refreshed by `ping-lf update` like the single surface file before
  // the split.
  if (normalized === 'login-framework/index.ts' || normalized === 'login-framework/storybook.ts') {
    return true;
  }
  return (
    normalized.endsWith('.test.ts') ||
    normalized.endsWith('.d.ts') ||
    normalized.endsWith('.mock.ts') ||
    normalized.endsWith('.stories.js') ||
    normalized.endsWith('.stories.ts') ||
    normalized.endsWith('.story.svelte')
  );
};

/**
 * File extensions the boundary check reads as source: TypeScript, JavaScript,
 * and Svelte.
 */
const SOURCE_EXTENSION_PATTERN = /\.(ts|js|svelte)$/;

/** One file's violations, as the sweep and the Vite plugin report them. */
export interface CustomImportFileViolations {
  /** Path as reported to the user (project-root-relative, `/`-separated). */
  readonly file: string;
  readonly violations: readonly CustomImportViolation[];
}

/**
 * Recursively scans `<projectRoot>/custom/components/` for production files
 * and returns every file with at least one boundary violation. The
 * imperative shell for the CI sweep; the pure check lives in
 * `checkCustomImports`.
 */
export const scanCustomComponents = (
  projectRoot: string,
): readonly CustomImportFileViolations[] => {
  const customRoot = join(projectRoot, 'custom', 'components');
  const collect = (dir: string): readonly string[] =>
    readdirSync(dir).flatMap((entry) => {
      const full = join(dir, entry);
      return statSync(full).isDirectory() ? collect(full) : [full];
    });

  return collect(customRoot)
    .map((full) => {
      const relativePath = relative(customRoot, full).split('\\').join('/');
      return { full, relativePath };
    })
    .filter(
      ({ relativePath }) =>
        !isExcludedFromCustomImports(relativePath) && SOURCE_EXTENSION_PATTERN.test(relativePath),
    )
    .flatMap(({ full, relativePath }) => {
      const sourceText = readFileSync(full, 'utf8');
      const imports = parseCustomImports(sourceText);
      const violations = checkCustomImports({
        imports,
        importerDir: dirname(full),
        customRoot,
      });
      return violations.length > 0 ? [{ file: relativePath, violations }] : [];
    });
};
