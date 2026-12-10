<script lang="ts">
  import { resolve } from '$app/paths';
  import type { RecentTrade } from '#lib/api/dashboard.ts';
  import { formatMoney } from '#lib/trade/dashboard.ts';

  let { trades }: { trades: RecentTrade[] } = $props();
  const pnl = (t: RecentTrade) => (t.net_pnl === null || t.net_pnl === undefined ? null : Number(t.net_pnl));
  const tone = (n: number | null) => (n === null || n === 0 ? '' : n > 0 ? 'text-gain' : 'text-loss');
</script>

<section class="card dash-recent" aria-labelledby="dash-recent" style="--i: 13">
  <header class="card__header">
    <h2 class="card__title" id="dash-recent">Recent trades</h2>
    <a class="btn btn--ghost btn--sm" href={resolve('/(app)/app/trades')}>View all</a>
  </header>
  {#if trades.length}
    <ul class="dash-recent__list">
      {#each trades as t (t.id)}
        <li>
          <span class="dash-recent__symbol">{t.symbol}</span>
          <span class="badge">{t.direction}</span>
          <span class="text-muted">{t.trade_date}{t.status === 'open' ? ' · open' : ''}</span>
          <span class="dash-recent__pnl {tone(pnl(t))}">{formatMoney(pnl(t))}</span>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="text-muted">Nothing here yet.</p>
  {/if}
</section>
