import { describe, expect, it } from 'vitest';

import { recognize } from './recognize.iife';

const unsupportedConfiguration = {} as Parameters<typeof recognize>[0];

describe('IIFE Recognize exclusion', () => {
  it('does not provide the Recognize SDK in the standalone bundle', () => {
    expect(() => recognize(unsupportedConfiguration)).toThrow(
      'PingOne Recognize requires the ES module widget build.',
    );
  });
});
