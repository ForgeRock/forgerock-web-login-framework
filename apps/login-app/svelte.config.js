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
      $core: path.resolve('../../core'),
      '$core/_utilities/i18n.utilities': path.resolve('../../shared/i18n.utilities'),
      '$core/locale.store': path.resolve('../../shared/locale.store'),
      '$core/locales': path.resolve('../../shared/locales'),
      '$core/locales/*': path.resolve('../../shared/locales/*'),
      '$core/*': path.resolve('../../core/*'),
      $journey: path.resolve('../../core/journey'),
      '$journey/*': path.resolve('../../core/journey/*'),
      '$app-locales': path.resolve('./src/locales'),
      '$app-locales/*': path.resolve('./src/locales/*'),
      $shared: path.resolve('../../shared'),
      '$components/primitives': path.resolve('../../shared/components/primitives'),
      '$components/primitives/*': path.resolve('../../shared/components/primitives/*'),
      '$components/icons': path.resolve('../../shared/components/icons'),
      '$components/icons/*': path.resolve('../../shared/components/icons/*'),
      '$components/_utilities/locale-strings.svelte': path.resolve(
        '../../shared/components/_utilities/locale-strings.svelte',
      ),
      $components: path.resolve('../../core/components'),
      '$components/*': path.resolve('../../core/components/*'),
      '$shared/*': path.resolve('../../shared/*'),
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
