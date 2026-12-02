/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

/**
 * The hosted-build validation set for custom component source, over the
 * artifact's placeholder seam. One pure validator runs the whole list before
 * the rewrite pass: it rejects unknown or unsupported override targets (any
 * placeholder reference outside the closed union, or an import of the
 * framework's internal aliases), duplicate targets (one placeholder bound
 * twice in one component), forbidden imports (everything outside the
 * artifact/svelte/relative-import allowlist), malformed component exports
 * (no default component export), and prop-contract mismatches (a
 * placeholder-bound component missing a required prop) — each reported as a
 * structured error whose message is safe to surface in the editor.
 *
 * The validator is deliberately a scan, not a type-check: the same
 * structured-scan policy as the rewrite pass. The contract it validates
 * against is the artifact's compiled placeholder contract, so editor
 * diagnostics and the runtime binding read one source.
 */

import {
  compiledPlaceholderContract,
  isPlaceholderName,
  PLACEHOLDER_NAMES,
} from '$shared/contracts/placeholders';

/** The import specifiers customer components may rely on. */
const ALLOWED_SPECIFIERS = [
  'svelte',
  'svelte/store',
  'svelte/elements',
  '@forgerock/journey-client/types',
];

/** Internal framework aliases customer source must never import. */
const FORBIDDEN_ALIASES = ['$core', '$components', '$journey', '$locales', '$shared'];

/** Discriminated result of one validation run. */
export type ValidationResult = AcceptedResult | RejectedResult;

/** Source passed the whole validation set. */
export interface AcceptedResult {
  readonly kind: 'accepted';
}

/** Source rejected: no output, one structured error per violation. */
export interface RejectedResult {
  readonly kind: 'rejected';
  readonly errors: readonly ValidationError[];
}

/** One validation violation in customer source. */
export interface ValidationError {
  /** Machine-readable error class, one per validation rule. */
  readonly kind:
    | 'malformed-export'
    | 'duplicate-target'
    | 'unknown-target'
    | 'forbidden-import'
    | 'prop-contract-mismatch';
  /** Human-readable message safe to surface in the editor. */
  readonly message: string;
}

/** Dependencies of the validator, injected for testability. */
export interface ComponentValidatorConfig {
  /** The artifact's bare specifier, e.g. `@forgerock/shared-artifact`. */
  readonly artifactSpecifier: string;
}

export interface ComponentValidator {
  /**
   * Validates one source file against the full set. Returns acceptance, or
   * a rejection listing every violation — never a partial verdict.
   */
  validate(source: string, file: string): ValidationResult;
}

interface ParsedImport {
  readonly statement: string;
  readonly clause: string;
  readonly specifier: string;
}

