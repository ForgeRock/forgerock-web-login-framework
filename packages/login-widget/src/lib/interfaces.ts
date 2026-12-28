/**
 *
 * Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import type { SignalsInitializationOptions } from '@forgerock/protect/types';
import type { z } from 'zod';

import type {
  customComponentsConfigSchema,
  journeyRestartConfigSchema,
  loggerConfigSchema,
  middlewareSchema,
  serverConfigSchema,
  storageConfigSchema,
} from './widget.schemas';
import type { captchaConfigSchema } from '$internal/captcha.config';
import type { partialStringsSchema } from '$internal/locale.store';
import type { OAuthTokenStoreValue } from '$internal/oauth/oauth.store';
import type { oidcClientConfigSchema } from '$internal/oidc/oidc.store';
import type { UserStoreValue } from '$internal/user/user.store';
import type { journeyConfigSchema } from '$journey/config.store';
import type { JourneyStoreValue } from '$public/journey/journey.interfaces';
import type { partialLinksSchema } from '$public/links.store';
import type { ProtectConfig } from '$public/protect/protect.store';
import type { partialStyleSchema } from '$public/style.store';

export interface JourneyOptions {
  oauth?: boolean; // defaults to true
  user?: boolean; // defaults to true
}
export interface JourneyOptionsChange {
  journey: string;
  query?: Record<string, string>;
}
export interface JourneyOptionsStart {
  journey?: string;
  query?: Record<string, string>;
  resumeUrl?: string; // current URL if resuming a journey
  recaptchaAction?: string;
}
export interface ModalApi {
  close(args?: { reason: 'auto' | 'external' | 'user' }): void;
  onClose(fn: (args: { reason: 'auto' | 'external' | 'user' }) => void): void;
  onMount(fn: () => void): void;
  open(options?: JourneyOptions): void;
}
export interface Response {
  journey?: JourneyStoreValue;
  oauth?: OAuthTokenStoreValue;
  user?: UserStoreValue;
}

export interface Protect {
  start: (
    config: ProtectConfig | SignalsInitializationOptions,
  ) => Promise<void | { error: string }>;
  resumeBehavioralData: () => void | { error: string };
  pauseBehavioralData: () => void | { error: string };
  getData: () => Promise<string | { error: string }>;
}

export interface WidgetConfigOptions {
  // serverConfig, logger, and middleware are passed to both the journey and OIDC clients.
  serverConfig: z.infer<typeof serverConfigSchema>;
  realmPath?: string;
  logger?: z.infer<typeof loggerConfigSchema>;
  middleware?: z.infer<typeof middlewareSchema>;
  storage?: z.infer<typeof storageConfigSchema>;
  captcha?: z.infer<typeof captchaConfigSchema>;
  customComponents?: z.infer<typeof customComponentsConfigSchema>;
  oidcClient?: Omit<z.infer<typeof oidcClientConfigSchema>, 'serverConfig'>;
  content?: z.infer<typeof partialStringsSchema>;
  journeys?: z.infer<typeof journeyConfigSchema>;
  journeyRestart?: z.infer<typeof journeyRestartConfigSchema>;
  links?: z.infer<typeof partialLinksSchema>;
  style?: z.infer<typeof partialStyleSchema>;
}
