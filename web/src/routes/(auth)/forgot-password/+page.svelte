<script lang="ts">
  import { resolve } from '$app/paths';
  import { withBase } from '#lib/paths.ts';
  import { page } from '$app/state';
  import AuthShell from '#lib/components/AuthShell.svelte';
  import { supabase, configError } from '#lib/supabase/client.ts';
  import { errorMessage, isEmail } from '#lib/auth/helpers.ts';

  let email = $state('');
  let busy = $state(false);
  let sent = $state(false);
  let emailError = $state(configError ?? '');

  // Supabase doesn't say whether the email has an account, so this always
  // shows "Check your email" unless the request itself fails.
  async function submit(event: SubmitEvent) {
    event.preventDefault();
    emailError = '';
    if (!supabase) {
      emailError = configError ?? 'Supabase is not available.';
      return;
    }
    const address = email.trim();
    if (!isEmail(address)) {
      emailError = 'Enter a valid email address.';
      document.getElementById('reset-email')?.focus();
      return;
    }
    busy = true;
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(address, {
        // Must be in the Supabase Redirect URLs list.
        redirectTo: new URL(withBase('/reset-password/'), page.url.origin).href
      });
      if (error) throw error;
      sent = true;
    } catch (error) {
      emailError = errorMessage(error);
      document.getElementById('reset-email')?.focus();
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head>
  <title>Reset your password · TradeLab</title>
  <meta name="description" content="Request a link to reset your TradeLab password." />
</svelte:head>

<AuthShell backHref={resolve('/(auth)/login')} backLabel="Back to log in">
  <div class="auth__intro">
    <h1 class="auth__title">Reset your password</h1>
    <p class="auth__lead">Enter the email you signed up with and we'll send you a link to choose a new password.</p>
  </div>

  {#if sent}
    <div class="auth__success" id="reset-sent" role="status" tabindex="-1">
      <span class="auth__success-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none"><path d="M3 7l9 6 9-6M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /></svg>
      </span>
      <h2 class="auth__success-title">Check your email</h2>
      <p class="auth__lead">If an account exists for that email, a reset link is on its way.</p>
    </div>
  {:else}
    <form class="auth__form" id="reset-form" novalidate aria-busy={busy} onsubmit={submit}>
      <div class="field">
        <label class="field__label" for="reset-email">Email</label>
        <input
          class="input"
          type="email"
          id="reset-email"
          name="email"
          autocomplete="email"
          inputmode="email"
          required
          bind:value={email}
          aria-invalid={emailError ? 'true' : undefined}
          aria-describedby="reset-email-error"
        />
        <p class="field__error" id="reset-email-error" hidden={!emailError}>{emailError}</p>
      </div>
      <button class="btn btn--primary btn--lg btn--block" type="submit" disabled={busy}>
        {busy ? 'Sending…' : 'Send reset link'}
      </button>
    </form>
  {/if}

  <p class="auth__switch">Remembered it? <a class="auth__link" href={resolve('/(auth)/login')}>Log in</a></p>
</AuthShell>
