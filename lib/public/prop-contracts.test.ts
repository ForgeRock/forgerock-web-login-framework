/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { describe, expectTypeOf, it } from 'vitest';

import type {
  BaseCallback,
  JourneyStep as ClientJourneyStep,
} from '@forgerock/journey-client/types';

import type {
  CallbackMetadata,
  CallbackProps,
  CallbackView,
  JourneyControls,
  JourneyStep,
  StageForm,
  StageMetadata,
  StageProps,
} from './prop-contracts';
import type { Maybe } from '$public/interfaces';
import type {
  CallbackMetadata as JourneyCallbackMetadata,
  JourneyStoreValue,
  SelfSubmitFunction,
  StageFormObject,
  StageJourneyObject,
  StepMetadata,
} from '$public/journey/journey.interfaces';
import type { StyleObject } from '$public/style.store';

interface RegistryCallbackProps {
  readonly callback: BaseCallback;
  readonly callbackMetadata: Maybe<JourneyCallbackMetadata>;
  readonly selfSubmitFunction: SelfSubmitFunction;
  readonly stepMetadata: Maybe<StepMetadata>;
  readonly style: StyleObject;
}

describe('stage prop contracts', () => {
  it('describes the form and navigation objects supplied by the runtime', () => {
    expectTypeOf<StageForm>().toEqualTypeOf<StageFormObject>();
    expectTypeOf<JourneyControls>().toEqualTypeOf<StageJourneyObject>();
    expectTypeOf<StageForm['submit']>().returns.toEqualTypeOf<void>();
    expectTypeOf<JourneyControls['pop']>().returns.toEqualTypeOf<Promise<void>>();
    expectTypeOf<JourneyControls['push']>().returns.toEqualTypeOf<Promise<void>>();
  });

  it('describes the step and metadata supplied by the runtime', () => {
    expectTypeOf<JourneyStep>().toEqualTypeOf<ClientJourneyStep>();
    expectTypeOf<StageProps['step']>().toEqualTypeOf<ClientJourneyStep>();
    expectTypeOf<StageMetadata>().toEqualTypeOf<NonNullable<JourneyStoreValue['metadata']>>();
    expectTypeOf<StageProps['metadata']>().toEqualTypeOf<JourneyStoreValue['metadata']>();
  });

  it('includes the bound form element passed to every stage', () => {
    expectTypeOf<StageProps['formEl']>().toEqualTypeOf<HTMLFormElement | null>();
  });

  it('describes the complete metadata supplied to callbacks', () => {
    expectTypeOf<CallbackMetadata>().toEqualTypeOf<JourneyCallbackMetadata>();
  });
});

function acceptCallbackView(callback: CallbackView): CallbackView {
  return callback;
}

describe('callback prop contracts', () => {
  it('accepts a supported callback with its wire payload', () => {
    const callback = acceptCallbackView({
      type: 'NameCallback',
      payload: { output: [{ name: 'prompt', value: 'User Name' }] },
    });
    expectTypeOf(callback).toMatchTypeOf<CallbackView>();
  });

  it('rejects unsupported callback types', () => {
    // @ts-expect-error Unsupported discriminators must not be accepted.
    acceptCallbackView({ type: 'UnsupportedCallback', payload: { output: [] } });
  });

  it('rejects arbitrary payload properties', () => {
    // @ts-expect-error Payloads must use the callback wire properties.
    acceptCallbackView({ type: 'NameCallback', payload: { unexpected: true } });
  });

  it('requires the callback output array and complete named values', () => {
    // @ts-expect-error The SDK callback payload requires output values.
    acceptCallbackView({ type: 'NameCallback', payload: { input: [] } });
    // @ts-expect-error Each output entry requires both name and value.
    acceptCallbackView({ type: 'NameCallback', payload: { output: [{ name: 'prompt' }] } });
  });

  it('rejects arbitrary callback types', () => {
    // @ts-expect-error Registry callbacks must be Journey Client instances.
    type UnsupportedCallbackProps = CallbackProps<string>;

    expectTypeOf<UnsupportedCallbackProps['callback']>().toEqualTypeOf<string>();
  });

  it('describes every prop forwarded by the callback registry', () => {
    expectTypeOf<CallbackProps<BaseCallback>>().toEqualTypeOf<RegistryCallbackProps>();
  });
});
