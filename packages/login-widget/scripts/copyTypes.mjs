/**
 * Copyright © 2025 - 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 * This script copies TypeScript declaration files from svelte-package output
 * to the dist directory for distribution, and copies referenced internal type
 * files into dist/internal/ so published types have resolvable imports.
 */

import { copyFileSync, existsSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const importMetaPath = fileURLToPath(import.meta.url);
const importMetaDirectoryPath = dirname(importMetaPath);
const rootDir = join(importMetaDirectoryPath, '..');
const repoRoot = join(rootDir, '../..');

// Widget code is now at root of src/lib/, so svelte-package outputs to svelte-package/ directly
const sveltePackageDir = join(rootDir, 'svelte-package');
const distDir = join(rootDir, 'dist');

// --- Widget type files from svelte-package ---

const filesToCopy = [
  { src: 'index.svelte.d.ts', dest: 'index.d.ts' },
  { src: 'types.d.ts', dest: 'types.d.ts' },
  { src: 'interfaces.d.ts', dest: 'interfaces.d.ts' },
  { src: 'widget.schemas.d.ts', dest: 'widget.schemas.d.ts' },
];

// Ensure dist directory exists
if (!existsSync(distDir)) {
  mkdirSync(distDir, { recursive: true });
}

let copiedCount = 0;
let skippedCount = 0;

for (const { src, dest } of filesToCopy) {
  const srcPath = join(sveltePackageDir, src);
  const destPath = join(distDir, dest);

  if (existsSync(srcPath)) {
    copyFileSync(srcPath, destPath);
    console.log(`✓ Copied ${src} → dist/${dest}`);
    copiedCount++;
  } else {
    console.warn(`⚠ Skipped ${src} (not found)`);
    skippedCount++;
  }
}

console.log(`\nWidget type copying: ${copiedCount} copied, ${skippedCount} skipped`);

if (copiedCount === 0) {
  console.error('❌ No type files were copied. Did you run svelte-package first?');
  process.exit(1);
}

// --- Internal type files referenced by widget types ---
// These are the .d.ts files from internal/ that widget types import via $internal/ aliases.
// They get copied into dist/internal/ to match the alias rewriting in processTypes.mjs.

const internalFilesToCopy = [
  'captcha.config.d.ts',
  'component.store.d.ts',
  'oidc/oidc.store.d.ts',
  'oauth/oauth.store.d.ts',
  'user/user.store.d.ts',
  'journey/config.store.d.ts',
];

const internalDir = join(repoRoot, 'lib', 'internal');
let internalCopiedCount = 0;
let internalSkippedCount = 0;

for (const relPath of internalFilesToCopy) {
  const srcPath = join(internalDir, relPath);
  const destPath = join(distDir, 'internal', relPath);

  // Ensure destination subdirectory exists
  const destDir = dirname(destPath);
  if (!existsSync(destDir)) {
    mkdirSync(destDir, { recursive: true });
  }

  if (existsSync(srcPath)) {
    copyFileSync(srcPath, destPath);
    console.log(`✓ Copied internal/${relPath} → dist/internal/${relPath}`);
    internalCopiedCount++;
  } else {
    console.warn(`⚠ Skipped internal/${relPath} (not found)`);
    internalSkippedCount++;
  }
}

console.log(
  `Internal type copying: ${internalCopiedCount} copied, ${internalSkippedCount} skipped`,
);

// --- Public type files referenced by widget types ---
// Public declarations cover i18n, shared interfaces, and relocated stores.
// Widget types import them via $public/ aliases, so they are copied into
// dist/public/ to match the alias rewriting in processTypes.mjs.

const publicFilesToCopy = [
  'interfaces.d.ts',
  'journey/journey.interfaces.d.ts',
  'links.store.d.ts',
  'locale.store.d.ts',
  'protect/protect.store.d.ts',
  'style.store.d.ts',
];

const publicDir = join(repoRoot, 'lib', 'public');
let publicCopiedCount = 0;
let publicSkippedCount = 0;

for (const relPath of publicFilesToCopy) {
  const srcPath = join(publicDir, relPath);
  const destPath = join(distDir, 'public', relPath);

  const destDir = dirname(destPath);
  if (!existsSync(destDir)) {
    mkdirSync(destDir, { recursive: true });
  }

  if (existsSync(srcPath)) {
    copyFileSync(srcPath, destPath);
    console.log(`✓ Copied public/${relPath} → dist/public/${relPath}`);
    publicCopiedCount++;
  } else {
    console.warn(`⚠ Skipped public/${relPath} (not found)`);
    publicSkippedCount++;
  }
}

console.log(`Public type copying: ${publicCopiedCount} copied, ${publicSkippedCount} skipped`);
