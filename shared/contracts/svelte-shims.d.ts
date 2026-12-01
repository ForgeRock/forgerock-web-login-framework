/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

/**
 * Ambient module declaration for `.svelte` imports inside the artifact.
 *
 * The widget and app workspaces typecheck `.svelte` imports through generated
 * `.svelte.d.ts` shims (svelte-package output, gitignored). The artifact has
 * no build step of its own and no generated shims, so plain `tsc` needs this
 * wildcard to type component re-exports. It mirrors the declaration Svelte
 * itself ships in `node_modules/svelte/types/index.d.ts` — the same shim the
 * rest of the repo ends up loading transitively through a generated shim.
 */

declare module '*.svelte' {
  import type { ComponentType, SvelteComponent } from 'svelte';

  const component: ComponentType<SvelteComponent>;
  export default component;
}
