import { recognizeVite } from '@forgerock/recognize/vite';

/**
 * Vite 5 lacks the environment configuration API expected by the Recognize
 * development environment. Production asset handling is unchanged.
 */
/** @returns {import('vite').Plugin} */
export function recognizeVitePlugin() {
  const plugin = recognizeVite();
  const transform = plugin.transform;

  if (typeof transform !== 'function') return plugin;

  return {
    ...plugin,
    transform(code, id) {
      const config = this.meta?.watchMode ? { consumer: 'client' } : undefined;
      this.environment ??= { config };
      return transform.call(this, code, id);
    },
  };
}
