<script lang="ts">
  import type { RiskStats } from '#lib/api/dashboard.ts';
  import { formatMoney } from '#lib/trade/dashboard.ts';

  let { risk }: { risk: RiskStats } = $props();
  const plain = (n: number | null) => (n === null ? '–' : formatMoney(n).replace(/^\+/, ''));
  const over = $derived(risk.trades_over_plan ?? 0);
</script>

<section class="card dash-risk" aria-labelledby="dash-risk-title" style="--i: 6">
  <header class="card__header">
    <div>
      <h2 class="card__title" id="dash-risk-title">Risk discipline</h2>
      <p class="card__subtitle">How much you risked per trade against the plan you set on your list{risk.trade_count_with_risk === 1 ? '' : 's'}. Based on {risk.trade_count_with_risk} {risk.trade_count_with_risk === 1 ? 'trade' : 'trades'} that had a risk entered.</p>
    </div>
    {#if risk.trades_over_plan !== null}
      <span class="badge" class:badge--loss={over > 0} class:badge--gain={over === 0}>{over === 0 ? 'Within plan' : `${over} over plan`}</span>
    {/if}
  </header>
  <dl class="dash-risk__stats">
    <div><dt>Planned risk per trade</dt><dd>{plain(risk.planned_risk_amount)}</dd></div>
    <div><dt>Average risk you took</dt><dd>{plain(risk.avg_actual_risk)}</dd></div>
    <div><dt>Trades over plan</dt><dd>{risk.trades_over_plan ?? '–'}</dd></div>
  </dl>
</section>
