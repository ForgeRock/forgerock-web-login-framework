import auto from '@sveltejs/adapter-auto';
import node from '@sveltejs/adapter-node';
import { mdsvex } from 'mdsvex';
import path from 'path';
import autolink from 'remark-autolink-headings';
import slug from 'remark-slug';
import preprocess from 'svelte-preprocess';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  extensions: ['.svelte', '.md'],
  compilerOptions: {
    // Svelte 5 compatibility - maintains new Widget({ target }) pattern
    compatibility: {
      componentApi: 4,
    },
  },
  kit: {
    adapter: process.env.PREVIEW ? node() : auto(),
    // Kit RPC for the editor's *.remote.ts functions: editor pages call the Component
    // API handlers in-process instead of over /api/components HTTP
    experimental: {
      remoteFunctions: true,
    },
    // $lib now defaults to SvelteKit's standard src/lib/ — the app's own code
    alias: {
      $core: path.resolve('../../lib/core'),
      '$core/_utilities/i18n.utilities': path.resolve('../../lib/shared/i18n.utilities'),
      '$core/locale.store': path.resolve('../../lib/shared/locale.store'),
      '$core/locales': path.resolve('../../lib/shared/locales'),
      '$core/locales/*': path.resolve('../../lib/shared/locales/*'),
      '$core/*': path.resolve('../../lib/core/*'),
      $journey: path.resolve('../../lib/core/journey'),
      '$journey/*': path.resolve('../../lib/core/journey/*'),
      '$app-locales': path.resolve('./src/locales'),
      '$app-locales/*': path.resolve('./src/locales/*'),
      $shared: path.resolve('../../lib/shared'),
      '$components/primitives': path.resolve('../../lib/shared/components/primitives'),
      '$components/primitives/*': path.resolve('../../lib/shared/components/primitives/*'),
      '$components/icons': path.resolve('../../lib/shared/components/icons'),
      '$components/icons/*': path.resolve('../../lib/shared/components/icons/*'),
      '$components/compositions/checkbox': path.resolve(
        '../../lib/shared/components/compositions/checkbox',
      ),
      '$components/compositions/checkbox/*': path.resolve(
        '../../lib/shared/components/compositions/checkbox/*',
      ),
      '$components/compositions/input-floating': path.resolve(
        '../../lib/shared/components/compositions/input-floating',
      ),
      '$components/compositions/input-floating/*': path.resolve(
        '../../lib/shared/components/compositions/input-floating/*',
      ),
      '$components/compositions/input-stacked': path.resolve(
        '../../lib/shared/components/compositions/input-stacked',
      ),
      '$components/compositions/input-stacked/*': path.resolve(
        '../../lib/shared/components/compositions/input-stacked/*',
      ),
      '$components/compositions/radio': path.resolve(
        '../../lib/shared/components/compositions/radio',
      ),
      '$components/compositions/radio/*': path.resolve(
        '../../lib/shared/components/compositions/radio/*',
      ),
      '$components/compositions/select-floating': path.resolve(
        '../../lib/shared/components/compositions/select-floating',
      ),
      '$components/compositions/select-floating/*': path.resolve(
        '../../lib/shared/components/compositions/select-floating/*',
      ),
      '$components/compositions/select-stacked': path.resolve(
        '../../lib/shared/components/compositions/select-stacked',
      ),
      '$components/compositions/select-stacked/*': path.resolve(
        '../../lib/shared/components/compositions/select-stacked/*',
      ),
      '$components/_utilities/locale-strings.svelte': path.resolve(
        '../../lib/shared/components/_utilities/locale-strings.svelte',
      ),
      $components: path.resolve('../../lib/core/components'),
      '$components/*': path.resolve('../../lib/core/components/*'),
      '$shared/*': path.resolve('../../lib/shared/*'),
      $package: path.resolve('../../packages/login-widget/dist'),
      '$package/*': path.resolve('../../packages/login-widget/dist/*'),
      // Server utilities live in the app, not the widget
      $server: path.resolve('./src/lib/server'),
      '$server/*': path.resolve('./src/lib/server/*'),
      // Curated public surface for custom components (stage/callback/header/footer)
      '$login-framework': path.resolve('../../experimental/custom/login-framework.ts'),
      // Fixed tracked wrapper components (header/footer) — one file per element
      $custom: path.resolve('../../experimental/custom'),
      '$custom/*': path.resolve('../../experimental/custom/*'),
    },
  },
  server: {
    watch: {
      usePolling: true,
    },
  },
  // Consult https://github.com/sveltejs/svelte-preprocess
  // for more information about preprocessors
  preprocess: [
    preprocess({
      postcss: true,
    }),
    mdsvex({
      extensions: ['.md'],
      remarkPlugins: [slug, autolink],
    }),
  ],
};

export default config;
