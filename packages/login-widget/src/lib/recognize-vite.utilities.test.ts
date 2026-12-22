import { expect, it } from 'vitest';

import { recognizeVitePlugin } from '../../../../tools/recognize-vite.utilities.mjs';

it('tolerates the Vite 5 development transform context', () => {
  const plugin = recognizeVitePlugin();

  expect(
    plugin.transform?.call(
      { meta: { watchMode: true } },
      'const module = true;',
      '/tmp/unrelated-module.js',
    ),
  ).toBeNull();
});
