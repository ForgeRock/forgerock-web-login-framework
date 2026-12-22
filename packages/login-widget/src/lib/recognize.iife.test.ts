import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { recognize } from './recognize.iife';

const unsupportedConfiguration = {} as Parameters<typeof recognize>[0];

describe('IIFE Recognize exclusion', () => {
  it('does not provide the Recognize SDK in the standalone bundle', () => {
    expect(() => recognize(unsupportedConfiguration)).toThrow(
      'PingOne Recognize requires the ES module widget build.',
    );
  });

  it('substitutes only the Recognize runtime, preserving its type-only imports', () => {
    const config = readFileSync(new URL('../../vite.config.iife.ts', import.meta.url), 'utf8');

    expect(config).toContain("'@forgerock/recognize': resolve('./src/lib/recognize.iife.ts')");
  });
});
