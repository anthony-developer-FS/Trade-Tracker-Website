<script lang="ts">
  import { auth } from '#lib/auth/session.svelte.ts';
  import { displayName } from '#lib/auth/helpers.ts';
</script>

<svelte:head>
  <title>Trade log · TradeLab</title>
</svelte:head>

<!-- Stand-in. The trade log (filters, market tabs, table) is ported in stage 3. -->
<h1>Trade log</h1>
{#if auth.user}
  <p>Signed in as <strong>{displayName(auth.user)}</strong>. The trade log is coming to the new site next.</p>
{/if}
