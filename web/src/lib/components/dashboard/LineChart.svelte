<script lang="ts">
  import { linePoints, pathD } from '#lib/trade/dashboard-charts.ts';

  type P = { date: string; value: number };
  let { title, subtitle, points, kind, format }: {
    title: string;
    subtitle?: string;
    points: P[];
    kind: 'equity' | 'drawdown';
    format: (n: number) => string;
  } = $props();

  const W = 640;
  const H = 220;
  const PAD = 18;

  // Equity includes the zero line; drawdown tops out at zero.
  const values = $derived(points.map((p) => p.value));
  const domain = $derived.by<[number, number]>(() => {
    if (!values.length) return [0, 1];
    const lo = Math.min(...values, kind === 'drawdown' ? 0 : Math.min(...values));
    const hi = Math.max(...values, kind === 'drawdown' ? 0 : Math.max(...values));
    return kind === 'equity' ? [Math.min(lo, 0), Math.max(hi, 0)] : [lo, 0];
  });
  const pts = $derived(linePoints(values, W, H, PAD, domain[0] === domain[1] ? undefined : domain));
  const line = $derived(pathD(pts));
  const zeroY = $derived(domain[0] === domain[1] ? H / 2 : PAD + (H - PAD * 2) * (1 - (0 - domain[0]) / (domain[1] - domain[0])));
  const area = $derived(pts.length ? `${line} L ${pts[pts.length - 1].x} ${zeroY} L ${pts[0].x} ${zeroY} Z` : '');

  let active = $state<number | null>(null);
  const shown = $derived(active === null ? null : points[active]);

  function move(event: PointerEvent) {
    const box = (event.currentTarget as SVGElement).getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * W;
    let best = 0;
    pts.forEach((p, i) => { if (Math.abs(p.x - x) < Math.abs(pts[best].x - x)) best = i; });
    active = best;
  }
  function key(event: KeyboardEvent) {
    if (!pts.length) return;
    if (event.key === 'ArrowRight') active = Math.min((active ?? -1) + 1, pts.length - 1);
    else if (event.key === 'ArrowLeft') active = Math.max((active ?? pts.length) - 1, 0);
    else if (event.key === 'Escape') active = null;
    else return;
    event.preventDefault();
  }
  const dateLabel = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const last = $derived(points.length ? points[points.length - 1] : null);
</script>

<section class="card dash-chart dash-chart--{kind}" aria-labelledby="chart-{kind}" style="--i: {kind === 'equity' ? 9 : 10}">
  <header class="card__header">
    <div>
      <h2 class="card__title" id="chart-{kind}">{title}</h2>
      {#if subtitle}<p class="card__subtitle">{subtitle}</p>{/if}
    </div>
    <p class="dash-chart__readout" aria-live="polite">
      {#if shown}<span class="text-muted">{dateLabel(shown.date)}</span> <strong>{format(shown.value)}</strong>
      {:else if last}<span class="text-muted">Latest</span> <strong>{format(last.value)}</strong>{/if}
    </p>
  </header>
  {#if points.length}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
    <svg class="dash-chart__svg" viewBox="0 0 {W} {H}" role="img" aria-label="{title}: {points.length} days, latest {format(points[points.length - 1].value)}" tabindex="0"
      onpointermove={move} onpointerleave={() => (active = null)} onkeydown={key} onblur={() => (active = null)}>
      <line class="dash-chart__zero" x1={PAD} x2={W - PAD} y1={zeroY} y2={zeroY} />
      <path class="dash-chart__area" d={area} />
      <path class="dash-chart__line" d={line} />
      {#if active !== null}
        <line class="dash-chart__cursor" x1={pts[active].x} x2={pts[active].x} y1={PAD} y2={H - PAD} />
        <circle class="dash-chart__dot" cx={pts[active].x} cy={pts[active].y} r="5" />
      {:else}
        <circle class="dash-chart__dot" cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r="4" />
      {/if}
    </svg>
    <div class="dash-chart__axis"><span>{dateLabel(points[0].date)}</span><span>{dateLabel(points[points.length - 1].date)}</span></div>
  {:else}
    <p class="text-muted dash-chart__empty">No closed trades in this period.</p>
  {/if}
</section>
