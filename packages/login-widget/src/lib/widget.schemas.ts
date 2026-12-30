/**
 *
 * Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { z } from 'zod';

import type {
  CustomLogger,
  CustomStorageObject,
  RequestMiddleware,
} from '@forgerock/oidc-client/types';

/**
 * Runtime validation for widget options consumed by the journey and OIDC clients.
 */

const wellknownSchema = z
  .string({
    error: (issue) =>
      issue.input === undefined
        ? 'serverConfig.wellknown is required to configure the widget'
        : 'serverConfig.wellknown must be a URL string',
  })
  .url({ message: 'serverConfig.wellknown must be a full URL' });

const baseUrlSchema = z
  .string({
    error: (issue) =>
      issue.input === undefined
        ? 'serverConfig.baseUrl is required when wellknown is not provided'
        : 'serverConfig.baseUrl must be a URL string',
  })
  .url({
    message: 'serverConfig.baseUrl must be an HTTP(S) URL',
    protocol: /^https?$/,
  });

export const serverConfigSchema = z.union([
  z.object({ wellknown: wellknownSchema }).strict(),
  z
    .object({
      baseUrl: baseUrlSchema,
      wellknown: wellknownSchema.optional(),
    })
    .strict(),
]);

type OidcServerConfig = z.infer<typeof serverConfigSchema> & { wellknown: string };

export const oidcServerConfigSchema = serverConfigSchema.refine(
  (serverConfig): serverConfig is OidcServerConfig => serverConfig.wellknown !== undefined,
  {
    error: 'serverConfig.wellknown is required when `oidcClient` is configured',
    path: ['wellknown'],
  },
);

export const loggerConfigSchema = z
  .object({
    level: z.union([
      z.literal('none'),
      z.literal('error'),
      z.literal('warn'),
      z.literal('info'),
      z.literal('debug'),
    ]),
    custom: z
      .custom<CustomLogger>((value) => typeof value === 'object' && value !== null)
      .optional(),
  })
  .strict();

export const middlewareSchema = z.array(
  z.custom<RequestMiddleware>((value) => typeof value === 'function'),
);

export const storageConfigSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.union([z.literal('localStorage'), z.literal('sessionStorage')]),
    name: z.string(),
    prefix: z.string().optional(),
  }),
  z.object({
    type: z.literal('custom'),
    name: z.string(),
    prefix: z.string().optional(),
    custom: z.object({
      get: z.custom<CustomStorageObject['get']>((val) => typeof val === 'function'),
      set: z.custom<CustomStorageObject['set']>((val) => typeof val === 'function'),
      remove: z.custom<CustomStorageObject['remove']>((val) => typeof val === 'function'),
    }),
  }),
]);

export const journeyRestartConfigSchema = z
  .object({
    fallbackJourney: z.string().trim().min(1).optional(),
    autoRestart: z.boolean().optional(),
  })
  .strict();

export const customComponentsConfigSchema = z
  .object({
    url: z.string().url({ message: 'customComponents.url must be a full URL' }),
  })
  .strict();
