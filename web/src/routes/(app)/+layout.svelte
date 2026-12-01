<script lang="ts">
  import { withoutBase } from '#lib/paths.ts';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  
  import { auth } from '#lib/auth/session.svelte.ts';
  import SiteHeader from '#lib/components/SiteHeader.svelte';

  let { children } = $props();

  // Page guard: anyone who is not signed in is sent to log in, and brought back here after.
  $effect(() => {
    if (auth.loaded && !auth.user && !auth.signingOut) {
      const here = withoutBase(page.url.pathname) + page.url.search;
      goto(`${resolve('/(auth)/login')}?next=${encodeURIComponent(here)}`, { replaceState: true });
    }
  });
</script>

<SiteHeader variant="app" />
<main id="main" class="container container--wide app-main">
  {#if auth.user}
    {@render children()}
  {:else}
    <p class="text-muted" role="status">Checking your session…</p>
  {/if}
</main>

<style>
  .app-main {
    padding-block: var(--space-8) var(--space-16);
  }
</style>
