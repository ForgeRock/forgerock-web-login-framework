import path from 'node:path';

export type CustomComponentType = 'callback' | 'footer' | 'header' | 'stage';

export interface CustomComponentModule {
  relativePath: string;
  type: CustomComponentType;
}

const SUPPORT_FILE_PATTERN = /\.(?:mock|stories|test)\.[^/]+$|\.story\.svelte$/;

function parseComponentType(relativePath: string): CustomComponentType | null {
  if (relativePath.startsWith('custom/components/stages/')) {
    return 'stage';
  }
  if (relativePath.startsWith('custom/components/callbacks/')) {
    return 'callback';
  }
  if (/^custom\/components\/layout\/(?:.*-)?header/.test(relativePath)) {
    return 'header';
  }
  if (/^custom\/components\/layout\/(?:.*-)?footer/.test(relativePath)) {
    return 'footer';
  }
  return null;
}

function toPosixPath(filePath: string): string {
  return filePath.split(path.sep).join('/');
}

export function parseCustomComponentModule(
  projectRoot: string,
  moduleId: string,
): CustomComponentModule | null {
  if (moduleId.includes('?') || moduleId.includes('\0')) {
    return null;
  }

  const systemRelativePath = path.relative(projectRoot, moduleId);
  if (
    systemRelativePath === '..' ||
    systemRelativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(systemRelativePath)
  ) {
    return null;
  }

  const relativePath = toPosixPath(systemRelativePath);
  if (SUPPORT_FILE_PATTERN.test(relativePath)) {
    return null;
  }

  const type = parseComponentType(relativePath);
  return type ? { relativePath, type } : null;
}

function formatModuleId(projectRoot: string, moduleId: string): string {
  const relativePath = path.relative(projectRoot, moduleId);
  const insideProject =
    relativePath !== '..' &&
    !relativePath.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relativePath);
  return insideProject ? toPosixPath(relativePath) : moduleId;
}

export function formatCustomComponentViolation(
  projectRoot: string,
  component: CustomComponentModule,
  importerChain: readonly string[],
): string {
  const formattedChain = importerChain.map((id) => formatModuleId(projectRoot, id)).join(' -> ');
  return (
    `[ssr-custom-component-gate] ${component.type} "${component.relativePath}" is included in the server bundle. ` +
    `Importer chain: ${formattedChain}. ` +
    'Custom components must load only when !import.meta.env.SSR. ' +
    'See custom/components/README.md#server-side-rendering.'
  );
}
