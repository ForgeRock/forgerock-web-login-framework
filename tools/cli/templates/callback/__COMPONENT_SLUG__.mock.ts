import { createJourneyStep } from '$public/journey/_utilities/step.mock';

/**
 * Mock AM response for the __COMPONENT_NAME__ callback stories.
 * Replace the callback payload with the shape consumed by your implementation.
 */
export default createJourneyStep({
  authId: 'test-auth-id',
  callbacks: [
    {
      type: 'NameCallback',
      output: [{ name: 'prompt', value: '__COMPONENT_NAME__ prompt' }],
      input: [{ name: 'IDToken1', value: '' }],
      _id: 0,
    },
  ],
  stage: 'DefaultLogin',
});
