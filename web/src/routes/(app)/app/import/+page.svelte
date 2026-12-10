<script lang="ts">
  import { resolve } from '$app/paths';
  import '#lib/styles/pages/import.css';
  import { onMount } from 'svelte';
  import { asset } from '$app/paths';
  import { commitImport, previewImport, suggestMapping } from '#lib/api/imports.ts';
  import { initImport } from '#lib/legacy/import.js';
  import { initListPicker } from '#lib/legacy/listPicker.js';

  // The spreadsheet reader (SheetJS, self-hosted in static/vendor) is only loaded on this page.
  function loadSheetJs(): Promise<void> {
    if ((globalThis as { XLSX?: unknown }).XLSX) return Promise.resolve();
    return new Promise((done, fail) => {
      const script = document.createElement('script');
      script.src = asset('vendor/sheetjs/xlsx.core.min.js');
      script.onload = () => done();
      script.onerror = () => fail(new Error('The spreadsheet reader did not load.'));
      document.head.append(script);
    });
  }

  onMount(() => {
    initListPicker(document.getElementById('import-list'));
    const controller = new AbortController();
    loadSheetJs()
      .catch((error) => console.error('[TradeLab]', error))
      .then(() => {
        if (controller.signal.aborted) return;
        initImport({
          previewImport,
          commitImport,
          suggestMapping,
          tradesHref: resolve('/(app)/app/trades'),
          signal: controller.signal
        });
      });
    return () => controller.abort();
  });
</script>

<svelte:head>
  <title>Import trades · TradeLab</title>
</svelte:head>

