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
      $internal: path.resolve('../../lib/internal'),
      '$internal/_utilities/i18n.utilities': path.resolve('../../lib/public/i18n.utilities'),
      '$internal/locale.store': path.resolve('../../lib/public/locale.store'),
      '$internal/locales': path.resolve('../../lib/public/locales'),
      '$internal/locales/*': path.resolve('../../lib/public/locales/*'),
      '$internal/*': path.resolve('../../lib/internal/*'),
      $journey: path.resolve('../../lib/internal/journey'),
      '$journey/*': path.resolve('../../lib/internal/journey/*'),
      '$app-locales': path.resolve('./src/locales'),
      '$app-locales/*': path.resolve('./src/locales/*'),
      $public: path.resolve('../../lib/public'),
      '$components/primitives': path.resolve('../../lib/public/components/primitives'),
      '$components/primitives/*': path.resolve('../../lib/public/components/primitives/*'),
      '$components/icons': path.resolve('../../lib/public/components/icons'),
      '$components/icons/*': path.resolve('../../lib/public/components/icons/*'),
      '$components/compositions/checkbox': path.resolve(
        '../../lib/public/components/compositions/checkbox',
      ),
      '$components/compositions/checkbox/*': path.resolve(
        '../../lib/public/components/compositions/checkbox/*',
      ),
      '$components/compositions/input-floating': path.resolve(
        '../../lib/public/components/compositions/input-floating',
      ),
      '$components/compositions/input-floating/*': path.resolve(
        '../../lib/public/components/compositions/input-floating/*',
      ),
      '$components/compositions/input-stacked': path.resolve(
        '../../lib/public/components/compositions/input-stacked',
      ),
      '$components/compositions/input-stacked/*': path.resolve(
        '../../lib/public/components/compositions/input-stacked/*',
      ),
      '$components/compositions/radio': path.resolve(
        '../../lib/public/components/compositions/radio',
      ),
      '$components/compositions/radio/*': path.resolve(
        '../../lib/public/components/compositions/radio/*',
      ),
      '$components/compositions/select-floating': path.resolve(
        '../../lib/public/components/compositions/select-floating',
      ),
      '$components/compositions/select-floating/*': path.resolve(
        '../../lib/public/components/compositions/select-floating/*',
      ),
      '$components/compositions/select-stacked': path.resolve(
        '../../lib/public/components/compositions/select-stacked',
      ),
      '$components/compositions/select-stacked/*': path.resolve(
        '../../lib/public/components/compositions/select-stacked/*',
      ),
      '$components/_utilities/locale-strings.svelte': path.resolve(
        '../../lib/public/components/_utilities/locale-strings.svelte',
      ),
      $components: path.resolve('../../lib/internal/components'),
      '$components/*': path.resolve('../../lib/internal/components/*'),
      '$public/*': path.resolve('../../lib/public/*'),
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
