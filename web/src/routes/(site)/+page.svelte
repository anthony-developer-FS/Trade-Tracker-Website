<script lang="ts">
  import { resolve } from '$app/paths';
</script>

<svelte:head>
  <title>TradeLab · See what's really driving your P&amp;L</title>
  <meta name="description" content="TradeLab is a trading journal for stocks, options, futures and crypto. Import from your broker and find out which setups pay and which habits cost you." />
</svelte:head>

<!-- Stand-in home page. The full landing page (features, markets, brokers) is ported in stage 2. -->
<div class="page-landing">
  <section class="hero">
    <div class="container hero__inner">
      <span class="badge badge--primary hero__badge">Free while we're in early access</span>
      <h1 class="hero__title">See what's really driving your P&amp;L.</h1>
      <p class="hero__lead">TradeLab turns your broker history into clear answers: which setups pay, which habits cost you, and how each account and strategy is really doing.</p>
      <div class="hero__actions">
        <a class="btn btn--primary btn--lg" href={resolve('/(auth)/signup')}>Start for free</a>
        <a class="btn btn--secondary btn--lg" href={resolve('/(auth)/login')}>Log in</a>
      </div>
    </div>
  </section>
</div>
