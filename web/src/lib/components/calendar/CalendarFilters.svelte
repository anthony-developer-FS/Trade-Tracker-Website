<script lang="ts">
  import type { List } from '#lib/api/lists.ts';
  import type { CalendarFilters, CalendarView } from '#lib/trade/calendar.ts';
  import { MARKETS } from '#lib/trade/dashboard.ts';

  let { filters, lists, onchange }: { filters: CalendarFilters; lists: List[]; onchange: (next: CalendarFilters) => void } = $props();
  const VIEWS: { id: CalendarView; label: string }[] = [
    { id: 'month', label: 'Month' },
    { id: 'year', label: 'Year' }
  ];
</script>

<form class="dash-filters" onsubmit={(e) => e.preventDefault()} aria-label="Calendar filters">
  <fieldset class="segmented dash-filters__period">
    <legend class="visually-hidden">View</legend>
    {#each VIEWS as v (v.id)}
      <input class="segmented__input" type="radio" name="cal-view" id="cal-view-{v.id}" value={v.id} checked={filters.view === v.id} onchange={() => onchange({ ...filters, view: v.id })} />
      <label class="segmented__option" for="cal-view-{v.id}">{v.label}</label>
    {/each}
  </fieldset>

  <div class="dash-filters__selects">
    <div class="field">
      <label class="field__label" for="cal-market">Market</label>
      <select class="select" id="cal-market" value={filters.market ?? ''} onchange={(e) => onchange({ ...filters, market: e.currentTarget.value || undefined })}>
        <option value="">All markets</option>
        {#each MARKETS as m (m.id)}<option value={m.id}>{m.label}</option>{/each}
      </select>
    </div>
    <div class="field">
      <label class="field__label" for="cal-list">List</label>
      <select class="select" id="cal-list" value={filters.list ?? ''} onchange={(e) => onchange({ ...filters, list: e.currentTarget.value || undefined })}>
        <option value="">All lists</option>
        {#each lists as l (l.id)}<option value={l.id}>{l.name}</option>{/each}
      </select>
    </div>
  </div>
</form>
