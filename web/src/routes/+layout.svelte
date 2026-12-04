<script lang="ts">
  import { onMount } from 'svelte';
  import { startAuth } from '#lib/auth/session.svelte.ts';
  import { theme } from '#lib/theme.svelte.ts';
  import { PUBLIC_SITE_ENV } from '$app/env/public';
  import { isStaging } from '#lib/site-env.ts';

  import '#lib/styles/themes/popmarket.css';
  import '#lib/styles/base.css';
  import '#lib/styles/components/buttons.css';
  import '#lib/styles/components/forms.css';
  import '#lib/styles/components/cards.css';
  import '#lib/styles/components/navigation.css';
  import '#lib/styles/components/layout.css';
  import '#lib/styles/components/tabs.css';
  import '#lib/styles/components/table.css';
  import '#lib/styles/components/dialog.css';
  import '#lib/styles/pages/auth.css';
  import '#lib/styles/pages/landing.css';
  import '#lib/styles/pages/legal.css';
  import '#lib/styles/pages/contact.css';

  let { children } = $props();

  onMount(() => {
    startAuth();
    return theme.init();
  });
</script>

<svelte:head>
  {#if isStaging(PUBLIC_SITE_ENV)}
    <meta name="robots" content="noindex, nofollow" />
  {/if}
</svelte:head>

<a class="skip-link" href="#main">Skip to content</a>

{@render children()}
