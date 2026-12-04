/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

/**
 * The hosted-build rewrite pass for the shared artifact's placeholders.
 *
 * Customer components import placeholder handles from the artifact's
 * placeholders module. The editor sandbox binds those imports to preview
 * stubs; the server-side hosted build must instead rewrite them to the
 * runtime's real implementations, which stay external to the published
 * bundle (one Svelte runtime, no artifact code shipped to the host).
 *
 * The pass is deliberately a small, single-purpose transformation over
 * import statements: it scans source for imports of the placeholders
 * module, validates every imported name against the closed placeholder
 * union, and rewrites the import's specifier to the runtime bindings
 * module. It parses no full AST — the artifact's imports are constrained
 * enough that a structured scan of import statements is complete and
 * auditable, and rejection is atomic: source with any invalid placeholder
 * usage is rejected whole, never partially rewritten.
 */

import { isPlaceholderName, PLACEHOLDER_NAMES } from '$shared/contracts/placeholders';

import type { PlaceholderName } from '$shared/contracts/placeholders';

/** Discriminated result of one rewrite run. */
export type RewriteResult = RewrittenResult | RejectedResult;

/** Source accepted: the (possibly untouched) code plus the names bound. */
export interface RewrittenResult {
  readonly kind: 'rewritten';
  /** The transformed source. Identical to the input when nothing was bound. */
  readonly code: string;
  /** Placeholder names the rewritten source now binds from the runtime. */
  readonly placeholders: readonly PlaceholderName[];
}

/** Source rejected: no output, one structured error per invalid usage. */
export interface RejectedResult {
  readonly kind: 'rejected';
  readonly errors: readonly RewriteError[];
}

/** One invalid placeholder usage in customer source. */
export interface RewriteError {
  /** Machine-readable error class, one per validation rule. */
  readonly kind: 'unknown-placeholder' | 'unsupported-import-form' | 'unrewritable-import';
  /** Human-readable message safe to surface in the editor. */
  readonly message: string;
}

/** Dependencies of the rewrite pass, injected for testability. */
export interface PlaceholderRewriterConfig {
  /** The module specifier customer source imports placeholders from. */
  readonly placeholdersSpecifier: string;
  /** The external runtime module the rewrite points the import at. */
  readonly runtimeModuleSpecifier: string;
}

export interface PlaceholderRewriter {
  /**
   * Rewrites placeholder imports in one source file. Returns the rewritten
   * code, or a rejection listing every invalid usage — never a partial
   * rewrite of invalid source.
   */
  rewrite(source: string): RewriteResult;
}

const NAME_ENTRY_RE = /^\s*(type\s+)?([A-Za-z_$][\w$]*)(\s+as\s+([A-Za-z_$][\w$]*))?\s*$/;
const IMPORT_RE = /(?:^|\n)\s*import\s+(?!type\b)([\s\S]*?)\s*from\s*['"]([^'"]+)['"]/g;
const EXPORT_FROM_RE = /(?:^|\n)\s*export\s*\{[^}]*\}\s*from\s*['"]([^'"]+)['"]/g;

