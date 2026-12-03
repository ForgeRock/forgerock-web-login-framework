/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

/**
 * Shared artifact entry.
 *
 * The artifact is the small, versioned, hostable module that customer
 * components and the editor import: the prop contracts, the closed placeholder
 * declarations, and the direction-clean primitives re-exports. It must never
 * reach journey internals — placeholders declare what a component may use,
 * and the runtime binds the real implementations (asserted by the artifact
 * closure test).
 */

// ─── Prop contracts ──────────────────────────────────────────────────────────

export type {
  CallbackContext,
  CallbackMetadataView,
  ComponentStyle,
  FormStatus,
  JourneyControls,
  JourneyStartOptions,
  JourneyStepView,
  StageForm,
  StageMetadata,
  StageProps,
} from './prop-contracts';

// ─── Contract version ────────────────────────────────────────────────────────

export { CONTRACT_VERSION } from './version';

// ─── Closed placeholder set ──────────────────────────────────────────────────

export {
  CallbackMapper,
  PLACEHOLDER_NAMES,
  compiledPlaceholderContract,
  isPlaceholderName,
  placeholderContract,
} from './placeholders';
export type {
  CallbackMapperContract,
  CallbackMapperProps,
  CompiledPlaceholderContract,
  PlaceholderCallback,
  PlaceholderName,
} from './placeholders';

// ─── Preview stubs ───────────────────────────────────────────────────────────
/**
 * The placeholder-to-stub resolution the editor sandbox binds for preview.
 * Part of the artifact's public surface: the sandbox imports this lookup, the
 * hosted build replaces the binding with the runtime implementations.
 */

export { previewStubFor } from './preview-stubs';
export type { PreviewStub } from './preview-stubs';
export type {
  CallbackPayloadView,
  MessageView,
  TextInputView,
  UnknownView,
} from './callback-payload.utilities';

// ─── Direction-clean primitives ──────────────────────────────────────────────
/**
 * Re-exports that stay inside the artifact's declared closure: primitives and
 * icons with no journey-internal imports. Each export is explicit (no
 * wildcards); the closure test makes additions a reviewed event.
 */

/** Inline dismissable alert banner (error, warning, info). */
export { default as Alert } from '../components/primitives/alert/alert.svelte';

/** Themed submit / action button. */
export { default as Button } from '../components/primitives/button/button.svelte';

/** Bare checkbox input. */
export { default as Checkbox } from '../components/primitives/checkbox/checkbox.svelte';

/** Form wrapper that wires up submit handling and ARIA semantics. */
export { default as Form } from '../components/primitives/form/form.svelte';

/** CSS grid layout wrapper. */
export { default as Grid } from '../components/primitives/grid/grid.svelte';

/** Bare text input element. */
export { default as Input } from '../components/primitives/input/input.svelte';

/** Form label element. */
export { default as Label } from '../components/primitives/label/label.svelte';

/** Validation / helper message displayed below an input. */
export { default as InputMessage } from '../components/primitives/message/input-message.svelte';

/** Bare radio input. */
export { default as Radio } from '../components/primitives/radio/radio.svelte';

/** Bare select (dropdown) element. */
export { default as Select } from '../components/primitives/select/select.svelte';

/** Anchor / navigation link element. */
export { default as Link } from '../components/primitives/link/link.svelte';

/** Inline text / paragraph element. */
export { default as Text } from '../components/primitives/text/text.svelte';

/** Horizontally and vertically centred container. */
export { default as Centered } from '../components/primitives/box/centered.svelte';

/** Loading spinner. */
export { default as Spinner } from '../components/primitives/spinner/spinner.svelte';

/** Localized string: renders the catalog string for a key, with fallback text. */
export { default as T } from '../components/_utilities/locale-strings.svelte';

// ─── Direction-clean compositions ────────────────────────────────────────────
/**
 * Compound input patterns that build on the primitives above. Each family
 * imports only shared primitives, shared interfaces, and svelte, so they
 * satisfy the same closure rules as the primitives.
 */

/** Vertically-stacked label + input. Use for text / password inputs. */
export { default as Stacked } from '../components/compositions/input-stacked/stacked-label.svelte';

/** Floating label + input. */
export { default as Floating } from '../components/compositions/input-floating/floating-label.svelte';

/** Animated checkbox (checked state animates). */
export { default as CheckboxAnimated } from '../components/compositions/checkbox/animated.svelte';

/** Standard (non-animated) checkbox. */
export { default as CheckboxStandard } from '../components/compositions/checkbox/standard.svelte';

/** Animated radio button. */
export { default as RadioAnimated } from '../components/compositions/radio/animated.svelte';

/** Standard (non-animated) radio button. */
export { default as RadioStandard } from '../components/compositions/radio/standard.svelte';

/** Select with a floating label. */
export { default as SelectFloating } from '../components/compositions/select-floating/floating-label.svelte';

/** Select with a stacked label. */
export { default as SelectStacked } from '../components/compositions/select-stacked/stacked-label.svelte';

// ─── i18n helpers ────────────────────────────────────────────────────────────
/**
 * Pure string utilities for rendering and normalizing localized text. These
 * are functions over the strings store, not stores themselves, so they stay
 * inside the artifact's closure.
 */

/** Looks up a translation key and returns the localised string, with fallbacks. */
export { interpolate, textToKey, convertStringToKey } from '../i18n.utilities';

// ─── Surface icons ───────────────────────────────────────────────────────────
/**
 * The 19 curated icons the widget surface uses (navigation, form, status).
 * The brand icons (social sign-on logos) are deliberately not exported: they
 * are part of the built-in select-idp renderer, not the author surface.
 */

export { default as AccountIcon } from '../components/icons/account-icon.svelte';
export { default as ActionIcon } from '../components/icons/action-icon.svelte';
export { default as AlertIcon } from '../components/icons/alert-icon.svelte';
export { default as ClipboardIcon } from '../components/icons/clipboard-icon.svelte';
export { default as EmailIcon } from '../components/icons/email-icon.svelte';
export { default as EyeIcon } from '../components/icons/eye-icon.svelte';
export { default as FingerprintIcon } from '../components/icons/fingerprint-icon.svelte';
export { default as HomeIcon } from '../components/icons/home-icon.svelte';
export { default as InfoIcon } from '../components/icons/info-icon.svelte';
export { default as KeyIcon } from '../components/icons/key-icon.svelte';
export { default as LeftArrowIcon } from '../components/icons/left-arrow-icon.svelte';
export { default as LockIcon } from '../components/icons/lock-icon.svelte';
export { default as MobileIcon } from '../components/icons/mobile-icon.svelte';
export { default as NewUserIcon } from '../components/icons/new-user-icon.svelte';
export { default as ShieldCheckIcon } from '../components/icons/shield-check-icon.svelte';
export { default as ShieldIcon } from '../components/icons/shield-icon.svelte';
export { default as VerifiedIcon } from '../components/icons/verified-icon.svelte';
export { default as WarningIcon } from '../components/icons/warning-icon.svelte';
export { default as XIcon } from '../components/icons/x-icon.svelte';
