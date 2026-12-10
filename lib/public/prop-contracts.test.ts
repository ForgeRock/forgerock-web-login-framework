/**
 * Copyright © 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import { describe, expectTypeOf, it } from 'vitest';

import type { JourneyStep } from '@forgerock/journey-client/types';

import type {
  CallbackMetadataView,
  JourneyControls,
  JourneyStepView,
  StageForm,
  StageMetadata,
  StageProps,
} from './prop-contracts';
import type {
  CallbackMetadata,
  JourneyStoreValue,
  StageFormObject,
  StageJourneyObject,
} from '$public/journey/journey.interfaces';

describe('stage prop contracts', () => {
  it('describes the form and navigation objects supplied by the runtime', () => {
    expectTypeOf<StageForm>().toEqualTypeOf<StageFormObject>();
    expectTypeOf<JourneyControls>().toEqualTypeOf<StageJourneyObject>();
    expectTypeOf<StageForm['submit']>().returns.toEqualTypeOf<void>();
    expectTypeOf<JourneyControls['pop']>().returns.toEqualTypeOf<Promise<void>>();
    expectTypeOf<JourneyControls['push']>().returns.toEqualTypeOf<Promise<void>>();
  });

  it('describes the step and metadata supplied by the runtime', () => {
    expectTypeOf<JourneyStepView>().toEqualTypeOf<JourneyStep>();
    expectTypeOf<StageProps['step']>().toEqualTypeOf<JourneyStep>();
    expectTypeOf<StageMetadata>().toEqualTypeOf<NonNullable<JourneyStoreValue['metadata']>>();
    expectTypeOf<StageProps['metadata']>().toEqualTypeOf<JourneyStoreValue['metadata']>();
  });

  it('includes the bound form element passed to every stage', () => {
    expectTypeOf<StageProps['formEl']>().toEqualTypeOf<HTMLFormElement | null>();
  });

  it('describes the complete metadata supplied to callbacks', () => {
    expectTypeOf<CallbackMetadataView>().toEqualTypeOf<CallbackMetadata>();
  });
});
