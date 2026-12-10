<script lang="ts">
  import { onMount } from 'svelte';
  import { auth } from '#lib/auth/session.svelte.ts';
  import { getProfile, updateProfile, type Profile } from '#lib/api/profile.ts';
  import { CURRENCIES, MAX_DISPLAY_NAME, profileChanged, timeZoneOptions, validateProfileInput } from '#lib/trade/profile.ts';

  let saved = $state<Profile | null>(null);
  let name = $state('');
  let timezone = $state('');
  let currency = $state('USD');
  let zones = $state<string[]>([]);
  let errors = $state<Record<string, string>>({});
  let loadError = $state('');
  let message = $state('');
  let failure = $state('');
  let busy = $state(false);

  function fill(profile: Profile) {
    saved = profile;
    name = profile.display_name ?? '';
    timezone = profile.timezone;
    currency = profile.base_currency;
    zones = timeZoneOptions(profile.timezone);
  }

  onMount(async () => {
    try {
      fill(await getProfile());
    } catch (error) {
      loadError = error instanceof Error ? error.message : 'Your profile did not load.';
    }
  });

  const dirty = $derived(saved ? profileChanged(saved, { display_name: name, timezone, base_currency: currency }) : false);

  async function save(event: SubmitEvent) {
    event.preventDefault();
    message = failure = '';
    const result = validateProfileInput({ display_name: name, timezone, base_currency: currency }, zones);
    errors = result.ok ? {} : result.errors;
    if (!result.ok) return;
    busy = true;
    try {
      fill(await updateProfile(result.value));
      message = 'Saved.';
    } catch (error) {
      const fields = (error as { fields?: Record<string, string> | null }).fields;
      if (fields) errors = fields;
      failure = error instanceof Error ? error.message : 'Your changes did not save.';
    } finally {
      busy = false;
    }
  }
</script>

<section class="card settings-card" id="profile" aria-labelledby="profile-title">
  <header class="card__header">
    <div>
      <h2 class="card__title" id="profile-title">Profile and time zone</h2>
      <p class="card__subtitle">Your name, and the time zone and currency TradeLab uses for your dates and daily stats.</p>
    </div>
  </header>

  {#if loadError}
    <p class="alert alert--error" role="alert">{loadError}</p>
  {:else if !saved}
    <p class="text-muted" role="status">Loading your profile…</p>
  {:else}
    <form class="settings-form" onsubmit={save} novalidate>
      <div class="field">
        <label class="field__label" for="profile-email">Email</label>
        <input class="input" id="profile-email" type="email" value={auth.user?.email ?? ''} readonly aria-describedby="profile-email-hint" />
        <p class="field__hint" id="profile-email-hint">This is how you sign in. It can't be changed here yet.</p>
      </div>

      <div class="field">
        <label class="field__label" for="profile-name">Display name <span class="field__optional">optional</span></label>
        <input class="input" id="profile-name" type="text" maxlength={MAX_DISPLAY_NAME + 20} autocomplete="name" bind:value={name} aria-invalid={errors.display_name ? 'true' : undefined} aria-describedby={errors.display_name ? 'profile-name-error' : undefined} />
        {#if errors.display_name}<p class="field__error" id="profile-name-error">{errors.display_name}</p>{/if}
      </div>

      <div class="settings-form__row">
        <div class="field">
          <label class="field__label" for="profile-zone">Time zone</label>
          <select class="select" id="profile-zone" bind:value={timezone} aria-invalid={errors.timezone ? 'true' : undefined}>
            {#each zones as zone (zone)}<option value={zone}>{zone.replaceAll('_', ' ')}</option>{/each}
          </select>
          {#if errors.timezone}<p class="field__error">{errors.timezone}</p>{/if}
        </div>
        <div class="field">
          <label class="field__label" for="profile-currency">Currency</label>
          <select class="select" id="profile-currency" bind:value={currency} aria-invalid={errors.base_currency ? 'true' : undefined}>
            {#each CURRENCIES as code (code)}<option value={code}>{code}</option>{/each}
          </select>
          {#if errors.base_currency}<p class="field__error">{errors.base_currency}</p>{/if}
        </div>
      </div>

      {#if failure}<p class="alert alert--error" role="alert">{failure}</p>{/if}
      {#if message}<p class="alert alert--success" role="status">{message}</p>{/if}
      <div class="settings-actions">
        <button class="btn btn--primary" type="submit" disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save changes'}</button>
      </div>
    </form>
  {/if}
</section>
