/**
 *
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * **/

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Bare-specifier → runtime-URL entries rendered as the page's import map. */
export interface ComponentBundleImportMap {
  [specifier: string]: string;
}

interface DepOptimizerEntry {
  file?: string;
}

interface DepOptimizerMetadata {
  browserHash?: string;
  optimized?: Record<string, DepOptimizerEntry>;
}

/** Vite dep-optimizer state; rewritten on every (re-)optimization, so per-request reads are current. */
const METADATA_RELPATH = 'node_modules/.vite/deps/_metadata.json';

const SPECIFIER_PATTERN = /^svelte(?:\/|$)/;

/**
 * Every svelte subpath a Custom Component bundle may import bare, with the
 * browser-condition source file its facade re-exports. Single source of
 * truth: vite.config.ts imports this to emit the facade chunks and rewrite
 * the app's bare imports; prodImportMap() derives the prod map from it.
 */
export const SVELTE_FACADES: Array<{ specifier: string; source: string; name: string }> = [
  { specifier: 'svelte', source: 'src/index-client.js', name: 'index' },
  { specifier: 'svelte/animate', source: 'src/animate/index.js', name: 'animate' },
  { specifier: 'svelte/attachments', source: 'src/attachments/index.js', name: 'attachments' },
  { specifier: 'svelte/easing', source: 'src/easing/index.js', name: 'easing' },
  { specifier: 'svelte/events', source: 'src/events/index.js', name: 'events' },
  { specifier: 'svelte/internal', source: 'src/internal/index.js', name: 'internal' },
  {
    specifier: 'svelte/internal/client',
    source: 'src/internal/client/index.js',
    name: 'internal/client',
  },
  {
    specifier: 'svelte/internal/disclose-version',
    source: 'src/internal/disclose-version.js',
    name: 'internal/disclose-version',
  },
  {
    specifier: 'svelte/internal/flags/async',
    source: 'src/internal/flags/async.js',
    name: 'internal/flags/async',
  },
  {
    specifier: 'svelte/internal/flags/legacy',
    source: 'src/internal/flags/legacy.js',
    name: 'internal/flags/legacy',
  },
  {
    specifier: 'svelte/internal/flags/tracing',
    source: 'src/internal/flags/tracing.js',
    name: 'internal/flags/tracing',
  },
  { specifier: 'svelte/legacy', source: 'src/legacy/legacy-client.js', name: 'legacy' },
  { specifier: 'svelte/motion', source: 'src/motion/index.js', name: 'motion' },
  {
    specifier: 'svelte/reactivity',
    source: 'src/reactivity/index-client.js',
    name: 'reactivity',
  },
  {
    specifier: 'svelte/reactivity/window',
    source: 'src/reactivity/window/index.js',
    name: 'reactivity/window',
  },
  { specifier: 'svelte/store', source: 'src/store/index-client.js', name: 'store' },
  { specifier: 'svelte/transition', source: 'src/transition/index.js', name: 'transition' },
];

/** Browser URL of a facade chunk — the single definition of the `/svelte/<name>.js` layout. */
export function facadePath(name: string): string {
  return `/svelte/${name}.js`;
}

/**
 * Generates the import map that resolves the bare `svelte` specifiers in the
 * Custom Component bundle to this host's single runtime copy.
 *
 *   dev, deps optimized    →  { "svelte/internal/client": "/node_modules/.vite/deps/svelte_internal_client.js?v=<hash>", ... }
 *   dev, not optimized yet →  null (map omitted; deps optimize on first request)
 *   prod                   →  SVELTE_FACADES → facadePath(name)
 */
export function getComponentBundleImportMap(): ComponentBundleImportMap | null {
  if (process.env.VITEST) {
    return null;
  }

  if (import.meta.env.PROD) {
    return prodImportMap();
  }

  return devImportMap();
}

/** Prod: the facade chunks live at unhashed facadePath(name) URLs (emitted by vite.config.ts). */
function prodImportMap(): ComponentBundleImportMap {
  return Object.fromEntries(
    SVELTE_FACADES.map(({ specifier, name }) => [specifier, facadePath(name)]),
  );
}

/** Dev: read Vite's dep-optimizer metadata and point at the optimized files. */
function devImportMap(): ComponentBundleImportMap | null {
  const metadataPath = resolve(process.cwd(), METADATA_RELPATH);
  if (!existsSync(metadataPath)) {
    return null;
  }

  let metadata: DepOptimizerMetadata;
  try {
    metadata = JSON.parse(readFileSync(metadataPath, 'utf8')) as DepOptimizerMetadata;
  } catch {
    return null;
  }

  const { browserHash, optimized } = metadata;
  if (!browserHash || !optimized) {
    return null;
  }

  const entries: ComponentBundleImportMap = {};
  for (const [specifier, entry] of Object.entries(optimized)) {
    if (!SPECIFIER_PATTERN.test(specifier) || !entry.file) {
      continue;
    }
    entries[specifier] = `/node_modules/.vite/deps/${entry.file}?v=${browserHash}`;
  }
  return Object.keys(entries).length > 0 ? entries : null;
}
