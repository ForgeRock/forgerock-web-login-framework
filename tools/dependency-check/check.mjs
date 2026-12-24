/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 */

import madge from 'madge';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'svelte/compiler';
import ts from 'typescript';

const defaultExcludePatterns = [
  '(^|/)(node_modules|dist|\\.svelte-kit|storybook-static|build|svelte-package|test-results|playwright-report|blob-report|coverage|tmp|\\.git)/',
];
const sourceFileExtensions = ['js', 'cjs', 'mjs', 'ts', 'svelte'];

const uniqueSorted = (values) =>
  [...new Set(values)].sort((first, second) => first.localeCompare(second));

export const extractSvelteImportSpecifiers = (source) => {
  const abstractSyntaxTree = parse(source, { modern: true });
  const scripts = [abstractSyntaxTree.module, abstractSyntaxTree.instance].filter(Boolean);

  return uniqueSorted(
    scripts.flatMap((script) =>
      ts
        .preProcessFile(source.slice(script.content.start, script.content.end), true, true)
        .importedFiles.map((importedFile) => importedFile.fileName),
    ),
  );
};

const loadConfiguration = (rootDirectory) => {
  const configPath = join(rootDirectory, '.madgerc');
  const configuration = existsSync(configPath) ? JSON.parse(readFileSync(configPath, 'utf8')) : {};
  const { tsConfig, tsConfigs, ...madgeOptions } = configuration;
  const tsConfigPaths = [
    ...new Set(
      [tsConfig, ...(tsConfigs ?? [])]
        .filter(Boolean)
        .map((tsConfigPath) => resolve(rootDirectory, tsConfigPath)),
    ),
  ];

  return {
    ...madgeOptions,
    baseDir: rootDirectory,
    fileExtensions: uniqueSorted([
      ...sourceFileExtensions,
      ...(configuration.fileExtensions ?? []),
    ]),
    excludeRegExp: configuration.excludeRegExp ?? defaultExcludePatterns,
    tsConfigPaths,
  };
};

const loadCompilerOptions = (rootDirectory, tsConfigPaths) => {
  if (tsConfigPaths.length === 0) {
    return {
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      target: ts.ScriptTarget.ESNext,
    };
  }

  const parsedConfigurations = tsConfigPaths.map((tsConfigPath) => {
    const configuration = ts.readConfigFile(tsConfigPath, ts.sys.readFile);
    if (configuration.error) {
      throw new Error(ts.flattenDiagnosticMessageText(configuration.error.messageText, '\n'));
    }

    const parsedConfiguration = ts.parseJsonConfigFileContent(
      configuration.config,
      ts.sys,
      dirname(tsConfigPath),
    );
    if (parsedConfiguration.errors.length > 0) {
      throw new Error(
        parsedConfiguration.errors
          .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'))
          .join('\n'),
      );
    }

    return { options: parsedConfiguration.options, tsConfigPath };
  });

  const paths = parsedConfigurations
    .flatMap(({ options, tsConfigPath }) =>
      Object.entries(options.paths ?? {}).flatMap(([alias, targets]) =>
        targets.map((target) => [alias, resolve(options.baseUrl ?? dirname(tsConfigPath), target)]),
      ),
    )
    .reduce(
      (mergedPaths, [alias, target]) => ({
        ...mergedPaths,
        [alias]: uniqueSorted([...(mergedPaths[alias] ?? []), target]),
      }),
      {},
    );

  return { ...parsedConfigurations[0].options, baseUrl: rootDirectory, paths };
};

const toGraphPath = (rootDirectory, absolutePath) =>
  relative(rootDirectory, absolutePath).split(sep).join('/');

const isLocalGraphPath = (graphPath) =>
  graphPath !== '' && !graphPath.startsWith('../') && !isAbsolute(graphPath);

const resolveRelativeFile = (containingFile, specifier) => {
  const unresolvedPath = resolve(dirname(containingFile), specifier);
  const candidates = [
    unresolvedPath,
    ...['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.svelte'].map(
      (extension) => `${unresolvedPath}${extension}`,
    ),
    ...['.ts', '.tsx', '.js', '.jsx', '.svelte'].map((extension) =>
      join(unresolvedPath, `index${extension}`),
    ),
  ];

  return candidates.find((candidate) => existsSync(candidate));
};

const preferSvelteSource = (absolutePath) => {
  if (!absolutePath.endsWith('.svelte.d.ts')) {
    return absolutePath;
  }

  const svelteSourcePath = absolutePath.slice(0, -'.d.ts'.length);
  return existsSync(svelteSourcePath) ? svelteSourcePath : absolutePath;
};

