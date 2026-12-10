<!--
  Custom page footer wrapper (seeded template).
  ────────────────────────────────────────────
  This file is generated on first build from the framework's wrapper templates
  (internal/journey/_utilities/registry/wrapper-templates/). It is your file: the
  framework renders it below the journey container (inside the root div of
  apps/login-app/src/routes/(app)/+page.svelte). It is never overwritten once
  it exists — not by rebuilds, not by `ping-lf update` — so edit it freely;
  your changes survive framework upgrades.

  HOW IT RENDERS
  ──────────────
  The footer mounts client-side only: it first renders once a journey step
  arrives, then stays mounted for the rest of the session (no flicker while
  steps load, switch journeys, or redirect on completion).

  PROPS
  ─────
  The wrapper receives exactly one prop:

    journeyName: string
      Name of the journey currently driving the page (e.g. "Login",
      "Register"). `''` means the AM default journey — the one the tenant
      serves when the URL names no journey. Show your default-journey view
      in that case; the footer always renders something.

  The framework passes no other props. Do not add required props of your own —
  they will arrive undefined. Anything you need beyond `journeyName`, derive
  inside this component from the framework exports.
-->

<script lang="ts">
  // ─── Framework imports ──────────────────────────────────────────────────────
  /**
   * Import everything you need from '$login-framework' — the
   * framework's centralized exports for custom components. No need to reach
   * into internal aliases like $internal, $components, or $journey directly.
   *
   * Available exports (see experimental/custom/login-framework.ts for the full list).
   */
  import type { CustomWrapperProps } from '$login-framework';

  /** The one prop the framework passes: the active journey name (`''` = default).
   * The default markup is an empty placeholder, so the prop reads as unused
   * until a customer branches on it; ignore the compiler warning here.
   */
  // svelte-ignore export_let_unused
  export let journeyName: CustomWrapperProps['journeyName'] = '';
</script>

<!--
  Default markup: neutral no-op placeholder. Replace it with your own branding.

  Example — branch the markup on the prop value. Render the copyright line
  plus "Create your account" when journeyName is "Register", the plain
  copyright line when it is the empty string (that is the AM default journey,
  the case where the URL named no journey), and a journeyName-suffixed
  copyright line otherwise. In Svelte that is an if/else if/else chain on
  journeyName.

  All Tailwind classes use the framework's tw_ prefix so theme compilation
  picks them up (see themes/default/config.cjs — prefix: 'tw_').
-->
<footer class="tw_hidden"></footer>

<!--
  Scoped styles for this wrapper. They apply only here — they won't leak to the
  rest of the widget.
-->
<style>
  /* Add your custom footer styles here. */
</style>
