<script lang="ts">
  import { withBase, withoutBase } from '#lib/paths.ts';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { auth, signOut } from '#lib/auth/session.svelte.ts';
  import { displayName, initials } from '#lib/auth/helpers.ts';
  import Brand from './Brand.svelte';
  import ThemeToggle from './ThemeToggle.svelte';

  /** "app" shows the signed-in navigation and account menu; "public" shows log in / get started. */
  let {
    variant = 'public',
    transparent = false,
    showThemeToggle = true,
    links = []
  }: {
    variant?: 'public' | 'app';
    /** Lets the page background show through until the page scrolls (landing page). */
    transparent?: boolean;
    showThemeToggle?: boolean;
    /** Anchor links for the public header, e.g. on the landing page. */
    links?: { href: string; label: string }[];
  } = $props();

  let navOpen = $state(false);
  let menuOpen = $state(false);
  let scrolled = $state(false);

  const name = $derived(auth.user ? displayName(auth.user) : '');

  // The mobile menu closes whenever the page changes.
  $effect(() => {
    page.url.pathname;
    navOpen = false;
    menuOpen = false;
  });

  $effect(() => {
    document.body.classList.toggle('is-scroll-locked', navOpen);
    return () => document.body.classList.remove('is-scroll-locked');
  });

  onMount(() => {
    const onScroll = () => (scrolled = window.scrollY > 4);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        navOpen = false;
        menuOpen = false;
      }
    };
    // Must match the max-width breakpoint in navigation.css.
    const mobile = window.matchMedia('(max-width: 860px)');
    const onBreakpoint = (event: MediaQueryListEvent) => {
      if (!event.matches) navOpen = false;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    mobile.addEventListener('change', onBreakpoint);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
      mobile.removeEventListener('change', onBreakpoint);
    };
  });

  // Reports and Journal are added here as those pages are built.
  const appLinks = [
    { href: '/app/dashboard', label: 'Dashboard' },
    { href: '/app/calendar', label: 'Calendar' },
    { href: '/app/trades', label: 'Trades' },
    { href: '/app/import', label: 'Import' }
  ];
</script>

<svelte:window onclick={(event) => {
  if (menuOpen && !(event.target as Element).closest('[data-dropdown]')) menuOpen = false;
}} />

<header class="site-header" class:site-header--transparent={transparent} class:is-scrolled={scrolled}>
  <div class="container site-header__inner" class:container--wide={variant === 'app'}>
    <Brand />

    {#if showThemeToggle}
      <ThemeToggle />
    {/if}

    <button
      class="icon-btn nav-toggle"
      type="button"
      aria-controls="site-nav"
      aria-expanded={navOpen}
      aria-label={navOpen ? 'Close menu' : 'Open menu'}
      onclick={() => (navOpen = !navOpen)}
    >
      <svg class="nav-toggle__open" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
      <svg class="nav-toggle__close" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
    </button>

    <nav class="site-nav" id="site-nav" class:is-open={navOpen} aria-label="Main">
      {#if variant === 'app'}
        <ul class="site-nav__links">
          {#each appLinks as link (link.href)}
            <li>
              <a
                class="site-nav__link"
                href={withBase(link.href)}
                aria-current={withoutBase(page.url.pathname).replace(/\/$/, '') === link.href ? 'page' : undefined}
              >{link.label}</a>
            </li>
          {/each}
        </ul>
        <div class="site-nav__actions">
          <a class="btn btn--primary" href={resolve('/(app)/app/add-trade')}>Add trade</a>
          <div class="dropdown" data-dropdown>
            <button
              class="avatar-btn"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="account-menu"
              aria-label="Account menu"
              onclick={() => (menuOpen = !menuOpen)}
            >{name ? initials(name) : '?'}</button>
            <div class="dropdown__menu" id="account-menu" hidden={!menuOpen}>
              <div class="dropdown__header">
                <strong>{name}</strong>
                <span class="text-muted">{auth.user?.email ?? ''}</span>
              </div>
              <a class="dropdown__item" href={resolve('/(app)/app/settings')}>Settings</a>
              <button class="dropdown__item" type="button" disabled={auth.signingOut} onclick={signOut}>Log out</button>
            </div>
          </div>
        </div>
      {:else}
        <ul class="site-nav__links">
          {#each links as link (link.href)}
            <li><a class="site-nav__link" href={link.href}>{link.label}</a></li>
          {/each}
        </ul>
        <div class="site-nav__actions">
          <a class="btn btn--ghost" href={resolve('/(auth)/login')}>Log in</a>
          <a class="btn btn--dark" href={resolve('/(auth)/signup')}>Get started</a>
        </div>
      {/if}
    </nav>
  </div>
</header>
