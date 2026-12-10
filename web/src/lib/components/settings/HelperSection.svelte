<script lang="ts">
  /** Setups and tags: names kept as helpers for quick selection when adding a trade. */
  import { onMount } from 'svelte';
  import type { HelperItem } from '#lib/trade/helpers.ts';
  import { validateHelperName, type HelperKind } from '#lib/trade/helpers.ts';

  type Helpers = {
    list(): Promise<HelperItem[]>;
    create(name: string): Promise<HelperItem>;
    rename(id: string, name: string): Promise<HelperItem>;
    remove(id: string): Promise<void>;
  };

  let { id, title, plural, kind, helpers, intro }: {
    id: string;
    title: string;
    plural: string;
    kind: HelperKind;
    helpers: Helpers;
    intro: string;
  } = $props();

  let items = $state<HelperItem[]>([]);
  let loaded = $state(false);
  let loadError = $state('');
  let draft = $state('');
  let addError = $state('');
  let editing = $state<string | null>(null);
  let editValue = $state('');
  let editError = $state('');
  let confirming = $state<string | null>(null);
  let message = $state('');
  let failure = $state('');
  let busy = $state(false);

  const sorted = (list: HelperItem[]) => list.slice().sort((a, b) => a.name.localeCompare(b.name));

  onMount(async () => {
    try {
      items = sorted(await helpers.list());
    } catch (error) {
      loadError = error instanceof Error ? error.message : `Your ${plural} did not load.`;
    } finally {
      loaded = true;
    }
  });

  async function run(work: () => Promise<void>) {
    message = failure = '';
    busy = true;
    try {
      await work();
    } catch (error) {
      failure = error instanceof Error ? error.message : 'That did not work. Try again.';
    } finally {
      busy = false;
    }
  }

  async function add(event: SubmitEvent) {
    event.preventDefault();
    const check = validateHelperName(draft, items, kind);
    addError = check.ok ? '' : check.error;
    if (!check.ok) return;
    await run(async () => {
      const made = await helpers.create(check.name);
      items = sorted([...items.filter((i) => i.id !== made.id), made]);
      draft = '';
      message = `Added “${made.name}”.`;
    });
  }

  function startEdit(item: HelperItem) {
    editing = item.id;
    editValue = item.name;
    editError = '';
    confirming = null;
  }

  async function saveEdit(event: SubmitEvent, item: HelperItem) {
    event.preventDefault();
    const check = validateHelperName(editValue, items.filter((i) => i.id !== item.id), kind);
    editError = check.ok ? '' : check.error;
    if (!check.ok) return;
    await run(async () => {
      const renamed = await helpers.rename(item.id, check.name);
      items = sorted(items.map((i) => (i.id === item.id ? renamed : i)));
      editing = null;
      message = `Renamed to “${renamed.name}”.`;
    });
  }

  async function remove(item: HelperItem) {
    await run(async () => {
      await helpers.remove(item.id);
      items = items.filter((i) => i.id !== item.id);
      confirming = null;
      message = `Removed “${item.name}” from your ${plural}. Trades you already saved keep it.`;
    });
  }
</script>

<section class="card settings-card" {id} aria-labelledby="{id}-title">
  <header class="card__header">
    <div>
      <h2 class="card__title" id="{id}-title">{title}</h2>
      <p class="card__subtitle">{intro}</p>
    </div>
  </header>

  <p class="alert alert--info settings-note">
    These are just helpers for quick selection when you add a trade. Renaming or removing one here never changes a trade you already saved.
  </p>

  <form class="settings-add" onsubmit={add} novalidate>
    <div class="field">
      <label class="field__label" for="{id}-new">New {kind.noun}</label>
      <div class="settings-add__row">
        <input class="input" id="{id}-new" type="text" bind:value={draft} placeholder={kind.noun === 'setup' ? 'For example, Gap and go' : 'For example, Chased entry'} autocomplete="off" aria-invalid={addError ? 'true' : undefined} aria-describedby={addError ? `${id}-new-error` : undefined} />
        <button class="btn btn--primary" type="submit" disabled={busy}>Add {kind.noun}</button>
      </div>
      {#if addError}<p class="field__error" id="{id}-new-error">{addError}</p>{/if}
    </div>
  </form>

  {#if failure}<p class="alert alert--error" role="alert">{failure}</p>{/if}
  {#if message}<p class="alert alert--success" role="status">{message}</p>{/if}

  {#if loadError}
    <p class="alert alert--error" role="alert">{loadError}</p>
  {:else if !loaded}
    <p class="text-muted" role="status">Loading…</p>
  {:else if items.length === 0}
    <p class="text-muted settings-empty">You have no saved {plural} yet. Add one above, or save a trade with a new {kind.noun} and it shows up here.</p>
  {:else}
    <ul class="settings-rows" aria-label="Your {plural}">
      {#each items as item (item.id)}
        <li class="settings-row">
          {#if editing === item.id}
            <form class="settings-row__edit" onsubmit={(e) => saveEdit(e, item)} novalidate>
              <label class="visually-hidden" for="{id}-edit-{item.id}">Rename {item.name}</label>
              <input class="input" id="{id}-edit-{item.id}" type="text" bind:value={editValue} aria-invalid={editError ? 'true' : undefined} />
              <button class="btn btn--primary btn--sm" type="submit" disabled={busy}>Save</button>
              <button class="btn btn--ghost btn--sm" type="button" onclick={() => (editing = null)}>Cancel</button>
              {#if editError}<p class="field__error">{editError}</p>{/if}
            </form>
          {:else}
            <span class="settings-row__name">{item.name}</span>
            {#if confirming === item.id}
              <span class="settings-row__confirm">
                Remove from your {plural}? Saved trades keep it.
                <button class="btn btn--danger btn--sm" type="button" disabled={busy} onclick={() => remove(item)}>Remove</button>
                <button class="btn btn--ghost btn--sm" type="button" onclick={() => (confirming = null)}>Keep</button>
              </span>
            {:else}
              <span class="settings-row__actions">
                <button class="btn btn--ghost btn--sm" type="button" onclick={() => startEdit(item)} aria-label="Rename {item.name}">Rename</button>
                <button class="btn btn--danger btn--sm" type="button" onclick={() => (confirming = item.id)} aria-label="Remove {item.name}">Remove</button>
              </span>
            {/if}
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>