<!-- Ported from app/import.html; the page's behaviour is in lib/legacy. -->
<!-- svelte-ignore a11y_invalid_attribute -->
<div class="container container--wide import" data-import>

    <div class="import-heading">
      <div class="import-heading__text">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <ol>
            <li><a href="{resolve('/(app)/app/trades')}">Trades</a></li>
            <li aria-current="page">Import</li>
          </ol>
        </nav>
        <span class="import-heading__sticker">Bulk add</span>
        <h1 class="import-heading__title">Bring your trades in.</h1>
        <p class="import-heading__lead">Drop an Excel or CSV sheet, from your broker or one you keep yourself. We read it right here in your browser, you check it, and nothing is sent until you say so.</p>
      </div>

      <!-- Decorative: a sheet turning into trades -->
      <div class="sheet-art" aria-hidden="true">
        <div class="sheet-art__sheet">
          <span class="sheet-art__head"></span><span class="sheet-art__head"></span><span class="sheet-art__head"></span>
          <span></span><span class="is-hot"></span><span></span>
          <span class="is-lemon"></span><span></span><span class="is-hot"></span>
          <span></span><span class="is-lemon"></span><span></span>
        </div>
        <svg class="sheet-art__arrow" viewBox="0 0 80 40" fill="none"><path d="M4 22c18-18 40-18 66 0M58 10l14 12-18 6" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <div class="sheet-art__ticket"><b>AAPL</b><i>+ 214 rows</i></div>
      </div>
    </div>

    <!-- Steps -->
    <ol class="import-steps" data-steps aria-label="Import steps">
      <li class="import-steps__item is-current" data-step-tab="1" aria-current="step"><span class="import-steps__num">1</span><span class="import-steps__label">Pick a file</span></li>
      <li class="import-steps__item" data-step-tab="2"><span class="import-steps__num">2</span><span class="import-steps__label">Match columns</span></li>
      <li class="import-steps__item" data-step-tab="3"><span class="import-steps__num">3</span><span class="import-steps__label">Check rows</span></li>
      <li class="import-steps__item" data-step-tab="4"><span class="import-steps__num">4</span><span class="import-steps__label">Confirm</span></li>
    </ol>

    <div class="alert alert--error import__alert" role="alert" data-import-alert hidden></div>

    <!-- 1. Pick a file ------------------------------------------------------->
    <section class="import-panel" data-step="1" aria-labelledby="step1-title">
      <h2 class="visually-hidden" id="step1-title" tabindex="-1">Step 1: Pick a file</h2>

      <div class="import-grid">
        <div class="stack stack--md">
          <div class="drop" data-dropzone>
            <input class="drop__input" type="file" id="import-file" data-file-input accept=".xlsx,.xlsm,.xlsb,.xls,.ods,.csv,.tsv,.txt,.json,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-labelledby="drop-title">
            <svg class="drop__icon" viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <rect x="10" y="8" width="38" height="48" rx="4" fill="var(--color-surface)" stroke="currentColor" stroke-width="3"/>
              <path d="M18 22h22M18 30h22M18 38h14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
              <circle cx="46" cy="44" r="14" fill="var(--pop-orange)" stroke="currentColor" stroke-width="3"/>
              <path d="M46 51V37M40 43l6-6 6 6" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <p class="drop__title" id="drop-title">Drop your sheet here</p>
            <p class="drop__sub">or <span class="drop__browse">browse your files</span></p>
            <ul class="drop__types" aria-label="Accepted file types">
              <li>.xlsx</li><li>.xls</li><li>.csv</li><li>.tsv</li><li>.ods</li><li>.json</li>
            </ul>
          </div>

          <!-- Shown once a file is read -->
          <div class="file-card" data-file-card hidden>
            <div class="file-card__main">
              <span class="file-card__badge" data-file-type>CSV</span>
              <div class="file-card__text">
                <strong class="file-card__name" data-file-name>trades.csv</strong>
                <span class="file-card__meta" data-file-meta>214 KB</span>
              </div>
              <button class="btn btn--ghost btn--sm" type="button" data-action="remove-file">Choose another</button>
            </div>
            <div class="field file-card__sheet" data-sheet-field hidden>
              <label class="field__label" for="import-sheet">This workbook has several sheets. Which one holds your trades?</label>
              <select class="select" id="import-sheet" data-sheet-select></select>
            </div>
          </div>

          <p class="privacy-note">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" stroke-width="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
            <span><strong>Your file stays in this browser</strong> until the last step. Nothing is uploaded while you look it over.</span>
          </p>
        </div>

        <aside class="card import-settings" aria-labelledby="settings-title">
          <h3 class="card__title" id="settings-title">About this file</h3>
          <div class="stack stack--md">
            <div class="field">
              <label class="field__label" for="import-list">List</label>
              <select class="select" id="import-list" name="list_id" data-setting="list_id">
                <option value="">No list</option>
              </select>
              <span class="field__hint">Optional. Every trade in this file is filed under this list, so you can track a strategy or account on its own. The ‘All trades’ filter on the Trades page will show all trades.</span>
            </div>

            <div class="field">
              <label class="field__label" for="import-broker">Where is it from?</label>
              <select class="select" id="import-broker" data-setting="broker_hint">
                <option value="">My own sheet, another broker, or not sure</option>
                <option value="schwab">Charles Schwab / thinkorswim</option>
                <option value="fidelity">Fidelity</option>
                <option value="robinhood">Robinhood</option>
                <option value="interactive_brokers">Interactive Brokers</option>
                <option value="webull">Webull</option>
                <option value="tradovate">Tradovate</option>
                <option value="ninjatrader">NinjaTrader</option>
              </select>
            </div>

            <div class="field">
              <label class="field__label" for="import-timezone">Times in the sheet are in</label>
              <select class="select" id="import-timezone" data-setting="time_zone"></select>
            </div>

            <div class="field">
              <label class="field__label" for="import-date-order">Dates written as text look like</label>
              <select class="select" id="import-date-order" data-setting="date_order">
                <option value="auto">Work it out for me</option>
                <option value="mdy">Month/Day/Year (03/14/2026)</option>
                <option value="dmy">Day/Month/Year (14/03/2026)</option>
                <option value="ymd">Year-Month-Day (2026-03-14)</option>
              </select>
            </div>
          </div>
        </aside>
      </div>

      <ul class="tips">
        <li class="tips__item tips__item--orange">
          <strong>From your broker</strong>
          <span>Export your trade or order history as CSV or Excel. Pick the longest date range you can.</span>
        </li>
        <li class="tips__item tips__item--lemon">
          <strong>Your own sheet</strong>
          <span>One row per fill: symbol, buy or sell, date and time, quantity, price. Headers can be called anything.</span>
        </li>
        <li class="tips__item tips__item--blue">
          <strong>Not sure how?</strong>
          <span><a href="#" data-action="download-template">Download a starter sheet</a> and paste your trades in.</span>
        </li>
      </ul>
    </section>

    <!-- 2. Match columns ----------------------------------------------------->
    <section class="import-panel" data-step="2" aria-labelledby="step2-title" hidden>
      <div class="import-panel__head">
        <div>
          <h2 class="import-panel__title" id="step2-title" tabindex="-1">Match your columns</h2>
          <p class="import-panel__lead">We guessed what each column is from its name. Fix anything that looks off, or click “Pick from sheet” to point at the column.</p>
          <p class="field__hint" data-suggestion-note role="status" hidden></p>
          <p class="field__hint" data-date-note role="status">Dates are optional. Any row with no date is imported with today’s date, and a sheet with no date column gets today’s date on every row.</p>
        </div>
        <div class="header-row">
          <label class="field__label" for="import-header-row">Headers are on row</label>
          <input class="input input--mono" type="number" id="import-header-row" min="1" step="1" data-header-row>
        </div>
      </div>

      <div class="import-grid import-grid--map">
        <div class="stack stack--lg">
          <div class="card map-card">
            <h3 class="map-card__title"><span class="map-card__dot map-card__dot--orange"></span>Needed for every trade</h3>
            <ul class="map-list" data-map-list="core"></ul>
          </div>
          <div class="card map-card">
            <h3 class="map-card__title"><span class="map-card__dot map-card__dot--blue"></span>Helpful extras <span class="field__optional">(optional)</span></h3>
            <ul class="map-list" data-map-list="extra"></ul>
          </div>
        </div>

        <aside class="card leftovers" aria-labelledby="leftovers-title">
          <h3 class="card__title" id="leftovers-title">Left over</h3>
          <p class="field__hint">Columns you didn't match. They stay with the import in case we can use them later.</p>
          <ul class="leftovers__list" data-leftovers></ul>
          <p class="leftovers__empty" data-leftovers-empty hidden>Every column is matched.</p>
        </aside>
      </div>
    </section>

    <!-- 3. Check rows -------------------------------------------------------->
    <section class="import-panel" data-step="3" aria-labelledby="step3-title" hidden>
      <div class="import-panel__head">
        <div>
          <h2 class="import-panel__title" id="step3-title" tabindex="-1">Check your rows</h2>
          <p class="import-panel__lead">A quick read of what we found. These checks only look at whether a cell is filled and readable.</p>
        </div>
      </div>

      <dl class="tiles" data-tiles>
        <div class="tile tile--lemon"><dt>Rows found</dt><dd data-tile="read">0</dd></div>
        <div class="tile tile--mint"><dt>Ready</dt><dd data-tile="ready">0</dd></div>
        <div class="tile tile--orange"><dt>Need a look</dt><dd data-tile="errors">0</dd></div>
        <div class="tile"><dt>Symbols</dt><dd data-tile="symbols">0</dd></div>
      </dl>

      <ul class="issue-summary" data-issue-summary hidden></ul>

      <div class="card card--flush review">
        <div class="review__bar">
          <div class="segmented" role="group" aria-label="Show rows">
            <input class="segmented__input" type="radio" name="review_filter" id="filter-all" value="all" checked>
            <label class="segmented__option" for="filter-all">All rows</label>
            <input class="segmented__input" type="radio" name="review_filter" id="filter-problems" value="problems">
            <label class="segmented__option" for="filter-problems">Need a look</label>
          </div>
          <span class="review__count" data-review-count aria-live="polite"></span>
        </div>
        <div class="table-scroll">
          <table class="data-table review__table">
            <thead data-review-head></thead>
            <tbody data-review-body></tbody>
          </table>
        </div>
        <div class="review__more">
          <button class="btn btn--secondary btn--sm" type="button" data-action="show-more" hidden>Show 100 more</button>
        </div>
      </div>
    </section>

    <!-- 4. Confirm ----------------------------------------------------------->
    <section class="import-panel" data-step="4" aria-labelledby="step4-title" hidden>
      <div class="import-grid import-grid--confirm">
        <div class="receipt" data-receipt>
          <h2 class="receipt__title" id="step4-title" tabindex="-1">Ready to import</h2>
          <p class="receipt__big"><span data-receipt="rows">0</span> <small>rows</small></p>
          <dl class="receipt__lines">
            <div><dt>File</dt><dd data-receipt="file"></dd></div>
            <div><dt>Sheet</dt><dd data-receipt="sheet"></dd></div>
            <div><dt>List</dt><dd data-receipt="list"></dd></div>
            <div><dt>Times in</dt><dd data-receipt="timezone"></dd></div>
            <div><dt>Matched columns</dt><dd data-receipt="columns"></dd></div>
            <div data-receipt-row="assumed" hidden><dt>No date</dt><dd data-receipt="assumed"></dd></div>
            <div data-receipt-row="incomplete" hidden><dt>Needs details</dt><dd data-receipt="incomplete"></dd></div>
            <div data-receipt-row="skipped"><dt>Left out</dt><dd data-receipt="skipped"></dd></div>
          </dl>
        </div>

        <div class="stack stack--md">
          <div class="card stack stack--md">
            <label class="choice choice--block" data-skip-field hidden>
              <input type="checkbox" id="import-skip-problems" data-option="skip_problems">
              <span><strong>Leave out the <span data-skip-count>0</span> rows that need a look</strong><br><span class="field__hint">They won't be imported. Go back to fix them, or tick this to import the rest.</span></span>
            </label>

            <label class="choice choice--block" data-incomplete-field hidden>
              <input type="checkbox" id="import-incomplete" data-option="include_incomplete">
              <span><strong>Import the <span data-incomplete-count>0</span> trades with no quantity or price anyway</strong><br><span class="field__hint">We couldn't find those details in your sheet. We'll import everything else we found about these trades and flag them on your Trade log, so you can add what's missing or pair them with other trades. They stay out of your stats until then.</span></span>
            </label>

            <label class="choice choice--block">
              <input type="checkbox" id="import-keep-file" data-option="keep_original_file" checked>
              <span><strong>Keep a copy of the original file</strong><br><span class="field__hint">So rows can be re-read if our importer improves. You can delete it later.</span></span>
            </label>

            <div class="stack">
              <label class="choice choice--block">
                <input type="checkbox" id="import-save-mapping" data-option="save_mapping">
                <span><strong>Remember these column matches</strong><br><span class="field__hint">Next time a sheet like this shows up, we'll pick them for you.</span></span>
              </label>
              <div class="field" data-mapping-name-field hidden>
                <label class="field__label" for="import-mapping-name">Name for this layout</label>
                <input class="input" type="text" id="import-mapping-name" maxlength="60" placeholder="My Webull export" autocomplete="off">
              </div>
            </div>
          </div>

          <button class="btn btn--primary btn--lg btn--block import-send" type="button" data-action="send">
            Import <span data-send-count>0</span> rows
          </button>

          <!-- Questions from the server before anything is saved -->
          <div class="card import-issues stack stack--md" data-issues hidden aria-live="polite"></div>

          <!-- After the send step -->
          <div class="card result" data-result hidden>
            <p class="result__sticker" data-result-sticker>Almost</p>
            <p class="result__text" data-result-text></p>
            <div class="cluster" data-result-actions></div>
          </div>
        </div>
      </div>
    </section>

    <!-- Back and continue -->
    <div class="import-actions" data-actions>
      <button class="btn btn--ghost" type="button" data-action="back" hidden>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M9 2L4 7l5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        Back
      </button>
      <span class="import-actions__note" data-actions-note></span>
      <button class="btn btn--primary btn--lg" type="button" data-action="next" disabled>
        Continue
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M5 2l5 5-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </div>
  </div>
