<script lang="ts">
  import type { DayMark, PeriodTotals } from '#lib/api/calendar-core.ts';
  import { formatMoney } from '#lib/trade/dashboard.ts';

  /** `best` and `worst` are a day or a month (the label tells which). */
  let { totals, best, worst, unit, fmtMark }: {
    totals: PeriodTotals;
    best: DayMark | { month: number; net_pnl: number } | null;
    worst: DayMark | { month: number; net_pnl: number } | null;
    unit: 'day' | 'month';
    fmtMark: (m: DayMark | { month: number; net_pnl: number }) => string;
  } = $props();
  const tone = (n: number) => (n > 0 ? 'text-gain' : n < 0 ? 'text-loss' : '');
</script>

<section class="card cal-summary" aria-label="{unit === 'day' ? 'Month' : 'Year'} summary" style="--i: 1">
  <dl class="cal-summary__grid">
    <div><dt>Net P&amp;L</dt><dd class="cal-summary__big {tone(totals.net_pnl)}">{formatMoney(totals.net_pnl)}</dd></div>
    <div><dt>Trades</dt><dd>{totals.trade_count}</dd></div>
    <div><dt>Trading days</dt><dd>{totals.trading_days}</dd></div>
    <div><dt>Winning days</dt><dd class="text-gain">{totals.win_days}</dd></div>
    <div><dt>Losing days</dt><dd class="text-loss">{totals.loss_days}</dd></div>
    <div><dt>Best {unit}</dt><dd>{#if best}<span class="text-gain">{formatMoney(best.net_pnl)}</span> <small>{fmtMark(best)}</small>{:else}–{/if}</dd></div>
    <div><dt>Worst {unit}</dt><dd>{#if worst}<span class="text-loss">{formatMoney(worst.net_pnl)}</span> <small>{fmtMark(worst)}</small>{:else}–{/if}</dd></div>
  </dl>
</section>
