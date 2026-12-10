<script lang="ts">
  import { resolve } from '$app/paths';
  import { theme } from '#lib/theme.svelte.ts';

  // Set by Settings > Delete account. Read in the browser, because this page is prerendered.
  let accountDeleted = $state(false);
  $effect(() => {
    accountDeleted = new URLSearchParams(window.location.search).has('account_deleted');
  });

  // The landing page is always light, whatever the visitor's night mode setting.
  $effect(() => theme.lock('light'));
</script>

<svelte:head>
  <title>TradeLab · See what's really driving your P&amp;L</title>
  <meta name="description" content="TradeLab is a trading journal for stocks, options, futures and crypto. Import from your broker and find out which setups pay and which habits cost you." />
</svelte:head>

<div class="page-landing">

    {#if accountDeleted}
      <p class="alert alert--success" role="status" style="margin: var(--space-4) auto 0; max-width: 40rem;">Your account and everything in it has been deleted.</p>
    {/if}

    <!-- Hero ---------------------------------------------------------------->
    <section class="hero">
      <div class="container hero__inner">
        <span class="badge badge--primary hero__badge">Free while we're in early access</span>
        <h1 class="hero__title">See what's really driving your P&amp;L.</h1>
        <p class="hero__lead">TradeLab turns your broker history into clear answers: which setups pay, which habits cost you, and how each account and strategy is really doing.</p>
        <div class="hero__actions">
          <a class="btn btn--primary btn--lg" href={resolve('/(auth)/signup')}>Start for free</a>
          <a class="btn btn--secondary btn--lg" href="#how-it-works">How it works</a>
        </div>
      </div>

      <div class="container">
        <figure class="preview" aria-label="Example TradeLab dashboard with sample data">
          <div class="preview__main card">
            <div class="stat">
              <span class="stat__label">Net P&amp;L · sample account</span>
              <span class="stat__value stat__value--lg text-gain">+$12,480.50</span>
            </div>
            <svg class="preview__chart" viewBox="0 0 400 110" preserveAspectRatio="none" role="img" aria-label="Sample equity curve trending upward">
              <path class="preview__chart-area" d="M0 104 L30 95 L55 99 L85 82 L110 76 L135 86 L165 66 L195 58 L220 63 L250 46 L280 36 L300 41 L330 25 L360 20 L380 16 L400 6 L400 110 L0 110 Z"/>
              <path class="preview__chart-line" d="M0 104 L30 95 L55 99 L85 82 L110 76 L135 86 L165 66 L195 58 L220 63 L250 46 L280 36 L300 41 L330 25 L360 20 L380 16 L400 6" vector-effect="non-scaling-stroke"/>
            </svg>
          </div>
          <div class="preview__stats">
            <div class="card stat"><span class="stat__label">Win rate</span><span class="stat__value">58.3%</span></div>
            <div class="card stat"><span class="stat__label">Profit factor</span><span class="stat__value">1.92</span></div>
            <div class="card stat"><span class="stat__label">Best setup</span><span class="stat__value preview__word">Breakout</span></div>
            <div class="card stat"><span class="stat__label">Costliest habit</span><span class="stat__value preview__word text-loss">Off-plan</span></div>
          </div>
        </figure>
      </div>
    </section>

    <!-- Features ------------------------------------------------------------>
    <section class="section" id="features" aria-labelledby="features-title">
      <div class="container">
        <header class="section__header">
          <span class="section__eyebrow">Features</span>
          <h2 class="section__title" id="features-title">Everything you need to understand your trading</h2>
        </header>
        <ul class="feature-grid">
          <li class="feature">
            <span class="feature__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M12 15V3M7 8l5-5 5 5M4 15v5h16v-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
            <h3 class="feature__title">Import in seconds</h3>
            <p class="feature__text">Upload a file from your broker. We detect the format, map the columns and rebuild every trade from its fills. Fix a column once and we remember it.</p>
          </li>
          <li class="feature">
            <span class="feature__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.8"/><rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.8"/><rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.8"/><rect x="14" y="14" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.8"/></svg></span>
            <h3 class="feature__title">Every market, its own view</h3>
            <p class="feature__text">Stocks, options, futures and crypto each get their own tab and stats, with contract multipliers handled for you.</p>
          </li>
          <li class="feature">
            <span class="feature__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M4 6h10M4 12h16M4 18h12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>
            <h3 class="feature__title">Lists to track each strategy or account</h3>
            <p class="feature__text">File each trade in a list, like "Breakouts" or "Schwab IRA", then analyze the performance of each list on its own. The Free plan includes two lists.</p>
          </li>
          <li class="feature">
            <span class="feature__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M4 20V11M10 20V5M16 20v-7M22 20H2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>
            <h3 class="feature__title">Analytics that explain</h3>
            <p class="feature__text">Win rate, profit factor, expectancy and R-multiples by setup, tag, weekday and hour, plus an equity curve and P&amp;L calendar.</p>
          </li>
          <li class="feature">
            <span class="feature__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M5 3h10l4 4v14H5z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 11h6M9 15h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>
            <h3 class="feature__title">Journal and tags</h3>
            <p class="feature__text">Add notes, screenshots and tags like "Chased entry" or "Followed plan" to see which habits help and which hurt.</p>
          </li>
          <li class="feature">
            <span class="feature__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><rect x="5" y="10" width="14" height="10" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M8 10V7a4 4 0 018 0v3" stroke="currentColor" stroke-width="1.8"/></svg></span>
            <h3 class="feature__title">Private by default</h3>
            <p class="feature__text">Your trades are visible only to you. We never ask for your broker password or store full account numbers.</p>
          </li>
        </ul>
      </div>
    </section>

    <!-- How it works -------------------------------------------------------->
    <section class="section section--muted" id="how-it-works" aria-labelledby="how-title">
      <div class="container">
        <header class="section__header">
          <span class="section__eyebrow">How it works</span>
          <h2 class="section__title" id="how-title">From broker file to better decisions</h2>
        </header>
        <ol class="steps">
          <li class="step">
            <span class="step__number">1</span>
            <h3 class="step__title">Bring in your trades</h3>
            <p class="step__text">Import a file from your broker or add trades by hand, fill by fill.</p>
          </li>
          <li class="step">
            <span class="step__number">2</span>
            <h3 class="step__title">Add context</h3>
            <p class="step__text">Tag the setup you ran, how you felt and whether you followed your plan.</p>
          </li>
          <li class="step">
            <span class="step__number">3</span>
            <h3 class="step__title">Find your edge</h3>
            <p class="step__text">See what to repeat and what to drop, across every market and list.</p>
          </li>
        </ol>
      </div>
    </section>

    <!-- Markets ------------------------------------------------------------->
    <section class="section" id="markets" aria-labelledby="markets-title">
      <div class="container">
        <header class="section__header">
          <span class="section__eyebrow">Markets</span>
          <h2 class="section__title" id="markets-title">Four markets, tracked the right way</h2>
        </header>
        <ul class="market-grid">
          <li class="card market">
            <h3 class="market__title">Stocks</h3>
            <p class="market__text">Scale in and out across partial fills, long or short, with fees counted.</p>
          </li>
          <li class="card market">
            <h3 class="market__title">Options</h3>
            <p class="market__text">Calls and puts by strike and expiration, priced per contract.</p>
          </li>
          <li class="card market">
            <h3 class="market__title">Futures</h3>
            <p class="market__text">ES, NQ, CL, GC and more, with point values filled in automatically.</p>
          </li>
          <li class="card market">
            <h3 class="market__title">Crypto</h3>
            <p class="market__text">Fractional sizes and any quote currency, from BTC to altcoins.</p>
          </li>
        </ul>
      </div>
    </section>

    <!-- Brokers ------------------------------------------------------------->
    <section class="brokers" id="brokers" aria-labelledby="brokers-title">
      <div class="container brokers__inner">
        <h2 class="brokers__title" id="brokers-title">Works with</h2>
        <ul class="brokers__list">
          <li>Charles Schwab</li>
          <li>thinkorswim</li>
          <li>Fidelity</li>
          <li>Robinhood</li>
          <li>Interactive Brokers</li>
          <li>Webull</li>
          <li>Tradovate</li>
          <li>NinjaTrader</li>
        </ul>
      </div>
    </section>

    <!-- Pricing: hidden while TradeLab is free during early access.
         Uncomment when paid plans launch. Plan names match the `plans` table.
    <section class="section section--muted" id="pricing" aria-labelledby="pricing-title">
      <div class="container">
        <header class="section__header">
          <span class="section__eyebrow">Pricing</span>
          <h2 class="section__title" id="pricing-title">Simple plans that grow with you</h2>
        </header>
        <ul class="pricing-grid">
          <li class="card plan">
            <h3 class="plan__name">Free</h3>
            <p class="plan__price">$0<span class="plan__period">/month</span></p>
            <ul class="plan__features">
              <li>[FEATURE]</li>
              <li>[FEATURE]</li>
            </ul>
            <a class="btn btn--secondary btn--block" href={resolve('/(auth)/signup')}>Get started</a>
          </li>
          <li class="card plan plan--featured">
            <span class="badge badge--primary plan__badge">Most popular</span>
            <h3 class="plan__name">Basic</h3>
            <p class="plan__price">[PRICE]<span class="plan__period">/month</span></p>
            <ul class="plan__features">
              <li>[FEATURE]</li>
              <li>[FEATURE]</li>
              <li>[FEATURE]</li>
            </ul>
            <a class="btn btn--primary btn--block" href="#">Choose Basic</a>
          </li>
          <li class="card plan">
            <h3 class="plan__name">Pro</h3>
            <p class="plan__price">[PRICE]<span class="plan__period">/month</span></p>
            <ul class="plan__features">
              <li>[FEATURE]</li>
              <li>[FEATURE]</li>
              <li>[FEATURE]</li>
              <li>[FEATURE]</li>
            </ul>
            <a class="btn btn--secondary btn--block" href="#">Choose Pro</a>
          </li>
        </ul>
      </div>
    </section>
    -->

    <!-- Closing call to action ---------------------------------------------->
    <section class="cta">
      <div class="container cta__inner">
        <h2 class="cta__title">Start your trading journal today</h2>
        <p class="cta__text">Free for everyone during early access. No card needed.</p>
        <a class="btn btn--primary btn--lg" href={resolve('/(auth)/signup')}>Create your free account</a>
      </div>
    </section>
  </div>