const IMPORT_RE = /(?:^|\n)\s*import\s+(?!type\b)([\s\S]*?)\s*from\s*['"]([^'"]+)['"]/g;
const NAME_ENTRY_RE = /^\s*([A-Za-z_$][\w$]*)(\s+as\s+([A-Za-z_$][\w$]*))?\s*$/;
const DEFAULT_EXPORT_RE =
  /export\s+default(?:\s+(?:class|function|async|const|let|var|\{|\[|\(|[A-Za-z_$]))|\bexport\s*\{\s*[\w$\s,]+\s+as\s+default\s*\}/;
const SVELTE_COMPONENT_FILE_RE = /\.(svelte|html)$/;

/** Strip block and line comments so documented examples do not trip the scan. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

function assertNonEmpty(value: string, label: string): string {
  if (value.trim() === '') {
    throw new Error(`createComponentValidator: ${label} must not be empty`);
  }
  return value;
}

function parseImports(cleaned: string): ParsedImport[] {
  return [...cleaned.matchAll(IMPORT_RE)].map((match) => ({
    statement: match[0].trim(),
    clause: (match[1] ?? '').trim(),
    specifier: match[2] ?? '',
  }));
}

/**
 * The local names an import statement binds, with the imported name each
 * alias was created from. Namespace and default forms yield an empty list —
 * their shape is validated by the target rules, not here.
 */
function parseNamedEntries(clause: string): readonly { imported: string; local: string }[] {
  if (!clause.startsWith('{')) {
    return [];
  }
  return clause
    .replace(/^[{]\s*/, '')
    .replace(/\s*[}]$/, '')
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part !== '' && !/^type\s/.test(part))
    .flatMap((part) => {
      const entryMatch = part.match(NAME_ENTRY_RE);
      if (entryMatch === null || entryMatch[1] === undefined) {
        return [];
      }
      return [{ imported: entryMatch[1], local: entryMatch[3] ?? entryMatch[1] }];
    });
}

export function createComponentValidator(config: ComponentValidatorConfig): ComponentValidator {
  const artifactSpecifier = assertNonEmpty(config.artifactSpecifier, 'artifact specifier');
  const placeholdersSpecifier = `${artifactSpecifier}/placeholders`;

  function checkImports(cleaned: string, errors: ValidationError[]): Map<string, string> {
    /** Placeholder target → the local name bound to it (last binding wins). */
    const placeholderBindings = new Map<string, string>();

    for (const parsed of parseImports(cleaned)) {
      if (parsed.specifier === placeholdersSpecifier) {
        const entries = parseNamedEntries(parsed.clause);
        if (entries.length === 0) {
          errors.push({
            kind: 'unknown-target',
            message: `Placeholders must be imported by name: '${parsed.statement}' uses a default or namespace import. The declared placeholder set binds named handles only.`,
          });
          continue;
        }
        for (const entry of entries) {
          if (!isPlaceholderName(entry.imported)) {
            errors.push({
              kind: 'unknown-target',
              message: `'${
                entry.imported
              }' is not a placeholder of the shared artifact. The declared placeholder set is: ${PLACEHOLDER_NAMES.join(
                ', ',
              )}.`,
            });
            continue;
          }
          if (placeholderBindings.has(entry.imported)) {
            errors.push({
              kind: 'duplicate-target',
              message: `'${entry.imported}' is bound more than once in this component. Bind each placeholder exactly once; use a single import statement.`,
            });
            continue;
          }
          placeholderBindings.set(entry.imported, entry.local);
        }
        continue;
      }
      checkNonPlaceholderImport(parsed, errors);
    }
    return placeholderBindings;
  }

  function checkNonPlaceholderImport(parsed: ParsedImport, errors: ValidationError[]): void {
    const { specifier } = parsed;
    if (
      ALLOWED_SPECIFIERS.some(
        (allowed) => specifier === allowed || specifier.startsWith(`${allowed}/`),
      ) ||
      specifier === artifactSpecifier ||
      specifier.startsWith(`${artifactSpecifier}/`)
    ) {
      return;
    }
    if (
      FORBIDDEN_ALIASES.some((alias) => specifier === alias || specifier.startsWith(`${alias}/`))
    ) {
      errors.push({
        kind: 'forbidden-import',
        message: `The import '${specifier}' reaches framework internals. Customer components may import the shared artifact ('${artifactSpecifier}'), svelte, and type-only journey-client types — never stores, mappers, registries, or runtime source.`,
      });
      return;
    }
    if (specifier.startsWith('.')) {
      const depth = specifier
        .split('?')[0]
        .split('/')
        .filter((segment) => segment === '..').length;
      if (depth > 0) {
        errors.push({
          kind: 'forbidden-import',
          message: `The relative import '${specifier}' leaves the component's own folder. Keep helper imports inside the component directory.`,
        });
      }
      return;
    }
    errors.push({
      kind: 'forbidden-import',
      message: `The import '${specifier}' is outside the allowed set. Customer components may import the shared artifact ('${artifactSpecifier}'), svelte, and type-only journey-client types; third-party packages are not part of the component sandbox.`,
    });
  }

  function checkDefaultExport(cleaned: string, file: string, errors: ValidationError[]): void {
    // The published artifact's unit is the component file itself: a .svelte
    // source whose instance markup is the default component. A source with
    // no markup and no explicit default export compiles to nothing
    // publishable, so it is malformed. Helper modules are not components
    // and are not held to this rule.
    if (!SVELTE_COMPONENT_FILE_RE.test(file)) {
      return;
    }
    const markupOutsideScripts = cleaned.replace(/<script[\s\S]*?<\/script>/g, '');
    const hasMarkup = /<[a-zA-Z]/.test(markupOutsideScripts);
    const hasDefault = DEFAULT_EXPORT_RE.test(cleaned);
    if (hasMarkup || hasDefault) {
      return;
    }
    errors.push({
      kind: 'malformed-export',
      message: `The component has no default export. A custom component must export its component as the default (a Svelte instance markup, or an explicit 'export default').`,
    });
  }

  function checkPropContracts(
    source: string,
    placeholderBindings: Map<string, string>,
    errors: ValidationError[],
  ): void {
    for (const [placeholder, localName] of placeholderBindings) {
      // The contract binds at usage: a component that merely imports the
      // placeholder handle (type surface, re-export) has not yet taken on
      // the prop contract. Mismatch is checked where the placeholder is
      // actually rendered.
      if (!new RegExp(`<${localName}[\\s/>]`).test(source)) {
        continue;
      }
      const contract = compiledPlaceholderContract(placeholder);
      if (contract === undefined) {
        continue;
      }
      const declaredProps = collectDeclaredProps(source);
      const missing = contract.requiredProps.filter((prop) => !declaredProps.has(prop));
      if (missing.length > 0) {
        errors.push({
          kind: 'prop-contract-mismatch',
          message: `The component bound to '${placeholder}' is missing required prop${
            missing.length > 1 ? 's' : ''
          }: ${missing.join(
            ', ',
          )}. A placeholder-bound component must declare ${contract.requiredProps.join(
            ', ',
          )}; optional props: ${contract.optionalProps.join(', ') || 'none'}.`,
        });
      }
    }
  }

  return {
    validate(source: string, file: string): ValidationResult {
      const cleaned = stripComments(source);
      const errors: ValidationError[] = [];

      const placeholderBindings = checkImports(cleaned, errors);
      checkDefaultExport(cleaned, file, errors);
      checkPropContracts(source, placeholderBindings, errors);

      if (errors.length > 0) {
        return { kind: 'rejected', errors };
      }
      return { kind: 'accepted' };
    },
  };
}

/**
 * Collects the prop names a component declares for a placeholder-bound
 * component: `export let` declarations in Svelte 4 style and rune-style
 * `$props()` destructuring, both accepted authoring syntaxes in v1.
 */
function collectDeclaredProps(source: string): Set<string> {
  const declaredProps = new Set<string>();

  for (const match of source.matchAll(/export\s+let\s+([A-Za-z_$][\w$]*)/g)) {
    declaredProps.add(match[1] as string);
  }
  const runeMatch = source.match(/let\s*\{([^}]*)\}\s*=\s*\$props\(\)/);
  if (runeMatch?.[1] !== undefined) {
    for (const part of runeMatch[1].split(',')) {
      const propMatch = part.trim().match(/^([A-Za-z_$][\w$]*)/);
      if (propMatch !== null && propMatch[1] !== undefined) {
        declaredProps.add(propMatch[1]);
      }
    }
  }
  return declaredProps;
}
