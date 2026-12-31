import {
  formatCustomComponentViolation,
  parseCustomComponentModule,
} from './ssr-custom-component-gate.utilities';

import type { Plugin } from 'vite';

interface SsrCustomComponentGateOptions {
  projectRoot: string;
}

/**
 * Fails server builds when custom component modules survive tree-shaking.
 * Guarded client-only imports remain in the Rollup graph with isIncluded=false.
 */
export function ssrCustomComponentGate({ projectRoot }: SsrCustomComponentGateOptions): Plugin {
  let isSsrBuild = false;

  return {
    name: 'ssr-custom-component-gate',
    configResolved(config) {
      // SvelteKit sets build.ssr in its own config hook, after Vite captures env flags.
      isSsrBuild = Boolean(config.build.ssr);
    },
    generateBundle() {
      if (!isSsrBuild) {
        return;
      }

      const getImporterChain = (
        moduleId: string,
        visited: readonly string[] = [],
      ): readonly string[] => {
        if (visited.includes(moduleId)) {
          return [];
        }

        const moduleInfo = this.getModuleInfo(moduleId);
        const importerIds = Array.from(
          new Set([...(moduleInfo?.importers ?? []), ...(moduleInfo?.dynamicImporters ?? [])]),
        ).sort();
        const importerId = importerIds[0];
        if (!importerId) {
          return [moduleId];
        }

        return [...getImporterChain(importerId, [...visited, moduleId]), moduleId];
      };

      const violation = Array.from(this.getModuleIds()).flatMap((moduleId) => {
        const moduleInfo = this.getModuleInfo(moduleId);
        const component =
          moduleInfo?.isIncluded === true
            ? parseCustomComponentModule(projectRoot, moduleId)
            : null;
        if (!component) {
          return [];
        }

        return [
          {
            component,
            importerChain: getImporterChain(moduleId),
          },
        ];
      })[0];

      if (violation) {
        this.error(
          formatCustomComponentViolation(projectRoot, violation.component, violation.importerChain),
        );
      }
    },
  };
}
