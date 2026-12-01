<script lang="ts">
  import SiteHeader from '#lib/components/SiteHeader.svelte';
  import SiteFooter from '#lib/components/SiteFooter.svelte';

  let { children } = $props();
</script>

<SiteHeader variant="public" />
<main id="main">
  {@render children()}
</main>
<SiteFooter />
