<script lang="ts">
  import type { Highlight } from '#lib/api/dashboard.ts';
  import { formatMoney, formatPct } from '#lib/trade/dashboard.ts';

  let { best, costly }: { best: Highlight | null; costly: Highlight | null } = $props();
</script>

<div class="dash-highlights">
  <section class="card dash-highlight dash-highlight--best" aria-labelledby="dash-best" style="--i: 7">
    <h2 class="dash-highlight__eyebrow" id="dash-best">Best setup</h2>
    {#if best}
      <p class="dash-highlight__name">{best.name}</p>
      <p class="dash-highlight__value text-gain">{formatMoney(best.net_pnl)}</p>
      <p class="stat__caption">{best.trade_count} {best.trade_count === 1 ? 'trade' : 'trades'} · {formatPct(best.win_rate)} win rate</p>
    {:else}
      <p class="text-muted">No setups with closed trades yet. Pick a setup when you add a trade.</p>
    {/if}
  </section>
  <section class="card dash-highlight dash-highlight--costly" aria-labelledby="dash-costly" style="--i: 8">
    <h2 class="dash-highlight__eyebrow" id="dash-costly">Costliest habit</h2>
    {#if costly}
      <p class="dash-highlight__name">{costly.name}</p>
      <p class="dash-highlight__value text-loss">{formatMoney(costly.net_pnl)}</p>
      <p class="stat__caption">{costly.trade_count} {costly.trade_count === 1 ? 'trade' : 'trades'} tagged · {formatPct(costly.win_rate)} win rate</p>
    {:else}
      <p class="text-muted">No costly habits in this period.</p>
    {/if}
  </section>
</div>
