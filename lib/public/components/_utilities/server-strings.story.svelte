<!--
 
 Copyright © 2025 - 2026 Ping Identity Corporation. All right reserved.
 
 This software may be modified and distributed under the terms
 of the MIT license. See the LICENSE file for details.
 
 -->

<script lang="ts">
  import Sanitize from '$public/components/_utilities/server-strings.svelte';
  import Centered from '$public/components/primitives/box/centered.svelte';
  import Text from '$public/components/primitives/text/text.svelte';
</script>

<Centered>
  <Text>
    <Sanitize
      html={true}
      string="Signing up is fast and easy.<br>Already have an account? <a href='#/service/Login' onmouseover=alert('Danger!')>Sign In</a>"
    />
  </Text>
</Centered>
