<script lang="ts">
  import '#lib/styles/pages/dashboard.css';
  import '#lib/styles/pages/calendar.css';
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { getCalendarMonth, getCalendarYear, type CalendarMonthData, type CalendarYearData } from '#lib/api/calendar.ts';
  import { ApiError } from '#lib/api/http.ts';
  import { getLists, type List } from '#lib/api/lists.ts';
  import { getProfile } from '#lib/api/profile.ts';
  import { calendarParams, MONTH_NAMES, parseCalendarFilters, type CalendarFilters } from '#lib/trade/calendar.ts';
  import { formatMoney, todayIn } from '#lib/trade/dashboard.ts';
  import CalendarFiltersBar from '#lib/components/calendar/CalendarFilters.svelte';
  import SummaryStrip from '#lib/components/calendar/SummaryStrip.svelte';
  import MonthGrid from '#lib/components/calendar/MonthGrid.svelte';
  import YearGrid from '#lib/components/calendar/YearGrid.svelte';
  import DayPanel from '#lib/components/calendar/DayPanel.svelte';

  let timeZone = $state<string | null>(null);
  let lists = $state<List[]>([]);
  let monthData = $state<CalendarMonthData | null>(null);
  let yearData = $state<CalendarYearData | null>(null);
  let loading = $state(true);
  let error = $state('');
  let notice = $state('');
  let notConnected = $state(false);
  let reload = $state(0);
  let selected = $state<string | null>(null);

  const today = $derived(timeZone ? todayIn(timeZone) : '');
  const filters = $derived(parseCalendarFilters(page.url.searchParams, today || todayIn('UTC')));
  const hasTrades = $derived(filters.view === 'year' ? yearData?.has_trades : monthData?.has_trades);

  onMount(async () => {
    try {
      const [profile, all] = await Promise.all([getProfile(), getLists().catch(() => [] as List[])]);
      timeZone = profile.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
      lists = all;
    } catch (e) {
      timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      error = e instanceof Error ? e.message : 'Your profile did not load.';
    }
  });

  $effect(() => {
    if (!timeZone) return;
    reload;
    const controller = new AbortController();
    const base = { time_zone: timeZone, market: filters.market, list_id: filters.list };
    loading = true;
    error = '';
    const request =
      filters.view === 'year'
        ? getCalendarYear({ ...base, year: filters.year }, controller.signal).then((r) => { yearData = r; return r; })
        : getCalendarMonth({ ...base, month: filters.month, week_start: 'sunday' }, controller.signal).then((r) => { monthData = r; return r; });
    request
      .then((result) => {
        notConnected = result === null;
        loading = false;
      })
      .catch((e: unknown) => {
        if ((e as Error)?.name === 'AbortError') return;
        loading = false;
        if (e instanceof ApiError && e.status === 404 && filters.list) {
          notice = 'That list no longer exists, so all lists are shown.';
          change({ ...filters, list: undefined });
          return;
        }
        error = e instanceof Error ? e.message : 'The Calendar did not load. Try again.';
      });
    return () => controller.abort();
  });

  function change(next: CalendarFilters) {
    selected = null;
    const query = calendarParams(next, today || todayIn('UTC')).toString();
    goto(resolve('/(app)/app/calendar') + (query ? `?${query}` : ''), { replaceState: true });
  }

  const dayLabel = (m: { date?: string }) => (m.date ? new Date(`${m.date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : '');
  const markLabel = (m: { date?: string; month?: number }) => (m.month ? MONTH_NAMES[m.month - 1] : dayLabel(m));
</script>

<svelte:head>
  <title>Calendar · TradeLab</title>
</svelte:head>

<div class="calendar">
  <div class="page-heading">
    <h1 class="page-heading__title">Calendar</h1>
    <p class="page-heading__lead">Your results day by day. Only closed trades count, each on the day it closed in your time zone ({timeZone ?? '…'}).</p>
  </div>

  {#if timeZone}
    <CalendarFiltersBar {filters} {lists} onchange={change} />
  {/if}

  {#if notice}<p class="alert alert--info" role="status">{notice}</p>{/if}
  {#if error}
    <div class="alert alert--error" role="alert">
      {error}
      <button class="btn btn--secondary btn--sm" type="button" onclick={() => reload++}>Try again</button>
    </div>
  {/if}
  {#if notConnected}
    <p class="alert alert--info" role="status">This site is not connected to the TradeLab servers yet, so there is nothing to show.</p>
  {/if}

  {#if loading && !(filters.view === 'year' ? yearData : monthData)}
    <div class="dash-skeleton" aria-busy="true" role="status"><span class="visually-hidden">Loading your Calendar…</span></div>
  {:else if hasTrades === false}
    <section class="card" style="padding: var(--space-8); text-align: center">
      <h2 class="card__title">No trades to show yet</h2>
      <p class="text-muted">Add or import trades and your closed results will fill this calendar.</p>
      <p>
        <a class="btn btn--primary" href={resolve('/(app)/app/add-trade')}>Add trade</a>
        <a class="btn btn--secondary" href={resolve('/(app)/app/import')}>Import trades</a>
      </p>
    </section>
  {:else if filters.view === 'year' && yearData}
    <div class="calendar__body" class:is-refreshing={loading} aria-busy={loading}>
      <div class="calendar__main">
        <p class="visually-hidden" role="status">{yearData.year.trade_count} closed trades in {yearData.year.year}, net {formatMoney(yearData.year.net_pnl)}.</p>
        <SummaryStrip totals={yearData.year} best={yearData.year.best_month} worst={yearData.year.worst_month} unit="month" fmtMark={markLabel} />
        <YearGrid
          year={filters.year}
          months={yearData.months}
          onyear={(y) => change({ ...filters, year: y || Number(today.slice(0, 4)) })}
          onpick={(m) => change({ ...filters, view: 'month', month: m, year: Number(m.slice(0, 4)) })}
        />
      </div>
    </div>
  {:else if monthData}
    <div class="calendar__body" class:is-refreshing={loading} class:has-panel={selected} aria-busy={loading}>
      <div class="calendar__main">
        <p class="visually-hidden" role="status">{monthData.month.trade_count} closed trades in {filters.month}, net {formatMoney(monthData.month.net_pnl)}.</p>
        <SummaryStrip totals={monthData.month} best={monthData.month.best_day} worst={monthData.month.worst_day} unit="day" fmtMark={markLabel} />
        <MonthGrid
          month={filters.month}
          days={monthData.days}
          weeks={monthData.weeks}
          {selected}
          onpick={(d) => (selected = selected === d ? null : d)}
          onmonth={(m) => change({ ...filters, month: m || today.slice(0, 7), year: Number((m || today).slice(0, 4)) })}
        />
      </div>
      {#if selected && timeZone}
        {#key selected}
          <DayPanel date={selected} {timeZone} market={filters.market} list={filters.list} onclose={() => (selected = null)} />
        {/key}
      {/if}
    </div>
  {/if}
</div>
