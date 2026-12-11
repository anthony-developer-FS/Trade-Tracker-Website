<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import { getCalendarDay, type CalendarDayData } from '#lib/api/calendar.ts';
  import { formatMoney } from '#lib/trade/dashboard.ts';

  let { date, timeZone, market, list, onclose }: {
    date: string;
    timeZone: string;
    market?: string;
    list?: string;
    onclose: () => void;
  } = $props();

  let data = $state<CalendarDayData | null>(null);
  let loading = $state(true);
  let error = $state('');
  let panel: HTMLElement | undefined = $state();

  const pnl = (v: number | string | null) => (v === null || v === undefined ? null : Number(v));
  const tone = (n: number | null) => (n === null || n === 0 ? '' : n > 0 ? 'text-gain' : 'text-loss');
  const nice = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const total = $derived((data?.trades ?? []).reduce((s, t) => s + (pnl(t.net_pnl) ?? 0), 0));

  $effect(() => {
    const controller = new AbortController();
    loading = true;
    error = '';
    getCalendarDay({ date, time_zone: timeZone, market, list_id: list }, controller.signal)
      .then((r) => { data = r; loading = false; })
      .catch((e: unknown) => {
        if ((e as Error)?.name === 'AbortError') return;
        loading = false;
        error = e instanceof Error ? e.message : 'That day did not load. Try again.';
      });
    return () => controller.abort();
  });

  onMount(() => panel?.focus());
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') onclose(); }} />

<aside class="card cal-panel" aria-labelledby="cal-panel-title" tabindex="-1" bind:this={panel}>
  <header class="card__header">
    <div>
      <h2 class="card__title" id="cal-panel-title">{nice(date)}</h2>
      {#if data}<p class="card__subtitle">{data.trades.length} {data.trades.length === 1 ? 'trade' : 'trades'} closed · <span class={tone(total)}>{formatMoney(total)}</span></p>{/if}
    </div>
    <button class="btn btn--ghost btn--sm" type="button" onclick={onclose} aria-label="Close day details">✕</button>
  </header>

  {#if loading}
    <p class="text-muted" role="status">Loading…</p>
  {:else if error}
    <p class="alert alert--error" role="alert">{error}</p>
  {:else if data && data.trades.length}
    <ul class="dash-recent__list">
      {#each data.trades as t (t.id)}
        <li>
          <span class="cal-panel__symbol">{t.symbol}</span>
          <span class="badge">{t.direction}</span>
          <span class="text-muted">{t.setup_name ?? 'No setup'}</span>
          <span class="dash-recent__pnl {tone(pnl(t.net_pnl))}">{formatMoney(pnl(t.net_pnl))}</span>
        </li>
      {/each}
    </ul>
    <a class="btn btn--secondary btn--sm" href={resolve('/(app)/app/trades') + `?from=${date}&to=${date}`}>View in trade log</a>
  {:else}
    <p class="text-muted">No trades closed on this day.</p>
  {/if}
</aside>
