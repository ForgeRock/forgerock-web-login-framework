/**
 *
 * Copyright © 2026 Ping Identity Corporation. All rights reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import type Footer from '$custom/layout/footer.svelte';
import type Header from '$custom/layout/header.svelte';

/**
 * Loads the user-owned header and footer wrapper files on the client only.
 * `import.meta.env.SSR` is replaced by a literal at build time, so the server
 * build drops this branch and both wrapper chunks: wrapper code is never
 * evaluated on the server. Never throws: a failed chunk load is logged and
 * resolves null, so the page renders without wrappers instead of rejecting.
 *
 *   client  →  { Header, Footer } components
 *   server  →  null
 */
export async function loadDefaultWrappers(): Promise<{
  Header: typeof Header;
  Footer: typeof Footer;
} | null> {
  if (!import.meta.env.SSR) {
    try {
      const [header, footer] = await Promise.all([
        import('$custom/layout/header.svelte'),
        import('$custom/layout/footer.svelte'),
      ]);
      return { Header: header.default, Footer: footer.default };
    } catch (cause) {
      console.error('[journey] Custom Component wrappers failed to load:', cause);
    }
  }
  return null;
}
