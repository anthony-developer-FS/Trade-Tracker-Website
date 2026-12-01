<script lang="ts">
  import { resolve } from '$app/paths';
  import { submitContact } from '#lib/api/contact.ts';
  import { isEmail } from '#lib/auth/helpers.ts';

  let busy = $state(false);
  let status = $state<{ state: 'success' | 'error'; text: string } | null>(null);

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const text = (key: string) => String(data.get(key) ?? '').trim();

    // `website` is a honeypot: pretend to succeed and drop the message.
    if (text('website')) {
      status = { state: 'success', text: 'Thanks, your message is on its way.' };
      return;
    }
    if (!form.checkValidity() || !isEmail(text('email'))) {
      status = { state: 'error', text: 'Please fill in every required field with a valid email address.' };
      form.reportValidity();
      return;
    }

    busy = true;
    status = null;
    try {
      const result = await submitContact({
        name: text('name'),
        email: text('email'),
        topic: text('topic'),
        broker: text('broker') || null,
        account_email: text('account_email') || null,
        message: text('message'),
        consent: data.get('consent') === 'yes'
      });
      if (result.status === 'ok') {
        form.reset();
        status = { state: 'success', text: "Thanks, we've got your message and will reply by email." };
      } else {
        status = {
          state: 'error',
          text: "Messages can't be sent from this page yet. Please email us at [CONTACT EMAIL] instead."
        };
      }
    } catch (error) {
      status = { state: 'error', text: error instanceof Error ? error.message : 'Something went wrong. Please try again.' };
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head>
  <title>Contact us · TradeLab</title>
  <meta name="description" content="Get help with TradeLab, report a bug, ask about billing or make a privacy request." />
</svelte:head>

<!-- Validated here; the message goes through the submitContact stub in lib/api/contact.ts. -->
<div class="page-contact">
<div class="container">

    <div class="contact-heading">
      <h1 class="contact-heading__title">Contact us</h1>
      <p class="contact-heading__lead">Questions, import problems, feature ideas or privacy requests. Send us a message and we'll get back to you.</p>
    </div>

    <div class="contact">

      
      <form class="card contact-form stack stack--lg" id="contact-form" novalidate onsubmit={submit}>
        <div class="form-grid">
          <div class="field">
            <label class="field__label" for="contact-name">Name</label>
            <input class="input" type="text" id="contact-name" name="name" autocomplete="name" maxlength="100" required>
          </div>

          <div class="field">
            <label class="field__label" for="contact-email">Email</label>
            <input class="input" type="email" id="contact-email" name="email" autocomplete="email" maxlength="254" required>
            <span class="field__hint">We'll reply to this address.</span>
          </div>
        </div>

        <div class="form-grid">
          <div class="field">
            <label class="field__label" for="contact-topic">Topic</label>
            <select class="select" id="contact-topic" name="topic" required>
              <option value="" disabled selected>Choose a topic</option>
              <option value="support">Help using TradeLab</option>
              <option value="import">Problem importing trades</option>
              <option value="bug">Report a bug</option>
              <option value="feature">Feature request</option>
              <option value="billing">Billing and plans</option>
              <option value="privacy">Privacy request (access, correction, deletion)</option>
              <option value="legal">Legal or copyright notice</option>
              <option value="partnership">Partnerships and press</option>
              <option value="other">Something else</option>
            </select>
          </div>

          <div class="field">
            <label class="field__label" for="contact-broker">Broker <span class="field__optional">(optional)</span></label>
            <select class="select" id="contact-broker" name="broker">
              <option value="" selected>Not related to a broker</option>
              <option value="schwab">Charles Schwab</option>
              <option value="thinkorswim">thinkorswim</option>
              <option value="fidelity">Fidelity</option>
              <option value="robinhood">Robinhood</option>
              <option value="ibkr">Interactive Brokers</option>
              <option value="webull">Webull</option>
              <option value="tradovate">Tradovate</option>
              <option value="ninjatrader">NinjaTrader</option>
              <option value="other">Other</option>
            </select>
            <span class="field__hint">Helps us with import questions.</span>
          </div>
        </div>

        <div class="field">
          <label class="field__label" for="contact-account-email">Account email <span class="field__optional">(optional)</span></label>
          <input class="input" type="email" id="contact-account-email" name="account_email" autocomplete="off" maxlength="254">
          <span class="field__hint">If it's different from the email above. For privacy requests we confirm through this address.</span>
        </div>

        <div class="field">
          <label class="field__label" for="contact-message">Message</label>
          <textarea class="textarea" id="contact-message" name="message" minlength="10" maxlength="5000" required aria-describedby="contact-message-hint"></textarea>
          <span class="field__hint" id="contact-message-hint">Please don't include passwords, full account numbers or card details.</span>
        </div>

        <div class="contact-form__trap" aria-hidden="true">
          <label for="contact-website">Leave this field empty</label>
          <input type="text" id="contact-website" name="website" tabindex="-1" autocomplete="off">
        </div>

        <label class="choice">
          <input type="checkbox" name="consent" value="yes" required>
          <span>I agree that TradeLab may use this information to respond to my message.</span>
        </label>

        <p class="contact-form__consent">We use what you send only to answer you, as described in our <a href={resolve('/(site)/privacy')}>Privacy policy</a>.</p>

        <div class="contact-status" role="status" aria-live="polite" data-state={status?.state} hidden={!status}>{status?.text ?? ''}</div>

        <div class="contact-form__actions">
          <button class="btn btn--primary btn--lg" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
          <span class="text-muted">We usually reply within [RESPONSE TIME, e.g. 2 business days].</span>
        </div>
      </form>

      <aside class="contact__aside" aria-label="Other ways to reach us">
        <div class="card contact-card">
          <h2 class="contact-card__title">Email</h2>
          <p class="contact-card__text">Prefer email? Write to us directly.</p>
          <a class="contact-card__link" href="mailto:[CONTACT EMAIL]">[CONTACT EMAIL]</a>
        </div>

        <div class="card contact-card">
          <h2 class="contact-card__title">Privacy requests</h2>
          <p class="contact-card__text">Ask for a copy of your data, a correction or deletion. Choose "Privacy request" as the topic, or see your rights in our <a href="{resolve('/(site)/privacy')}#your-rights">Privacy policy</a>.</p>
        </div>

        <div class="card contact-card">
          <h2 class="contact-card__title">Security issues</h2>
          <p class="contact-card__text">Found a vulnerability? Email us with the details and we'll respond quickly. Please don't test against other users' accounts.</p>
        </div>

        <div class="card contact-card">
          <h2 class="contact-card__title">Mailing address</h2>
          <p class="contact-card__text">[COMPANY LEGAL NAME]<br>[MAILING ADDRESS]</p>
        </div>
      </aside>
    </div>
  </div>
</div>
