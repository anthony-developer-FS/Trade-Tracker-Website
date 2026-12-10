<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { exportData, deleteAccount, type ExportFormat } from '#lib/api/account.ts';
  import { supabase } from '#lib/supabase/client.ts';
  import { canDelete, DELETE_WORD } from '#lib/trade/account.ts';

  let exporting = $state<ExportFormat | null>(null);
  let exportError = $state('');
  let exportDone = $state('');

  let deleting = $state(false); // the confirm form is open
  let typed = $state('');
  let password = $state('');
  let busy = $state(false);
  let passwordError = $state('');
  let failure = $state('');

  async function download(format: ExportFormat) {
    exporting = format;
    exportError = exportDone = '';
    try {
      const { blob, filename } = await exportData(format);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      exportDone = `Downloaded ${filename}.`;
    } catch (error) {
      exportError = error instanceof Error ? error.message : 'The export did not work. Try again.';
    } finally {
      exporting = null;
    }
  }

  async function remove(event: SubmitEvent) {
    event.preventDefault();
    if (!canDelete(typed, password)) return;
    busy = true;
    passwordError = failure = '';
    try {
      await deleteAccount(password);
    } catch (error) {
      const fields = (error as { fields?: Record<string, string> | null }).fields;
      if (fields?.password) passwordError = fields.password;
      else failure = error instanceof Error ? error.message : 'Your account was not deleted. Try again.';
      busy = false;
      return;
    }
    // The account is gone on the server; clear the local session without calling it again.
    try {
      await supabase?.auth.signOut({ scope: 'local' });
    } catch {
      /* we leave either way */
    }
    await goto(`${resolve('/(site)')}?account_deleted=1`);
  }
</script>

<section class="card settings-card" id="data" aria-labelledby="data-title">
  <header class="card__header">
    <div>
      <h2 class="card__title" id="data-title">Data and privacy</h2>
      <p class="card__subtitle">Download your data, or delete your account and everything in it.</p>
    </div>
  </header>

  <h3 class="settings-subtitle">Export your data</h3>
  <p class="text-muted">Trades as a spreadsheet (CSV), or everything as a JSON file: your profile, lists, setups, tags, and every trade with its fills. Screenshots are not included.</p>
  <div class="settings-actions">
    <button class="btn btn--secondary" type="button" disabled={exporting !== null} onclick={() => download('csv')}>{exporting === 'csv' ? 'Preparing…' : 'Download trades (CSV)'}</button>
    <button class="btn btn--secondary" type="button" disabled={exporting !== null} onclick={() => download('json')}>{exporting === 'json' ? 'Preparing…' : 'Download everything (JSON)'}</button>
  </div>
  {#if exportError}<p class="alert alert--error settings-gap" role="alert">{exportError}</p>{/if}
  {#if exportDone}<p class="alert alert--success settings-gap" role="status">{exportDone}</p>{/if}

  <hr class="settings-divider" />

  <h3 class="settings-subtitle">Delete account</h3>
  <p class="text-muted">This removes your account and everything in it, right away: trades, lists, setups, tags, screenshots and your profile. It can't be undone. Download your data first.</p>

  {#if !deleting}
    <div class="settings-actions">
      <button class="btn btn--danger" type="button" onclick={() => (deleting = true)}>Delete my account…</button>
    </div>
  {:else}
    <form class="settings-form settings-danger" onsubmit={remove} novalidate>
      <div class="field">
        <label class="field__label" for="delete-word">Type {DELETE_WORD} to confirm</label>
        <input class="input input--mono" id="delete-word" type="text" bind:value={typed} autocomplete="off" autocapitalize="off" spellcheck="false" />
      </div>
      <div class="field">
        <label class="field__label" for="delete-password">Your password</label>
        <input class="input" id="delete-password" type="password" bind:value={password} autocomplete="current-password" aria-invalid={passwordError ? 'true' : undefined} />
        {#if passwordError}<p class="field__error">{passwordError}</p>{/if}
      </div>
      {#if failure}<p class="alert alert--error" role="alert">{failure}</p>{/if}
      <div class="settings-actions">
        <button class="btn btn--danger" type="submit" disabled={busy || !canDelete(typed, password)}>{busy ? 'Deleting…' : 'Delete everything'}</button>
        <button class="btn btn--ghost" type="button" disabled={busy} onclick={() => { deleting = false; typed = password = ''; passwordError = failure = ''; }}>Keep my account</button>
      </div>
    </form>
  {/if}
</section>
