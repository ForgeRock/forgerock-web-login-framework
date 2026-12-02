/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

/**
 * The shared contract's version. The artifact and the hosted build stamp every
 * validated record with the contract version the source was validated against;
 * the runtime treats a different major as incompatible and falls back to the
 * built-in renderer, while minor and patch differences stay compatible within
 * one major version of the Component API.
 */
export const CONTRACT_VERSION = '1.0.0' as const;
