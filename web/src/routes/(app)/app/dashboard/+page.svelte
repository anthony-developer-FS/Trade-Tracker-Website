<script lang="ts">
  import '#lib/styles/pages/dashboard.css';
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { getDashboard, type DashboardData } from '#lib/api/dashboard.ts';
  import { ApiError } from '#lib/api/http.ts';
  import { getLists, type List } from '#lib/api/lists.ts';
  import { getProfile } from '#lib/api/profile.ts';
  import { customRangeError, filtersToParams, formatMoney, parseFilters, periodRange, todayIn, type DashboardFilters } from '#lib/trade/dashboard.ts';
  import FilterBar from '#lib/components/dashboard/FilterBar.svelte';
  import StatTiles from '#lib/components/dashboard/StatTiles.svelte';
  import RiskCard from '#lib/components/dashboard/RiskCard.svelte';
  import HighlightCards from '#lib/components/dashboard/HighlightCards.svelte';
  import LineChart from '#lib/components/dashboard/LineChart.svelte';
  import MonthCalendar from '#lib/components/dashboard/MonthCalendar.svelte';
  import MarketCards from '#lib/components/dashboard/MarketCards.svelte';
  import RecentTrades from '#lib/components/dashboard/RecentTrades.svelte';
  import EmptyState from '#lib/components/dashboard/EmptyState.svelte';

  let timeZone = $state<string | null>(null);
  let lists = $state<List[]>([]);
  let data = $state<DashboardData | null>(null);
  let loading = $state(true);
  let error = $state('');
  let notice = $state('');
  let notConnected = $state(false);
  let reload = $state(0);
  let month = $state('');

  const today = $derived(timeZone ? todayIn(timeZone) : '');
  const filters = $derived(parseFilters(page.url.searchParams, today));
  const range = $derived(
    filters.period === 'custom' ? { from: filters.from, to: filters.to } : today ? periodRange(filters.period, today) : {}
  );
  const customProblem = $derived(filters.period === 'custom' ? customRangeError(filters.from, filters.to) : null);
  const riskBased = $derived(data?.risk.planned_risk_amount != null);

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
    if (customProblem) {
      data = null;
      loading = false;
      return;
    }
    const controller = new AbortController();
    loading = true;
    error = '';
    getDashboard(
      { time_zone: timeZone, from: range.from, to: range.to, market: filters.market, list_id: filters.list },
      controller.signal
    )
      .then((result) => {
        notConnected = result === null;
        data = result;
        loading = false;
        const end = range.to ?? result?.daily.at(-1)?.date ?? today;
        month = end.slice(0, 7);
      })
      .catch((e: unknown) => {
        if ((e as Error)?.name === 'AbortError') return;
        loading = false;
        if (e instanceof ApiError && e.status === 404 && filters.list) {
          notice = 'That list no longer exists, so all lists are shown.';
          change({ ...filters, list: undefined });
          return;
        }
        data = null;
        error = e instanceof Error ? e.message : 'The Dashboard did not load. Try again.';
      });
    return () => controller.abort();
  });

  function change(next: DashboardFilters) {
    const query = filtersToParams(next).toString();
    goto(resolve('/(app)/app/dashboard') + (query ? `?${query}` : ''), { replaceState: true, noScroll: true });
  }

  const net = $derived(data?.stats.net_pnl ?? 0);
</script>

<svelte:head>
  <title>Dashboard · TradeLab</title>
</svelte:head>

<div class="dashboard">
  <div class="page-heading">
    <h1 class="page-heading__title">Dashboard</h1>
    <p class="page-heading__lead">How your trading is going. Only closed trades count, each on the day it closed in your time zone ({timeZone ?? '…'}).</p>
  </div>

  {#if timeZone}
    <FilterBar {filters} {lists} onchange={change} />
  {/if}

  {#if notice}<p class="alert alert--info" role="status">{notice}</p>{/if}
  {#if customProblem && filters.period === 'custom' && (filters.from || filters.to)}
    <p class="alert alert--error" role="alert">{customProblem}</p>
  {/if}
  {#if error}
    <div class="alert alert--error" role="alert">
      {error}
      <button class="btn btn--secondary btn--sm" type="button" onclick={() => reload++}>Try again</button>
    </div>
  {/if}
  {#if notConnected}
    <p class="alert alert--info" role="status">This site is not connected to the TradeLab servers yet, so there is nothing to show.</p>
  {/if}

  {#if loading && !data}
    <div class="dash-skeleton" aria-busy="true" role="status"><span class="visually-hidden">Loading your Dashboard…</span></div>
  {:else if data && !data.has_trades}
    <EmptyState />
  {:else if data}
    <div class="dashboard__body" class:is-refreshing={loading} aria-busy={loading}>
      <p class="visually-hidden" role="status">{data.stats.trade_count} closed trades, net {formatMoney(net)}.</p>
      <StatTiles stats={data.stats} {riskBased} />
      {#if data.risk.planned_risk_amount !== null}<RiskCard risk={data.risk} />{/if}
      <HighlightCards best={data.best_setup} costly={data.costliest_habit} />
      <div class="dash-charts">
        <LineChart kind="equity" title="Equity curve" subtitle="Cumulative net P&L" points={data.daily.map((d) => ({ date: d.date, value: d.cumulative_net_pnl }))} format={formatMoney} />
        <LineChart kind="drawdown" title="Drawdown" subtitle="How far below your best point you were" points={data.daily.map((d) => ({ date: d.date, value: d.drawdown }))} format={formatMoney} />
      </div>
      {#if month}<MonthCalendar daily={data.daily} bind:month />{/if}
      <MarketCards markets={data.by_market} selected={filters.market} onpick={(m) => change({ ...filters, market: m })} />
      <RecentTrades trades={data.recent_trades} />
    </div>
  {/if}
</div>
