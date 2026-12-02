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
