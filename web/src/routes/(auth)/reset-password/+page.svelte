<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { auth } from '#lib/auth/session.svelte.ts';
  import AuthShell from '#lib/components/AuthShell.svelte';
  import PasswordField from '#lib/components/PasswordField.svelte';
  import { supabase, configError } from '#lib/supabase/client.ts';
  import { errorMessage } from '#lib/auth/helpers.ts';

  // The reset email links here; supabase-js reads the recovery token from the URL
  // and signs the user in, then updateUser sets the new password. Without a valid
  // link, the page says so and offers a new one.
  let password = $state('');
  let confirm = $state('');
  let busy = $state(false);
  let done = $state(false);
  let alertMessage = $state(configError ?? '');
  let passwordError = $state('');
  let confirmError = $state('');
  let linkError = $state(false);

  // An expired or already used link comes back with the error in the URL.
  $effect(() => {
    const hash = new URLSearchParams(page.url.hash.slice(1));
    if (hash.get('error') || page.url.searchParams.get('error')) linkError = true;
  });

  const expired = $derived(linkError || (auth.loaded && !auth.user && !!supabase && !done));

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    alertMessage = '';
    if (!supabase) {
      alertMessage = configError ?? 'Supabase is not available.';
      return;
    }
    passwordError = password.length >= 8 ? '' : 'Use at least 8 characters.';
    confirmError = confirm === password ? '' : "The passwords don't match.";
    if (passwordError || confirmError) {
      (document.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus();
      return;
    }
    busy = true;
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      done = true;
    } catch (error) {
      alertMessage = errorMessage(error);
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head>
  <title>Choose a new password · TradeLab</title>
  <meta name="description" content="Choose a new password for your TradeLab account." />
  <meta name="robots" content="noindex" />
</svelte:head>

<AuthShell backHref={resolve('/(auth)/login')} backLabel="Back to log in">
  <div class="auth__intro">
    <h1 class="auth__title">Choose a new password</h1>
    <p class="auth__lead">Pick a password you don't use anywhere else.</p>
  </div>

  {#if done}
    <div class="auth__success" id="new-password-done" role="status" tabindex="-1">
      <span class="auth__success-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </span>
      <h2 class="auth__success-title">Password updated</h2>
      <p class="auth__lead">You're logged in with your new password.</p>
      <a class="btn btn--primary btn--lg btn--block" href={resolve('/(app)/app/trades')}>Go to your trade log</a>
    </div>
  {:else if expired}
    <div class="auth__success" id="new-password-invalid" role="status" tabindex="-1">
      <h2 class="auth__success-title">This link has expired</h2>
      <p class="auth__lead">Reset links work once and expire after an hour. Request a new one to continue.</p>
      <a class="btn btn--primary btn--lg btn--block" href={resolve('/(auth)/forgot-password')}>Send a new link</a>
    </div>
  {:else}
    <form class="auth__form" id="new-password-form" novalidate aria-busy={busy} onsubmit={submit}>
      <div class="alert alert--error" id="new-password-error" role="alert" hidden={!alertMessage}>{alertMessage}</div>

      <div class="field">
        <label class="field__label" for="new-password">New password</label>
        <PasswordField
          id="new-password"
          name="password"
          autocomplete="new-password"
          minlength={8}
          required
          bind:value={password}
          invalid={!!passwordError}
          aria-describedby="new-password-hint new-password-error-text"
        />
        <p class="field__hint" id="new-password-hint">At least 8 characters.</p>
        <p class="field__error" id="new-password-error-text" hidden={!passwordError}>{passwordError}</p>
      </div>

      <div class="field">
        <label class="field__label" for="new-password-confirm">Confirm new password</label>
        <PasswordField
          id="new-password-confirm"
          name="password_confirm"
          autocomplete="new-password"
          required
          bind:value={confirm}
          invalid={!!confirmError}
          aria-describedby="new-password-confirm-error"
        />
        <p class="field__error" id="new-password-confirm-error" hidden={!confirmError}>{confirmError}</p>
      </div>

      <button class="btn btn--primary btn--lg btn--block" type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Save new password'}
      </button>
    </form>
  {/if}

  <p class="auth__switch">Remembered it? <a class="auth__link" href={resolve('/(auth)/login')}>Log in</a></p>
</AuthShell>
