<script lang="ts">
  import { page } from '$app/state';
  import SiteHeader from '#lib/components/SiteHeader.svelte';
  import SiteFooter from '#lib/components/SiteFooter.svelte';

  let { children } = $props();

  const home = $derived(page.route.id === '/(site)');
  const homeLinks = [
    { href: '#features', label: 'Features' },
    { href: '#how-it-works', label: 'How it works' },
    { href: '#markets', label: 'Markets' },
    { href: '#brokers', label: 'Brokers' }
  ];
</script>

<SiteHeader
  variant="public"
  transparent={home}
  showThemeToggle={!home}
  links={home ? homeLinks : []}
/>
<main id="main">
  {@render children()}
</main>
<SiteFooter />
