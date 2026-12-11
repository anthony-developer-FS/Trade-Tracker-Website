<script lang="ts">
  import type { CalendarDay, CalendarWeek } from '#lib/api/calendar-core.ts';
  import { buildMonthGrid, shiftMonth } from '#lib/trade/calendar.ts';
  import { formatMoney } from '#lib/trade/dashboard.ts';

  let { month, days, weeks, selected, onpick, onmonth }: {
    month: string;
    days: CalendarDay[];
    weeks: CalendarWeek[];
    selected: string | null;
    onpick: (date: string) => void;
    onmonth: (month: string) => void;
  } = $props();

  const grid = $derived(buildMonthGrid(month, days, weeks));
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const money = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
  const plural = (n: number) => `${n} ${n === 1 ? 'trade' : 'trades'}`;
</script>

<section class="card cal-month" aria-labelledby="cal-month-title" style="--i: 2">
  <header class="card__header">
    <h2 class="card__title" id="cal-month-title">{grid.label}</h2>
    <div class="cal-nav">
      <button class="btn btn--ghost btn--sm" type="button" onclick={() => onmonth(shiftMonth(month, -1))} aria-label="Previous month">‹</button>
      <button class="btn btn--ghost btn--sm" type="button" onclick={() => onmonth('')}>Today</button>
      <button class="btn btn--ghost btn--sm" type="button" onclick={() => onmonth(shiftMonth(month, 1))} aria-label="Next month">›</button>
    </div>
  </header>
  <table class="cal-grid">
    <thead>
      <tr>{#each DAYS as d (d)}<th scope="col">{d}</th>{/each}<th scope="col" class="cal-grid__total-head">Total</th></tr>
    </thead>
    <tbody>
      {#each grid.rows as row, w (w)}
        <tr>
          {#each row.cells as cell, c (c)}
            {#if cell}
              <td class="cal-day" data-shade={cell.shade} class:is-selected={selected === cell.date}>
                <button type="button" class="cal-day__btn" aria-pressed={selected === cell.date} onclick={() => onpick(cell.date)}
                  aria-label="{cell.date}: {cell.row ? `${formatMoney(cell.row.net_pnl)}, ${plural(cell.row.trade_count)}` : 'no trades'}">
                  <span class="cal-day__num">{cell.day}</span>
                  {#if cell.row}
                    <span class="cal-day__pnl">{money(cell.row.net_pnl)}</span>
                    <span class="cal-day__count">{plural(cell.row.trade_count)}</span>
                  {/if}
                </button>
              </td>
            {:else}
              <td class="cal-day cal-day--blank"></td>
            {/if}
          {/each}
          <td class="cal-total" data-tone={row.total && row.total.net_pnl > 0 ? 'gain' : row.total && row.total.net_pnl < 0 ? 'loss' : ''}>
            <span class="cal-total__week">Week {w + 1}</span>
            {#if row.total && row.total.trade_count}
              <span class="cal-total__pnl">{money(row.total.net_pnl)}</span>
              <span class="cal-day__count">{plural(row.total.trade_count)}</span>
            {:else}
              <span class="cal-total__none">–</span>
            {/if}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</section>
