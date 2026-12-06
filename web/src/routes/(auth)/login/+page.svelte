<script lang="ts">
  import { withBase } from '#lib/paths.ts';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import AuthShell from '#lib/components/AuthShell.svelte';
  import PasswordField from '#lib/components/PasswordField.svelte';
  import { supabase, configError, setRememberMe } from '#lib/supabase/client.ts';
  import { afterLoginPath, errorMessage, isEmail } from '#lib/auth/helpers.ts';
  import { tabStorage } from '#lib/auth/session.svelte.ts';

  let email = $state('');
  let password = $state('');
  let remember = $state(true);
  let busy = $state(false);
  let alertMessage = $state(configError ?? '');
  let emailError = $state('');
  let passwordError = $state('');

  function validate(): boolean {
    emailError = isEmail(email.trim()) ? '' : 'Enter a valid email address.';
    passwordError = password ? '' : 'Enter your password.';
    return !emailError && !passwordError;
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

    setRememberMe(remember);
    busy = true;
    const { error } = await supabase.auth
      .signInWithPassword({ email: email.trim(), password })
      .catch((caught) => ({ error: caught }));
    if (error) {
      busy = false;
      alertMessage = errorMessage(error);
      return;
    }
    // Goes to ?next= (set by the page guard), the page logged out from, or the trade log.
    await goto(withBase(afterLoginPath(page.url.searchParams.get('next'), tabStorage())));
  }
</script>

<svelte:head>
  <title>Log in · TradeLab</title>
  <meta name="description" content="Log in to your TradeLab trading journal." />
</svelte:head>

<AuthShell
  asideLabel="About TradeLab"
  asideTitle="Pick up where you left off."
  points={[
    'Your trades, lists and journal are private to your account.',
    'Every market in one place: stocks, options, futures and crypto.',
    'Import from Schwab, Fidelity, Robinhood, IBKR, Webull, Tradovate and NinjaTrader.'
  ]}
>
  <div class="auth__intro">
    <h1 class="auth__title">Welcome back</h1>
    <p class="auth__lead">Log in to your trading journal.</p>
  </div>

  <form class="auth__form" id="login-form" novalidate aria-busy={busy} onsubmit={submit}>
    <div class="alert alert--error" id="login-error" role="alert" hidden={!alertMessage}>{alertMessage}</div>

    <div class="field">
      <label class="field__label" for="login-email">Email</label>
      <input
        class="input"
        type="email"
        id="login-email"
        name="email"
        autocomplete="email"
        inputmode="email"
        required
        bind:value={email}
        aria-invalid={emailError ? 'true' : undefined}
        aria-describedby="login-email-error"
      />
      <p class="field__error" id="login-email-error" hidden={!emailError}>{emailError}</p>
    </div>

    <div class="field">
      <div class="auth__label-row">
        <label class="field__label" for="login-password">Password</label>
        <!-- The reset pages still live in the original site until they are ported. -->
        <a class="auth__link" href={resolve('/(auth)/forgot-password')}>Forgot password?</a>
      </div>
      <PasswordField
        id="login-password"
        name="password"
        autocomplete="current-password"
        required
        bind:value={password}
        invalid={!!passwordError}
        aria-describedby="login-password-error"
      />
      <p class="field__error" id="login-password-error" hidden={!passwordError}>{passwordError}</p>
    </div>

    <label class="auth__check">
      <input type="checkbox" name="remember" bind:checked={remember} />
      Keep me logged in
    </label>

    <button class="btn btn--primary btn--lg btn--block" type="submit" disabled={busy}>
      {busy ? 'Logging in…' : 'Log in'}
    </button>
  </form>

  <p class="auth__switch">New to TradeLab? <a class="auth__link" href={resolve('/(auth)/signup')}>Create a free account</a></p>
</AuthShell>
