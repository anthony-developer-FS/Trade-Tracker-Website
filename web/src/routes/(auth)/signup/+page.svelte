<script lang="ts">
  import { withBase } from '#lib/paths.ts';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import AuthShell from '#lib/components/AuthShell.svelte';
  import PasswordField from '#lib/components/PasswordField.svelte';
  import { supabase, configError } from '#lib/supabase/client.ts';
  import { DEFAULT_APP_PATH, errorMessage, isEmail } from '#lib/auth/helpers.ts';

  let name = $state('');
  let email = $state('');
  let password = $state('');
  let acceptTerms = $state(false);
  let termsInvalid = $state(false);
  let busy = $state(false);
  let sentTo = $state<string | null>(null);
  let alertMessage = $state(configError ?? '');
  let nameError = $state('');
  let emailError = $state('');
  let passwordError = $state('');

  function validate(): boolean {
    nameError = name.trim() ? '' : 'Enter your name.';
    emailError = isEmail(email.trim()) ? '' : 'Enter a valid email address.';
    passwordError = password.length >= 8 ? '' : 'Use at least 8 characters.';
    termsInvalid = !acceptTerms;
    const ok = !nameError && !emailError && !passwordError;
    if (ok && termsInvalid) alertMessage = 'Please agree to the Terms of service and Privacy policy.';
    return ok && !termsInvalid;
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    alertMessage = '';

    if (!supabase) {
      alertMessage = configError ?? 'Supabase is not available.';
      return;
    }
    if (!validate()) {
      (document.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus();
      return;
    }

    const address = email.trim();
    busy = true;
    try {
      const { data, error } = await supabase.auth.signUp({
        email: address,
        password,
        options: {
          data: { full_name: name.trim() },
          // Where the confirmation link lands. Must be in the Supabase
          // Redirect URLs list (Authentication > URL Configuration).
          emailRedirectTo: new URL(withBase(DEFAULT_APP_PATH) + '/', page.url.origin).href
        }
      });
      if (error) throw error;

      // Email confirmation on and the address is already registered:
      // Supabase returns a user with no identities instead of an error.
      if (data.user?.identities && data.user.identities.length === 0) {
        throw { code: 'user_already_exists' };
      }
      // Email confirmation off: already signed in.
      if (data.session) {
        await goto(withBase(DEFAULT_APP_PATH));
        return;
      }
      sentTo = address;
    } catch (error) {
      alertMessage = errorMessage(error);
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head>
  <title>Create your account · TradeLab</title>
  <meta name="description" content="Create a free TradeLab account and start journaling your trades." />
</svelte:head>

<AuthShell
  asideLabel="What you get"
  asideTitle="See what's really driving your P&L."
  points={[
    'Import trades from your broker or add them by hand, fill by fill.',
    'Win rate, profit factor and expectancy by setup, tag, weekday and hour.',
    'Up to two trade lists, each tracked on its own so you can analyze the performance of a strategy or account separately.'
  ]}
>
  <div class="auth__intro">
    <span class="badge badge--primary">Free during early access</span>
    <h1 class="auth__title">Create your account</h1>
    <p class="auth__lead">Start journaling in under a minute. No card needed.</p>
  </div>

  {#if sentTo}
    <div class="auth__success" id="signup-success" role="status" tabindex="-1">
      <span class="auth__success-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none"><path d="M3 7l9 6 9-6M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /></svg>
      </span>
      <h2 class="auth__success-title">Check your email</h2>
      <p class="auth__lead">We sent a confirmation link to <strong>{sentTo}</strong>. Open it to finish setting up your account.</p>
    </div>
  {:else}
    <!-- full_name is copied into profiles.display_name by the database (handle_new_user trigger). -->
    <form class="auth__form" id="signup-form" novalidate aria-busy={busy} onsubmit={submit}>
      <div class="alert alert--error" id="signup-error" role="alert" hidden={!alertMessage}>{alertMessage}</div>

      <div class="field">
        <label class="field__label" for="signup-name">Name</label>
        <input
          class="input"
          type="text"
          id="signup-name"
          name="full_name"
          autocomplete="name"
          required
          bind:value={name}
          aria-invalid={nameError ? 'true' : undefined}
          aria-describedby="signup-name-error"
        />
        <p class="field__error" id="signup-name-error" hidden={!nameError}>{nameError}</p>
      </div>

      <div class="field">
        <label class="field__label" for="signup-email">Email</label>
        <input
          class="input"
          type="email"
          id="signup-email"
          name="email"
          autocomplete="email"
          inputmode="email"
          required
          bind:value={email}
          aria-invalid={emailError ? 'true' : undefined}
          aria-describedby="signup-email-error"
        />
        <p class="field__error" id="signup-email-error" hidden={!emailError}>{emailError}</p>
      </div>

      <div class="field">
        <label class="field__label" for="signup-password">Password</label>
        <PasswordField
          id="signup-password"
          name="password"
          autocomplete="new-password"
          minlength={8}
          required
          bind:value={password}
          invalid={!!passwordError}
          aria-describedby="signup-password-hint signup-password-error"
        />
        <p class="field__hint" id="signup-password-hint">At least 8 characters.</p>
        <p class="field__error" id="signup-password-error" hidden={!passwordError}>{passwordError}</p>
      </div>

      <label class="auth__check">
        <input type="checkbox" name="accept_terms" required bind:checked={acceptTerms} aria-invalid={termsInvalid && !acceptTerms ? 'true' : undefined} />
        <span>I agree to the <a class="auth__link" href={resolve('/(site)/terms')}>Terms of service</a> and <a class="auth__link" href={resolve('/(site)/privacy')}>Privacy policy</a>.</span>
      </label>

      <button class="btn btn--primary btn--lg btn--block" type="submit" disabled={busy}>
        {busy ? 'Creating account…' : 'Create account'}
      </button>
    </form>
  {/if}

  <p class="auth__switch">Already have an account? <a class="auth__link" href={resolve('/(auth)/login')}>Log in</a></p>
</AuthShell>
