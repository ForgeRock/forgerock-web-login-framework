/**
 *
 * Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { derived, get } from 'svelte/store';

import { logErrorAndThrow } from '$internal/_utilities/errors.utilities';
import { captchaConfigSchema } from '$internal/captcha.config';
// Import the stores for initialization
import { componentStore } from '$internal/component.store';
import { initialize as initializeContent } from '$internal/locale.store';
import { initialize as initializeOauth } from '$internal/oauth/oauth.store';
import { createOidcClientStore } from '$internal/oidc/oidc.store';
import { initialize as initializeUser } from '$internal/user/user.store';
import { initialize as initializeJourneys } from '$journey/config.store';
import {
  autoRestartStore,
  fallbackJourneyStore,
  getJourneyClient,
  initialize as initializeJourney,
} from '$journey/journey.store';
import { setCustomBundleUrl } from '$public/custom-bundle-url.store';
import { initialize as initializeLinks } from '$public/links.store';
import { protectStore } from '$public/protect/protect.store';
import { initialize as initializeStyle } from '$public/style.store';
import {
  customComponentsConfigSchema,
  journeyRestartConfigSchema,
  loggerConfigSchema,
  middlewareSchema,
  oidcServerConfigSchema,
  serverConfigSchema,
  storageConfigSchema,
} from './widget.schemas';

import type { GetTokensOptions } from '@forgerock/oidc-client/types';
import type { Readable } from 'svelte/store';

import type { componentApi as _componentApi } from './_utilities/component.utilities';
import type {
  JourneyOptions,
  JourneyOptionsChange,
  JourneyOptionsStart,
  Protect,
  WidgetConfigOptions,
} from './interfaces';
import type { OAuthStore, OAuthTokenStoreValue } from '$internal/oauth/oauth.store';
import type { OidcClientStore } from '$internal/oidc/oidc.store';
import type { UserStore, UserStoreValue } from '$internal/user/user.store';
import type { JourneyStore, JourneyStoreValue } from '$public/journey/journey.interfaces';

/**
 * @function widgetApiFactory - Creates the widget API
 * @param {object} componentApi - The component API
 * @returns {object} - The widget API
 * @property {object} componentApi - The component API for either inline or modal
 * @property {function} configure - Async; configures the widget and constructs its clients
 * @property {function} getStores - Returns the stores: journeyStore, oauthStore, userStore
 * @property {object} journey - the journey API
 * @property {object} protect - the PingOne Protect API
 * @property {object} user - the user API
 */