const sortGraph = (graph) => {
  const dependencyPaths = Object.values(graph).flat();
  const graphPaths = uniqueSorted([...Object.keys(graph), ...dependencyPaths]);

  return Object.fromEntries(
    graphPaths.map((graphPath) => [graphPath, uniqueSorted(graph[graphPath] ?? [])]),
  );
};

const mergeGraphs = (graphs) =>
  sortGraph(
    graphs
      .flatMap((graph) => Object.entries(graph))
      .reduce(
        (mergedGraph, [graphPath, dependencies]) => ({
          ...mergedGraph,
          [graphPath]: uniqueSorted([...(mergedGraph[graphPath] ?? []), ...dependencies]),
        }),
        {},
      ),
  );

const collectSvelteFiles = (rootDirectory, excludeRegExp) => {
  const exclusionPatterns = excludeRegExp.map((pattern) => new RegExp(pattern));
  const isExcluded = (absolutePath) => {
    const graphPath = toGraphPath(rootDirectory, absolutePath);
    return exclusionPatterns.some((pattern) => pattern.test(graphPath));
  };
  const collect = (directory) =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
      const absolutePath = join(directory, entry.name);
      if (isExcluded(absolutePath)) {
        return [];
      }
      if (entry.isDirectory()) {
        return collect(absolutePath);
      }
      return entry.isFile() && absolutePath.endsWith('.svelte') ? [absolutePath] : [];
    });

  return collect(rootDirectory).sort((first, second) => first.localeCompare(second));
};

export const buildDependencyGraph = async (rootDirectory) => {
  const absoluteRoot = resolve(rootDirectory);
  const { tsConfigPaths, ...configuration } = loadConfiguration(absoluteRoot);
  const compilerOptions = loadCompilerOptions(absoluteRoot, tsConfigPaths);
  const madgeResult = await madge(absoluteRoot, {
    ...configuration,
    tsConfig: { options: compilerOptions },
  });
  const madgeTree = madgeResult.obj();

  const exclusionPatterns = configuration.excludeRegExp.map((pattern) => new RegExp(pattern));
  // Declaration stubs have no imports, so redirect their edges to the Svelte source.
  const normalizeMadgeGraph = (graph) =>
    mergeGraphs([
      Object.fromEntries(
        Object.entries(graph).map(([graphPath, dependencies]) => {
          const absolutePath = resolve(absoluteRoot, graphPath);
          const normalizedPath = toGraphPath(absoluteRoot, preferSvelteSource(absolutePath));
          return [
            normalizedPath,
            dependencies.map((dependency) =>
              toGraphPath(absoluteRoot, preferSvelteSource(resolve(absoluteRoot, dependency))),
            ),
          ];
        }),
      ),
    ]);

  // Precinct has no Svelte detective, so supply edges extracted from component scripts.
  const svelteGraph = Object.fromEntries(
    collectSvelteFiles(absoluteRoot, configuration.excludeRegExp).map((svelteFile) => {
      const source = readFileSync(svelteFile, 'utf8');
      const dependencies = extractSvelteImportSpecifiers(source)
        .map((specifier) => {
          const typescriptResolution = ts.resolveModuleName(
            specifier,
            svelteFile,
            compilerOptions,
            ts.sys,
          ).resolvedModule?.resolvedFileName;
          const resolvedPath =
            (typescriptResolution ? resolve(absoluteRoot, typescriptResolution) : undefined) ??
            (specifier.startsWith('.') ? resolveRelativeFile(svelteFile, specifier) : undefined);
          if (!resolvedPath) {
            return undefined;
          }

          const preferredPath = preferSvelteSource(resolvedPath);
          const graphPath = toGraphPath(absoluteRoot, preferredPath);
          const isExcluded = exclusionPatterns.some((pattern) => pattern.test(graphPath));
          return isLocalGraphPath(graphPath) && !isExcluded ? graphPath : undefined;
        })
        .filter(Boolean);

      return [toGraphPath(absoluteRoot, svelteFile), uniqueSorted(dependencies)];
    }),
  );

  return mergeGraphs([normalizeMadgeGraph(madgeTree), svelteGraph]);
};

export const findCircularDependencies = async (rootDirectory) => {
  const graph = await buildDependencyGraph(rootDirectory);
  const result = await madge(graph);
  return result.circular();
};

const run = async () => {
  try {
    const circularDependencies = await findCircularDependencies(process.cwd());
    console.log(JSON.stringify(circularDependencies, null, 2));
    process.exitCode = circularDependencies.length > 0 ? 1 : 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
};

const entryPath = process.argv[1] ? resolve(process.argv[1]) : undefined;
if (entryPath === fileURLToPath(import.meta.url)) {
  await run();
}
