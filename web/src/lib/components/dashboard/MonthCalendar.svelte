<script lang="ts">
  import type { DailyRow } from '#lib/api/dashboard.ts';
  import { monthGrid, shiftMonth } from '#lib/trade/dashboard-charts.ts';
  import { formatMoney } from '#lib/trade/dashboard.ts';

  let { daily, month = $bindable() }: { daily: DailyRow[]; month: string } = $props();
  const grid = $derived(monthGrid(month, daily));
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const compact = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
</script>

<section class="card dash-calendar" aria-labelledby="dash-cal-title" style="--i: 11">
  <header class="card__header">
    <div>
      <h2 class="card__title" id="dash-cal-title">Daily P&amp;L</h2>
      <p class="card__subtitle">Each day by net result. A fuller calendar with weekly totals is planned.</p>
    </div>
    <div class="dash-calendar__nav">
      <button class="btn btn--ghost btn--sm" type="button" onclick={() => (month = shiftMonth(month, -1))} aria-label="Previous month">‹</button>
      <strong>{grid.label}</strong>
      <button class="btn btn--ghost btn--sm" type="button" onclick={() => (month = shiftMonth(month, 1))} aria-label="Next month">›</button>
    </div>
  </header>
  <table class="dash-calendar__grid">
    <thead><tr>{#each DAYS as d (d)}<th scope="col">{d}</th>{/each}</tr></thead>
    <tbody>
      {#each grid.weeks as week, w (w)}
        <tr>
          {#each week as cell, c (c)}
            {#if cell}
              <td class="dash-day" class:dash-day--gain={cell.row && cell.row.net_pnl > 0} class:dash-day--loss={cell.row && cell.row.net_pnl < 0}
                  title={cell.row ? `${cell.date}: ${formatMoney(cell.row.net_pnl)}, ${cell.row.trade_count} ${cell.row.trade_count === 1 ? 'trade' : 'trades'}` : cell.date}>
                <span class="dash-day__num">{cell.day}</span>
                {#if cell.row}
                  <span class="dash-day__pnl">{compact(cell.row.net_pnl)}</span>
                  <span class="dash-day__count">{cell.row.trade_count} {cell.row.trade_count === 1 ? 'trade' : 'trades'}</span>
                {/if}
              </td>
            {:else}
              <td class="dash-day dash-day--blank"></td>
            {/if}
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</section>
