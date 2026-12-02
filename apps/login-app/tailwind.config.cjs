module.exports = {
  content: [
    './src/**/*.{html,js,svelte,ts}',
    '../../core/**/*.{html,js,svelte,ts}',
    '../../shared/**/*.{html,js,svelte,ts}',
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
