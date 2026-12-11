<script lang="ts">
  import type { CalendarYearMonth } from '#lib/api/calendar-core.ts';
  import { MONTH_NAMES, shadeLevel } from '#lib/trade/calendar.ts';
  import { formatMoney } from '#lib/trade/dashboard.ts';

  let { year, months, onpick, onyear }: {
    year: number;
    months: CalendarYearMonth[];
    onpick: (month: string) => void;
    onyear: (year: number) => void;
  } = $props();
  const maxAbs = $derived(months.reduce((m, r) => Math.max(m, Math.abs(r.net_pnl)), 0));
</script>

<section class="card cal-year" aria-labelledby="cal-year-title" style="--i: 2">
  <header class="card__header">
    <h2 class="card__title" id="cal-year-title">{year}</h2>
    <div class="cal-nav">
      <button class="btn btn--ghost btn--sm" type="button" onclick={() => onyear(year - 1)} aria-label="Previous year">‹</button>
      <button class="btn btn--ghost btn--sm" type="button" onclick={() => onyear(0)}>This year</button>
      <button class="btn btn--ghost btn--sm" type="button" onclick={() => onyear(year + 1)} aria-label="Next year">›</button>
    </div>
  </header>
  <ul class="cal-year__grid">
    {#each months as m (m.month)}
      <li>
        <button type="button" class="cal-monthcard" data-shade={m.trade_count ? shadeLevel(m.net_pnl, maxAbs) : 0} onclick={() => onpick(`${year}-${String(m.month).padStart(2, '0')}`)}>
          <span class="cal-monthcard__name">{MONTH_NAMES[m.month - 1]}</span>
          {#if m.trade_count}
            <span class="cal-monthcard__pnl">{formatMoney(m.net_pnl)}</span>
            <span class="cal-day__count">{m.trade_count} {m.trade_count === 1 ? 'trade' : 'trades'} · {m.win_days}W / {m.loss_days}L days</span>
          {:else}
            <span class="cal-total__none">No trades</span>
          {/if}
        </button>
      </li>
    {/each}
  </ul>
</section>
