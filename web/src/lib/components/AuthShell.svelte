<script lang="ts">
  import type { Snippet } from 'svelte';
  import { resolve } from '$app/paths';
  import Brand from './Brand.svelte';
  import ThemeToggle from './ThemeToggle.svelte';

  type Props = {
    /** Without an aside the form is centred (forgot / reset password). */
    asideLabel?: string;
    asideTitle?: string;
    points?: string[];
    backHref?: string;
    backLabel?: string;
    children: Snippet;
  };

  let { asideLabel, asideTitle, points = [], backHref, backLabel = 'Back to home', children }: Props = $props();
  const simple = $derived(!asideTitle);

  $effect(() => {
    document.body.classList.toggle('page-auth--simple', simple);
    return () => document.body.classList.remove('page-auth--simple');
  });
  const year = new Date().getFullYear();
</script>

<div class="auth">
  <div class="auth__panel">
    <header class="auth__header">
      <Brand />
      <div class="auth__header-actions">
        <a class="auth__back" href={backHref ?? resolve('/(site)')}>{backLabel}</a>
        <ThemeToggle />
      </div>
    </header>

    <main id="main" class="auth__main">
      {@render children()}
    </main>

    <footer class="auth__footer">
      <span>&copy; {year} TradeLab</span>
      <a href={resolve('/(site)/privacy')}>Privacy</a>
      <a href={resolve('/(site)/terms')}>Terms</a>
    </footer>
  </div>

  {#if !simple}
  <aside class="auth__aside" aria-label={asideLabel}>
    <div class="auth__aside-inner">
      <p class="auth__aside-title">{asideTitle}</p>
      <ul class="auth__points">
        {#each points as point (point)}
          <li>{point}</li>
        {/each}
      </ul>
      <figure class="auth__preview" aria-label="Sample equity curve">
        <span class="auth__preview-label">Net P&amp;L · sample account</span>
        <span class="auth__preview-value">+$12,480.50</span>
        <svg viewBox="0 0 400 110" preserveAspectRatio="none" aria-hidden="true">
          <path class="auth__preview-line" d="M0 104 L30 95 L55 99 L85 82 L110 76 L135 86 L165 66 L195 58 L220 63 L250 46 L280 36 L300 41 L330 25 L360 20 L380 16 L400 6" vector-effect="non-scaling-stroke" />
        </svg>
      </figure>
    </div>
  </aside>
  {/if}
</div>
