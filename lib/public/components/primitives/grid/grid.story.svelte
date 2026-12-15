<!--
 
 Copyright © 2025 - 2026 Ping Identity Corporation. All right reserved.
 
 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.
 
 -->

<script lang="ts">
  /* eslint @typescript-eslint/no-empty-function: "off" */
  import Input from '$public/components/compositions/input-floating/floating-label.svelte';
  import Button from '$public/components/primitives/button/button.svelte';
  import Grid from './grid.svelte';
</script>

<Grid num={3}>
  <Input isFirstInvalidInput={false} key="firstName" label="First name" onChange={() => {}} />
  <Input isFirstInvalidInput={false} key="middleName" label="Middle name" onChange={() => {}} />
  <Input isFirstInvalidInput={false} key="lastName" label="Last name" onChange={() => {}} />
</Grid>

<Grid num={2}>
  <Button onClick={() => {}} style="secondary">Cancel</Button>
  <Button onClick={() => {}} style="primary">Next</Button>
</Grid>
