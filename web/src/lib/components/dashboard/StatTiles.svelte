<script lang="ts">
  import type { DashboardStats } from '#lib/api/dashboard.ts';
  import { formatMoney, formatPct, formatR, formatRatio } from '#lib/trade/dashboard.ts';

  let { stats, riskBased = false }: { stats: DashboardStats; riskBased?: boolean } = $props();

  const tone = (n: number | null | undefined) => (n == null || n === 0 ? '' : n > 0 ? 'text-gain' : 'text-loss');
</script>

<div class="dash-tiles">
  <div class="card dash-tile" style="--i: 0">
    <div class="stat">
      <span class="stat__label">Net P&amp;L</span>
      <span class="stat__value stat__value--lg {tone(stats.net_pnl)}">{stats.trade_count ? formatMoney(stats.net_pnl) : '–'}</span>
      <span class="stat__caption">{stats.trade_count} closed {stats.trade_count === 1 ? 'trade' : 'trades'}, after fees</span>
    </div>
  </div>
  <div class="card dash-tile" style="--i: 1">
    <div class="stat">
      <span class="stat__label">Win rate</span>
      <span class="stat__value">{formatPct(stats.win_rate)}</span>
      <span class="stat__caption">{stats.winners} won · {stats.losers} lost{stats.breakeven ? ` · ${stats.breakeven} even` : ''}</span>
    </div>
  </div>
  <div class="card dash-tile" style="--i: 2">
    <div class="stat">
      <span class="stat__label">Profit factor</span>
      <span class="stat__value">{stats.trade_count && stats.profit_factor === null && stats.losers === 0 && stats.winners > 0 ? '∞' : formatRatio(stats.profit_factor)}</span>
      <span class="stat__caption">Money won for each $1 lost</span>
    </div>
  </div>
  <div class="card dash-tile" style="--i: 3">
    <div class="stat">
      <span class="stat__label">Avg win / avg loss</span>
      <span class="stat__value dash-tile__pair"><span class="text-gain">{formatMoney(stats.avg_win)}</span><span class="dash-tile__slash" aria-hidden="true">/</span><span class="text-loss">{formatMoney(stats.avg_loss)}</span></span>
      <span class="stat__caption">Largest: {formatMoney(stats.largest_win)} / {formatMoney(stats.largest_loss)}</span>
    </div>
  </div>
  <div class="card dash-tile" style="--i: 4">
    <div class="stat">
      <span class="stat__label">Expectancy</span>
      <span class="stat__value {tone(stats.expectancy)}">{formatMoney(stats.expectancy)}</span>
      <span class="stat__caption">Average result per trade</span>
    </div>
  </div>
  <div class="card dash-tile" style="--i: 5">
    <div class="stat">
      <span class="stat__label">Avg R</span>
      <span class="stat__value {tone(stats.avg_r_multiple)}">{formatR(stats.avg_r_multiple)}</span>
      <span class="stat__caption">{riskBased ? 'Measured against your planned risk' : 'From the risk you entered on each trade'}</span>
    </div>
  </div>
</div>
