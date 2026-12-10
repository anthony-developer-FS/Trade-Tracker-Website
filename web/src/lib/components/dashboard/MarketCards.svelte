<script lang="ts">
  import type { MarketStats } from '#lib/api/dashboard.ts';
  import { formatMoney, formatPct, formatRatio, MARKETS } from '#lib/trade/dashboard.ts';

  let { markets, selected, onpick }: { markets: MarketStats[]; selected?: string; onpick: (market: string | undefined) => void } = $props();
  const label = (id: string) => MARKETS.find((m) => m.id === id)?.label ?? id;
  const tone = (n: number) => (n > 0 ? 'text-gain' : n < 0 ? 'text-loss' : '');
</script>

<section aria-labelledby="dash-markets" style="--i: 12">
  <h2 class="dash-section-title" id="dash-markets">By market</h2>
  <div class="dash-markets">
    {#each markets as m (m.market)}
      <button class="card dash-market" class:is-selected={selected === m.market} type="button" aria-pressed={selected === m.market} disabled={m.trade_count === 0 && selected !== m.market}
        onclick={() => onpick(selected === m.market ? undefined : m.market)}>
        <span class="dash-market__name">{label(m.market)}</span>
        <span class="dash-market__pnl {tone(m.net_pnl)}">{m.trade_count ? formatMoney(m.net_pnl) : '–'}</span>
        <span class="stat__caption">{m.trade_count} {m.trade_count === 1 ? 'trade' : 'trades'} · {formatPct(m.win_rate)} win · PF {formatRatio(m.profit_factor)}</span>
      </button>
    {/each}
  </div>
</section>
