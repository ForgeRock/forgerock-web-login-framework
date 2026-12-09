/**
 *
 * Copyright © 2025 - 2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

export const docsExample = {
  type: 'ConsentMappingCallback',
  output: [
    {
      name: 'name',
      value: 'managedUser_managedUser',
    },
    {
      name: 'displayName',
      value: 'Test Mapping',
    },
    {
      name: 'icon',
      value: '',
    },
    {
      name: 'accessLevel',
      value: 'Actual Profile',
    },
    {
      name: 'isRequired',
      value: true,
    },
    {
      name: 'message',
      value: 'You consent to your data being shared with external services.',
    },
    {
      name: 'fields',
      value: [],
    },
  ],
  input: [
    {
      name: 'IDToken1',
      value: false,
    },
  ],
};
