<script lang="ts">
  import { onMount } from 'svelte';
  import { getUsage, type Usage } from '#lib/api/lists.ts';
  import { getProfile } from '#lib/api/profile.ts';
  import { meterText } from '#lib/trade/limits.ts';

  let usage = $state<Usage | null>(null);
  let plan = $state('free');

  onMount(async () => {
    try {
      usage = await getUsage();
    } catch {
      usage = null;
    }
    try {
      plan = (await getProfile()).plan_id;
    } catch {
      /* the card still reads fine without it */
    }
  });
</script>

<section class="card settings-card" id="plan" aria-labelledby="plan-title">
  <header class="card__header">
    <div>
      <h2 class="card__title" id="plan-title">Plan and billing</h2>
      <p class="card__subtitle">Paid plans are not active yet. Everyone is on the {plan === 'free' ? 'Free' : plan} plan for now.</p>
    </div>
    <span class="badge badge--primary">{plan === 'free' ? 'Free plan' : plan}</span>
  </header>
  {#if usage}
    <ul class="settings-meters">
      <li>{meterText(usage.trades, 'trades')}</li>
      <li>{meterText(usage.lists, 'lists')}</li>
      <li>{meterText(usage.screenshots, 'screenshots')}</li>
    </ul>
  {/if}
  <p class="text-muted">Basic and Pro are coming. There is nothing to buy or change here yet.</p>
</section>
