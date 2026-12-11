import { createJourneyStep } from '$public/journey/_utilities/step.mock';

/**
 * Mock AM response for the __COMPONENT_NAME__ stage stories.
 * Replace the callbacks with the payload returned by your journey page node.
 */
export default createJourneyStep({
  authId: 'test-auth-id',
  callbacks: [
    {
      type: 'NameCallback',
      output: [{ name: 'prompt', value: 'User Name' }],
      input: [{ name: 'IDToken1', value: '' }],
      _id: 0,
    },
  ],
  stage: '__COMPONENT_NAME__',
});
