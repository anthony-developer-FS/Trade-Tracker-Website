<script lang="ts">
  import { onMount } from 'svelte';
  import { BROKERS, createList, deleteList, getLists, getUsage, updateList, type List, type Meter } from '#lib/api/lists.ts';
  import { validateListInput } from '#lib/trade/lists.ts';
  import { meterText } from '#lib/trade/limits.ts';

  let lists = $state<List[]>([]);
  let meter = $state<Meter | null>(null);
  let loaded = $state(false);
  let loadError = $state('');
  let message = $state('');
  let failure = $state('');
  let busy = $state(false);

  // One form serves both "add" (editing === 'new') and "edit" (editing === the list's id).
  let editing = $state<string | null>(null);
  let name = $state('');
  let broker = $state('');
  let last4 = $state('');
  let paper = $state(false);
  let balance = $state('');
  let riskPct = $state('');
  let errors = $state<Record<string, string>>({});
  let confirming = $state<string | null>(null);

  const atLimit = $derived(meter !== null && meter.limit !== null && lists.length >= meter.limit);
  const brokerName = (id: string) => BROKERS.find((b) => b.id === id)?.name ?? id;
  const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
  function riskSummary(list: List): string {
    const parts: string[] = [];
    if (list.starting_balance != null) parts.push(`Starting balance ${money(list.starting_balance)}`);
    if (list.planned_risk_pct != null) {
      parts.push(`Plans to risk ${list.planned_risk_pct}% per trade`);
      if (list.starting_balance != null) parts.push(`${money((list.starting_balance * list.planned_risk_pct) / 100)} a trade`);
    }
    return parts.join(' · ');
  }

  async function reload() {
    lists = await getLists();
    try {
      meter = (await getUsage()).lists;
    } catch {
      meter = null;
    }
  }

  onMount(async () => {
    try {
      await reload();
    } catch (error) {
      loadError = error instanceof Error ? error.message : 'Your lists did not load.';
    } finally {
      loaded = true;
    }
  });

  function open(target: List | null) {
    editing = target ? target.id : 'new';
    name = target?.name ?? '';
    broker = target?.broker_id ?? '';
    last4 = target?.account_last4 ?? '';
    paper = target?.is_paper ?? false;
    balance = target?.starting_balance == null ? '' : String(target.starting_balance);
    riskPct = target?.planned_risk_pct == null ? '' : String(target.planned_risk_pct);
    errors = {};
    confirming = null;
    message = failure = '';
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    const others = lists.filter((l) => l.id !== editing);
    const result = validateListInput(
      { name, broker_id: broker, account_last4: last4, is_paper: paper, starting_balance: balance, planned_risk_pct: riskPct },
      others
    );
    errors = result.ok ? {} : result.errors;
    if (!result.ok) return;
    busy = true;
    failure = '';
    try {
      if (editing === 'new') {
        const made = await createList({ name: result.value.name, broker_id: result.value.broker_id, account_last4: result.value.account_last4 ?? '', is_paper: result.value.is_paper, starting_balance: result.value.starting_balance, planned_risk_pct: result.value.planned_risk_pct });
        message = `Added “${made.name}”.`;
      } else {
        const changed = await updateList(editing as string, { name: result.value.name, broker_id: result.value.broker_id, account_last4: result.value.account_last4 ?? '', is_paper: result.value.is_paper, starting_balance: result.value.starting_balance, planned_risk_pct: result.value.planned_risk_pct });
        message = `Saved “${changed.name}”.`;
      }
      editing = null;
      await reload();
    } catch (error) {
      const fields = (error as { fields?: Record<string, string> | null }).fields;
      if (fields) errors = fields;
      failure = error instanceof Error ? error.message : 'That did not save. Try again.';
    } finally {
      busy = false;
    }
  }

  async function remove(list: List) {
    busy = true;
    message = failure = '';
    try {
      const { tradesUnlinked } = await deleteList(list.id);
      confirming = null;
      await reload();
      message = tradesUnlinked
        ? `Deleted “${list.name}”. Its ${tradesUnlinked} ${tradesUnlinked === 1 ? 'trade stays' : 'trades stay'} in All trades, shown as No list.`
        : `Deleted “${list.name}”.`;
    } catch (error) {
      failure = error instanceof Error ? error.message : 'That did not delete. Try again.';
    } finally {
      busy = false;
    }
  }
</script>

