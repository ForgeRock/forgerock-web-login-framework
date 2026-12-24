import { recognizeVite } from '@forgerock/recognize/vite';

import type { Rollup } from 'vite';

/**
 * Vite 5 lacks the environment configuration API expected by the Recognize
 * development environment. Production asset handling is unchanged.
 */
type ViteFiveTransformContext = Rollup.TransformPluginContext & {
  environment?: {
    config?: { consumer: 'client' };
  };
};

export function recognizeVitePlugin(): ReturnType<typeof recognizeVite> {
  const plugin = recognizeVite();
  const transform = plugin.transform;

  if (typeof transform !== 'function') return plugin;

  return {
    ...plugin,
    transform(this: ViteFiveTransformContext, code, id) {
      const config = this.meta?.watchMode
        ? ({ consumer: 'client' } satisfies { consumer: 'client' })
        : undefined;
      this.environment ??= { config };
      return transform.call(this, code, id);
    },
  };
}
