<script lang="ts">
  import '#lib/styles/pages/settings.css';
  import ProfileSection from '#lib/components/settings/ProfileSection.svelte';
  import ListsSection from '#lib/components/settings/ListsSection.svelte';
  import HelperSection from '#lib/components/settings/HelperSection.svelte';
  import PlanSection from '#lib/components/settings/PlanSection.svelte';
  import { setupsApi, tagsApi } from '#lib/api/helpers.ts';
  import { SETUP_KIND, TAG_KIND } from '#lib/trade/helpers.ts';

  const sections = [
    { id: 'profile', label: 'Profile' },
    { id: 'lists', label: 'Lists' },
    { id: 'setups', label: 'Setups' },
    { id: 'tags', label: 'Tags' },
    { id: 'plan', label: 'Plan' },
    { id: 'data', label: 'Data and privacy' }
  ];
</script>

<svelte:head>
  <title>Settings · TradeLab</title>
</svelte:head>

<div class="container container--wide settings">
  <div class="settings-heading">
    <span class="settings-heading__sticker">Your account</span>
    <h1 class="settings-heading__title">Settings</h1>
    <p class="settings-heading__lead">Your profile, the lists that group your trades, and the quick-pick helpers for adding a trade.</p>
  </div>

  <div class="settings-layout">
    <nav class="settings-menu" aria-label="Settings sections">
      <ul>
        {#each sections as s (s.id)}
          <li><a href="#{s.id}">{s.label}</a></li>
        {/each}
      </ul>
    </nav>

    <div class="settings-stack">
      <ProfileSection />
      <ListsSection />
      <HelperSection
        id="setups"
        title="Setups"
        plural="setups"
        kind={SETUP_KIND}
        helpers={setupsApi}
        intro="The play names you pick from when you add a trade, such as Breakout or VWAP fade."
      />
      <HelperSection
        id="tags"
        title="Tags"
        plural="tags"
        kind={TAG_KIND}
        helpers={tagsApi}
        intro="Short labels for what happened in a trade, such as FOMO or Moved stop."
      />
      <PlanSection />

      <section class="card settings-card" id="data" aria-labelledby="data-title">
        <header class="card__header">
          <div>
            <h2 class="card__title" id="data-title">Data and privacy</h2>
            <p class="card__subtitle">Download your trades, or delete your account and everything in it.</p>
          </div>
          <span class="badge badge--warning">Coming next</span>
        </header>
        <p class="text-muted">Export (trades as CSV, everything as JSON) and account deletion are being built and will show up here.</p>
      </section>
    </div>
  </div>
</div>
