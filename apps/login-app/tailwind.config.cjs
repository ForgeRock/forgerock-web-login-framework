module.exports = {
  content: [
    './src/**/*.{html,js,svelte,ts}',
    '../../lib/internal/**/*.{html,js,svelte,ts}',
    '../../lib/public/**/*.{html,js,svelte,ts}',
    '../../packages/login-widget/src/**/*.{html,js,svelte,ts}',
    '../../experimental/custom/**/*.{html,js,svelte,ts}',
  ],
  darkMode: 'class',
  presets: [require('../../themes/default/config.cjs')],
  theme: {
    extend: {
      // https://tailwindcss.com/docs/theme
    },
  },
};