export function widgetApiFactory(componentApi: ReturnType<typeof _componentApi>) {
  let journeyStore: JourneyStore;
  let oauthStore: OAuthStore;
  let userStore: UserStore;
  let oidcClientStore: OidcClientStore | undefined;

  function getStores() {
    return {
      journeyStore,
      oauthStore,
      userStore,
    };
  }
  function resetAndRestartStores() {
    // Reset stores
    journeyStore.reset();
    oauthStore.reset();
    userStore.reset();
  }

  /**
   * @function configure - Configures the widget and constructs its clients.
   * @param {WidgetConfigOptions} options - The configuration options for the widget
   * @returns {Promise<void>} Resolves once the Journey Client (and the OIDC client, if configured) is constructed
   * @throws {Error} If required server configuration is missing, if config is invalid (Zod), or if a client fails to construct
   */
  async function configure(options: WidgetConfigOptions): Promise<void> {
    const serverConfig = serverConfigSchema.parse(options.serverConfig);
    const journeyRestart = journeyRestartConfigSchema.parse(options.journeyRestart ?? {});
    const logger = options.logger && loggerConfigSchema.parse(options.logger);
    const middleware = options.middleware && middlewareSchema.parse(options.middleware);
    const storage = options.storage && storageConfigSchema.parse(options.storage);
    const customComponents =
      options.customComponents && customComponentsConfigSchema.parse(options.customComponents);
    setCustomBundleUrl(customComponents?.url ?? null);
    const oidcServerConfig = options.oidcClient
      ? oidcServerConfigSchema.parse(options.serverConfig)
      : undefined;
    const oidcClientConfig =
      options.oidcClient && oidcServerConfig
        ? {
            ...options.oidcClient,
            serverConfig: { wellknown: oidcServerConfig.wellknown },
          }
        : undefined;

    // initialize journey client
    journeyStore = initializeJourney(
      {
        serverConfig,
        ...(options.realmPath !== undefined && { realmPath: options.realmPath }),
      },
      { ...(options.captcha && { captcha: captchaConfigSchema.parse(options.captcha) }) },
      middleware,
      logger,
    );
    await getJourneyClient();

    // initialize oidc client, if present
    if (oidcClientConfig) {
      oidcClientStore = createOidcClientStore(oidcClientConfig, middleware, logger, storage);
      const oidcClient = await oidcClientStore.getClient();
      if ('error' in oidcClient) {
        throw new Error(`Failed to construct the OIDC client: ${String(oidcClient.error)}`);
      }
    }

    // OAuth and User stores derive from the OIDC client store (undefined when OIDC isn't configured).
    oauthStore = initializeOauth(oidcClientStore, options.oidcClient);
    userStore = initializeUser(oidcClientStore);

    initializeContent(options.content);
    initializeJourneys(options.journeys);
    initializeLinks(options.links);
    initializeStyle(options.style);
    fallbackJourneyStore.set(journeyRestart.fallbackJourney);
    autoRestartStore.set(journeyRestart.autoRestart ?? true);
  }
  const journey = (options?: JourneyOptions) => {
    if (!journeyStore || !oauthStore || !userStore) {
      logErrorAndThrow('missingStores');
    }

    const requestsOauth = options?.oauth ?? true;
    const requestsUser = options?.user ?? true;
    const {
      subscribe,
    }: Readable<{ journey: JourneyStoreValue; oauth: OAuthTokenStoreValue; user: UserStoreValue }> =
      derived(
        [journeyStore, oauthStore, userStore],
        ([$journeyStore, $oauthStore, $userStore], set) => {
          set({
            journey: $journeyStore,
            oauth: $oauthStore,
            user: $userStore,
          });

          if ($oauthStore.error || $userStore.error) {
            // If we get any errors from the stores, close the modal
            formFactor === 'modal' && componentApi.close({ reason: 'auto' });
          }

          if ($journeyStore.successful && $oauthStore.successful && $userStore.completed) {
            formFactor === 'modal' && componentApi.close({ reason: 'auto' });
          } else if ($journeyStore.successful && $oauthStore.successful) {
            if (requestsUser && $userStore.loading === false && $userStore.completed === false) {
              userStore.get();
            } else if (!requestsUser) {
              formFactor === 'modal' && componentApi.close({ reason: 'auto' });
            }
          } else if ($journeyStore.successful) {
            if (requestsOauth && $oauthStore.loading === false && $oauthStore.completed === false) {
              if ($oauthStore.code && $oauthStore.state) {
                oauthStore.exchange();
              } else {
                oauthStore.background();
              }
            } else if (!requestsOauth) {
              formFactor === 'modal' && componentApi.close({ reason: 'auto' });
            }
          }
        },
      );
    // Create a simple reference to prevent repeated subscribing and unsubscribing
    let formFactor: 'modal' | 'inline' | null = null;

    function change(changeOptions: JourneyOptionsChange) {
      return start(changeOptions);
    }

    function start(startOptions?: JourneyOptionsStart) {
      // If starting a journey, let's reset the stores in case they had previous state
      oauthStore.reset();
      userStore.reset();

      // Grab the form factor and cache it
      formFactor = get(componentStore).type;

      if (startOptions?.resumeUrl) {
        journeyStore.resume(startOptions.resumeUrl);
      } else {
        journeyStore.start(
          startOptions?.journey
            ? {
                journey: startOptions.journey,
                ...(startOptions.query && { query: startOptions.query }),
              }
            : undefined,
          startOptions?.recaptchaAction,
        );
      }
      return new Promise((resolve, reject) => {
        const unsubscribe = subscribe((event) => {
          if (event.oauth.error || event.user.error) {
            reject(event);
            unsubscribe();
          }
          if (event.journey.successful && event.oauth.successful && event.user.completed) {
            resolve(event);
            unsubscribe();
          } else if (event.journey.successful && event.oauth.successful) {
            if (!requestsUser) {
              resolve(event);
              unsubscribe();
            }
          } else if (event.journey.successful) {
            if (!requestsOauth) {
              resolve(event);
              unsubscribe();
            }
          }
        });
      });
    }

    return { change, start, subscribe };
  };
  const user = {
    /**
     * User Info
     * @returns {{ get: () => Promise<UserStoreValue>, subscribe: Readable<UserStoreValue>['subscribe'] }}
     */
    info() {
      if (!journeyStore || !oauthStore || !userStore) {
        logErrorAndThrow('missingStores');
      }

      async function get() {
        const state = await userStore.get();
        if (state.error) {
          return Promise.reject(state);
        }
        return state;
      }

      return { get, subscribe: userStore.subscribe };
    },
    /**
     * Logout a user from an AM Session
     * @async
     * @param: void
     * @returns: Promise<void>
     * @throws {Error} If called before configure(), or if server-side session/token termination fails
     **/
    async logout() {
      if (!journeyStore || !oauthStore || !userStore) {
        logErrorAndThrow('missingStores');
      }

      /**
       * 1. journeyClient.terminate() — POST /sessions?_action=logout, destroys the AM SSO session
       * 2. oidcClient.user.logout() — end_session_endpoint (OIDC session) + revocation_endpoint
       * (access token) + clears local token storage.
       */
      try {
        const journeyClient = await getJourneyClient();
        await journeyClient.terminate();

        const oidcClientValue = oidcClientStore ? get(oidcClientStore) : null;
        if (oidcClientValue && !('error' in oidcClientValue)) {
          await oidcClientValue.user.logout();
        }

        resetAndRestartStores();
      } catch (err) {
        // Regardless of errors, reset all stores and restart journey
        resetAndRestartStores();
        throw err;
      }
    },
    /**
     * Tokens
     * @returns {{ get: (options?: GetTokensOptions) => Promise<OAuthTokenStoreValue>, subscribe: Readable<OAuthTokenStoreValue>['subscribe'] }}
     */
    tokens() {
      if (!journeyStore || !oauthStore || !userStore) {
        logErrorAndThrow('missingStores');
      }

      async function get(options?: GetTokensOptions) {
        const state = await oauthStore.get(options);
        if (state.error) {
          return Promise.reject(state);
        }
        return state;
      }

      return { get, subscribe: oauthStore.subscribe };
    },
  };

  return {
    component: componentApi,
    configure,
    getStores,
    journey,
    protect: {
      start: protectStore.start,
      getData: protectStore.getData,
      pauseBehavioralData: protectStore.pauseBehavioralData,
      resumeBehavioralData: protectStore.resumeBehavioralData,
    } satisfies Protect,
    user,
  };
}
