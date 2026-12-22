import type { RecognizeWebComponentConfiguration } from '@forgerock/recognize/types';

export function recognize(_configuration: RecognizeWebComponentConfiguration): never {
  throw new Error('PingOne Recognize requires the ES module widget build.');
}