/** Strip block and line comments so documented examples do not trip the scan. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

function assertNonEmpty(value: string, label: string): string {
  if (value.trim() === '') {
    throw new Error(`createPlaceholderRewriter: ${label} must not be empty`);
  }
  return value;
}

export function createPlaceholderRewriter(config: PlaceholderRewriterConfig): PlaceholderRewriter {
  const placeholdersSpecifier = assertNonEmpty(
    config.placeholdersSpecifier,
    'placeholders specifier',
  );
  const runtimeModuleSpecifier = assertNonEmpty(
    config.runtimeModuleSpecifier,
    'runtime module specifier',
  );

  /**
   * Parses the named-import clause into entries. Returns an error entry for
   * clause shapes the runtime binding cannot express (default, namespace,
   * inline type entries), so the rewrite never guesses at a binding.
   */
  function parseNamedEntries(clause: string): readonly { name: string; entry: string }[] {
    return clause
      .replace(/^[{]\s*/, '')
      .replace(/\s*[}]$/, '')
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part !== '')
      .flatMap((part) => {
        const entryMatch = part.match(NAME_ENTRY_RE);
        if (entryMatch === null || entryMatch[2] === undefined) {
          return [];
        }
        return [{ name: entryMatch[2], entry: part }];
      });
  }

  return {
    rewrite(source: string): RewriteResult {
      const cleaned = stripComments(source);
      const errors: RewriteError[] = [];
      /** Import statement → rewritten statement, validated first. */
      const replacements = new Map<string, string>();
      const boundNames = new Set<string>();

      // The pass scans statement-per-line: an import of the placeholders
      // module that shares its line with another statement (same-line
      // consecutive imports, minified source) would be invisible to the
      // line-anchored rewrite and survive into the published bundle as an
      // artifact import. Reject it instead.
      const sameLineStatements = cleaned
        .split('\n')
        .filter((line) => line.includes(placeholdersSpecifier))
        .filter((line) => /;\s*(import|export)\b/.test(line))
        .map((line) => line.trim());
      for (const line of sameLineStatements) {
        errors.push({
          kind: 'unsupported-import-form',
          message: `The statement '${line}' shares its line with another statement. Placeholders must be imported one statement per line: the hosted build rewrites whole import statements only.`,
        });
      }

      // The rewrite handles import statements only; a re-export from the
      // placeholders module is a sanctioned-looking surface the runtime
      // substitution cannot express, so it is rejected rather than silently
      // left pointing at the preview stub.
      for (const match of cleaned.matchAll(EXPORT_FROM_RE)) {
        if (match[1] !== placeholdersSpecifier) {
          continue;
        }
        const statement = match[0].trim();
        if (!source.includes(statement)) {
          errors.push({
            kind: 'unrewritable-import',
            message: `The re-export statement '${statement}' cannot be processed safely (unexpected internal spelling, e.g. an inline comment). Import the placeholder and re-export it from your own module instead.`,
          });
          continue;
        }
        errors.push({
          kind: 'unsupported-import-form',
          message: `Re-exporting placeholders is not supported: '${statement}'. Import the placeholder instead; the hosted build rewrites import statements only.`,
        });
      }

      for (const match of cleaned.matchAll(IMPORT_RE)) {
        const statement = match[0].trim();
        const clause = match[1].trim();
        const specifier = match[2] ?? '';
        if (specifier !== placeholdersSpecifier) {
          continue;
        }

        if (!clause.startsWith('{')) {
          errors.push({
            kind: 'unsupported-import-form',
            message: `Placeholders must be imported by name: '${statement}' uses a default or namespace import. The runtime binds named placeholder handles only.`,
          });
          continue;
        }

        const entries = parseNamedEntries(clause);
        if (entries.length === 0) {
          errors.push({
            kind: 'unsupported-import-form',
            message: `Placeholders must be imported by name: '${statement}' has no importable names. The runtime binds named placeholder handles only.`,
          });
          continue;
        }

        const hasInlineType = entries.some((entry) => /^\s*type\s/.test(entry.entry));
        if (hasInlineType) {
          errors.push({
            kind: 'unsupported-import-form',
            message: `Placeholders must be imported by name: '${statement}' mixes type and value imports. Move the type import to its own 'import type' statement; the runtime binds value imports only.`,
          });
          continue;
        }

        for (const entry of entries) {
          if (!isPlaceholderName(entry.name)) {
            errors.push({
              kind: 'unknown-placeholder',
              message: `'${
                entry.name
              }' is not a placeholder of the shared artifact. The declared placeholder set is: ${PLACEHOLDER_NAMES.join(
                ', ',
              )}.`,
            });
            continue;
          }
          boundNames.add(entry.name);
        }

        if (errors.length > 0) {
          continue;
        }
        const rewritten = `import ${clause} from '${runtimeModuleSpecifier}'`;
        // The scan runs over comment-stripped source but the rewrite applies
        // to the raw text. An import whose raw spelling cannot carry the
        // replacement (e.g. an inline comment inside the clause) would
        // otherwise silently survive into the published bundle as an artifact
        // import — reject it instead of guessing.
        if (!source.includes(statement)) {
          errors.push({
            kind: 'unrewritable-import',
            message: `The import statement '${statement}' cannot be rewritten safely (unexpected internal spelling, e.g. an inline comment). Rewrite it as a plain named import and try again.`,
          });
          continue;
        }
        replacements.set(statement, rewritten);
      }

      if (errors.length > 0) {
        return { kind: 'rejected', errors };
      }

      let code = source;
      for (const [from, to] of replacements) {
        code = code.split(from).join(to);
      }

      return {
        kind: 'rewritten',
        code,
        placeholders: PLACEHOLDER_NAMES.filter((name) => boundNames.has(name)),
      };
    },
  };
}