<section class="card settings-card" id="lists" aria-labelledby="lists-title">
  <header class="card__header">
    <div>
      <h2 class="card__title" id="lists-title">Lists</h2>
      <p class="card__subtitle">A list tracks one strategy or brokerage account, so you can see its performance on its own. Each trade is in one list at most.</p>
    </div>
    {#if meter}<span class="badge">{meterText(meter, 'lists')}</span>{/if}
  </header>

  {#if failure}<p class="alert alert--error" role="alert">{failure}</p>{/if}
  {#if message}<p class="alert alert--success" role="status">{message}</p>{/if}

  {#if loadError}
    <p class="alert alert--error" role="alert">{loadError}</p>
  {:else if !loaded}
    <p class="text-muted" role="status">Loading…</p>
  {:else}
    {#if lists.length === 0 && editing !== 'new'}
      <p class="text-muted settings-empty">You have no lists yet. Add one for each strategy or brokerage account you want to compare.</p>
    {/if}

    <ul class="settings-rows" aria-label="Your lists">
      {#each lists as list (list.id)}
        <li class="settings-row settings-row--list">
          {#if editing === list.id}
            {@render listForm()}
          {:else}
            <span class="settings-row__name">
              {list.name}
              <span class="settings-row__meta">
                {brokerName(list.broker_id)}{list.account_last4 ? ` · ending ${list.account_last4}` : ''}{list.is_paper ? ' · Paper' : ''}
              </span>
              {#if riskSummary(list)}<span class="settings-row__meta">{riskSummary(list)}</span>{/if}
            </span>
            {#if confirming === list.id}
              <span class="settings-row__confirm">
                Delete this list? Its trades stay in All trades as No list. Only this list's own stats go.
                <button class="btn btn--danger btn--sm" type="button" disabled={busy} onclick={() => remove(list)}>Delete</button>
                <button class="btn btn--ghost btn--sm" type="button" onclick={() => (confirming = null)}>Keep</button>
              </span>
            {:else}
              <span class="settings-row__actions">
                <button class="btn btn--ghost btn--sm" type="button" onclick={() => open(list)} aria-label="Edit {list.name}">Edit</button>
                <button class="btn btn--danger btn--sm" type="button" onclick={() => { confirming = list.id; editing = null; }} aria-label="Delete {list.name}">Delete</button>
              </span>
            {/if}
          {/if}
        </li>
      {/each}
    </ul>

    {#if editing === 'new'}
      <div class="settings-newlist">{@render listForm()}</div>
    {:else}
      <div class="settings-actions">
        <button class="btn btn--primary" type="button" disabled={atLimit} onclick={() => open(null)}>Add list</button>
        {#if atLimit && meter}<span class="text-muted">List limit reached ({meter.used} of {meter.limit} lists used). Delete one to add another.</span>{/if}
      </div>
    {/if}
  {/if}
</section>

{#snippet listForm()}
  <form class="settings-form" onsubmit={submit} novalidate>
    <div class="settings-form__row">
      <div class="field">
        <label class="field__label" for="list-name">List name</label>
        <input class="input" id="list-name" type="text" bind:value={name} maxlength="80" autocomplete="off" aria-invalid={errors.name ? 'true' : undefined} />
        {#if errors.name}<p class="field__error">{errors.name}</p>{/if}
      </div>
      <div class="field">
        <label class="field__label" for="list-broker">Broker</label>
        <select class="select" id="list-broker" bind:value={broker} aria-invalid={errors.broker_id ? 'true' : undefined}>
          <option value="">Pick a broker</option>
          {#each BROKERS as b (b.id)}<option value={b.id}>{b.name}</option>{/each}
        </select>
        {#if errors.broker_id}<p class="field__error">{errors.broker_id}</p>{/if}
      </div>
      <div class="field">
        <label class="field__label" for="list-last4">Last 4 of account <span class="field__optional">optional</span></label>
        <input class="input input--mono" id="list-last4" type="text" bind:value={last4} maxlength="6" autocomplete="off" aria-invalid={errors.account_last4 ? 'true' : undefined} />
        {#if errors.account_last4}<p class="field__error">{errors.account_last4}</p>{/if}
      </div>
    </div>
    <div class="settings-form__row">
      <div class="field">
        <label class="field__label" for="list-balance">Starting balance <span class="field__optional">optional</span></label>
        <input class="input input--mono" id="list-balance" type="text" inputmode="decimal" bind:value={balance} autocomplete="off" aria-invalid={errors.starting_balance ? 'true' : undefined} aria-describedby="list-risk-hint" />
        {#if errors.starting_balance}<p class="field__error">{errors.starting_balance}</p>{/if}
      </div>
      <div class="field">
        <label class="field__label" for="list-risk">Planned risk per trade (% of list balance) <span class="field__optional">optional</span></label>
        <input class="input input--mono" id="list-risk" type="text" inputmode="decimal" bind:value={riskPct} autocomplete="off" placeholder="for example 1" aria-invalid={errors.planned_risk_pct ? 'true' : undefined} aria-describedby="list-risk-hint" />
        {#if errors.planned_risk_pct}<p class="field__error">{errors.planned_risk_pct}</p>{/if}
      </div>
    </div>
    <p class="field__hint" id="list-risk-hint">The Dashboard uses these to show how much you risk per trade against your plan and to measure results in R. Leave both blank to skip; nothing else changes.</p>
    <label class="choice settings-paper"><input type="checkbox" bind:checked={paper} /> <span>Paper trading account</span></label>
    <div class="settings-actions">
      <button class="btn btn--primary" type="submit" disabled={busy}>{editing === 'new' ? 'Add list' : 'Save list'}</button>
      <button class="btn btn--ghost" type="button" onclick={() => (editing = null)}>Cancel</button>
    </div>
  </form>
{/snippet}
