<script lang="ts">
  import type { List } from '#lib/api/lists.ts';
  import { customRangeError, MARKETS, PERIODS, type DashboardFilters, type PeriodId } from '#lib/trade/dashboard.ts';

  let {
    filters,
    lists,
    onchange
  }: { filters: DashboardFilters; lists: List[]; onchange: (next: DashboardFilters) => void } = $props();

  let from = $state('');
  let to = $state('');
  $effect(() => {
    from = filters.from ?? '';
    to = filters.to ?? '';
  });

  const rangeError = $derived(filters.period === 'custom' && (from || to) ? customRangeError(from, to) : null);

  function pick(period: PeriodId) {
    onchange({ ...filters, period, from: period === 'custom' ? from || undefined : undefined, to: period === 'custom' ? to || undefined : undefined });
  }
  function dates() {
    if (!customRangeError(from, to)) onchange({ ...filters, from, to });
  }
</script>

<form class="dash-filters" onsubmit={(e) => e.preventDefault()} aria-label="Dashboard filters">
  <fieldset class="segmented dash-filters__period">
    <legend class="visually-hidden">Period</legend>
    {#each PERIODS as p (p.id)}
      <input class="segmented__input" type="radio" name="period" id="period-{p.id}" value={p.id} checked={filters.period === p.id} onchange={() => pick(p.id)} />
      <label class="segmented__option" for="period-{p.id}">{p.label}</label>
    {/each}
  </fieldset>

  <div class="dash-filters__selects">
    <div class="field">
      <label class="field__label" for="dash-market">Market</label>
      <select class="select" id="dash-market" value={filters.market ?? ''} onchange={(e) => onchange({ ...filters, market: e.currentTarget.value || undefined })}>
        <option value="">All markets</option>
        {#each MARKETS as m (m.id)}<option value={m.id}>{m.label}</option>{/each}
      </select>
    </div>
    <div class="field">
      <label class="field__label" for="dash-list">List</label>
      <select class="select" id="dash-list" value={filters.list ?? ''} onchange={(e) => onchange({ ...filters, list: e.currentTarget.value || undefined })}>
        <option value="">All lists</option>
        {#each lists as l (l.id)}<option value={l.id}>{l.name}</option>{/each}
      </select>
    </div>
  </div>

  {#if filters.period === 'custom'}
    <div class="dash-filters__custom">
      <div class="field">
        <label class="field__label" for="dash-from">From</label>
        <input class="input" id="dash-from" type="date" bind:value={from} onchange={dates} max={to || undefined} />
      </div>
      <div class="field">
        <label class="field__label" for="dash-to">To</label>
        <input class="input" id="dash-to" type="date" bind:value={to} onchange={dates} min={from || undefined} />
      </div>
      {#if rangeError}<p class="field__error" role="alert">{rangeError}</p>{:else if !from && !to}<p class="field__hint">Pick the first and last day to include.</p>{/if}
    </div>
  {/if}
</form>
