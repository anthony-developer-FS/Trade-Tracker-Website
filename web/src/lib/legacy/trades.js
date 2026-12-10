// @ts-nocheck
/**
 * Trades page behaviour. The server does the work: every filter, sort and page is a request to GET /trades
 * (page mode), and the totals strip, market tab counts and "needs details" count come back with it.
 * The state lives in the web address (#lib/trade/log-query.ts), so refresh, back and shared links work.
 * With nothing chosen, no dates and no filters apply, so every trade shows.
 * Sample rows show only until the user has a real trade (#lib/trade/sample-trades.ts).
 */
import { assignTradesToList, getLists } from '#lib/api/lists.ts';
import { bulkDeleteTrades, bulkTagTrades, dismissSampleTrades, listLogPage, pairTrades, previewPair, sampleTradesDismissed, unpairTrade } from '#lib/api/trades.ts';
import { canPairSelection, pairErrorText, previewLines } from '#lib/trade/pairing.ts';
import { logRowView, shouldShowSamples } from '#lib/trade/sample-trades.ts';
import { formatMoney } from '#lib/trade/format.ts';
import { movedMessage } from '#lib/trade/lists.ts';
import { NO_LIST_LABEL } from '#lib/trade/limits.ts';
import {
  DEFAULT_STATE, bulkDeleteText, deletedMessage, hasFilters, logStateToSearch, nextSort, pageCount, pageItems, parseLogState, rangeLabel,
  taggedMessage, toApiQuery
} from '#lib/trade/log-query.ts';
import { chooseListDialog } from '#lib/legacy/listPicker.js';
import { initSetupFilter } from '#lib/legacy/setupPicker.js';

export function initTrades() {
  var tbody = document.querySelector('[data-trade-rows]');
  if (!tbody) return;

  var bulkBar = document.querySelector('[data-bulk-bar]');
  var countBox = document.querySelector('[data-selected-count]');
  var selectAll = document.querySelector('[data-select-all]');
  var form = document.getElementById('trade-filters');
  var searchBox = document.getElementById('filter-search');
  var filter = document.getElementById('filter-list');
  var setupFilter = document.getElementById('filter-setup');
  var statusFilter = document.getElementById('filter-status');
  var fromBox = document.getElementById('filter-from');
  var toBox = document.getElementById('filter-to');
  var pageSizeBox = document.querySelector('[data-page-size]');
  var pageAlert = document.querySelector('[data-page-alert]');

  var lists = [];
  var assignment = {}; // trade id -> list id (absent = no list)
  var state = parseLogState(new URLSearchParams(window.location.search));
  var loadCounter = 0; // so a slow answer to an old request never overwrites a newer one

  function rows() {
    return Array.prototype.slice.call(tbody.querySelectorAll('tr[data-trade-id]'));
  }

  function listName(id) {
    var found = lists.filter(function (a) { return a.id === id; })[0];
    return found ? found.name : null;
  }

  function renderListCells() {
    rows().forEach(function (row) {
      var cell = row.querySelector('[data-field="list"]');
      if (!cell) return;
      var name = listName(assignment[row.dataset.tradeId]);
      cell.innerHTML = '';
      var span = document.createElement('span');
      span.className = name ? 'badge' : 'text-muted';
      span.textContent = name || NO_LIST_LABEL;
      cell.appendChild(span);
    });
  }

  function renderFilter() {
    filter.options[1].textContent = NO_LIST_LABEL;
    while (filter.options.length > 2) filter.remove(2);
    lists.forEach(function (a) {
      var option = document.createElement('option');
      option.value = a.id;
      option.textContent = a.name;
      filter.appendChild(option);
    });
    filter.value = state.listId;
    if (filter.value !== state.listId) filter.value = '';
  }

  /** Puts the state into the form boxes, tabs, sort arrows and page size. */
  function syncControls() {
    searchBox.value = state.q;
    filter.value = state.listId;
    setupFilter.value = state.setupId;
    statusFilter.value = state.status;
    fromBox.value = state.from;
    toBox.value = state.to;
    if (pageSizeBox) pageSizeBox.value = String(state.size);
    document.querySelectorAll('[data-market-tab]').forEach(function (tab) {
      var key = tab.dataset.marketTab === 'all' ? '' : tab.dataset.marketTab;
      if (key === state.market) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
    });
    document.querySelectorAll('[data-sort-th]').forEach(function (th) {
      th.setAttribute('aria-sort', th.dataset.sortTh === state.sort ? (state.dir === 'asc' ? 'ascending' : 'descending') : 'none');
    });
    syncNeedsToggle();
  }

  function readForm() {
    state.q = searchBox.value.trim();
    state.listId = filter.value;
    state.setupId = setupFilter.value;
    state.status = statusFilter.value;
    state.from = fromBox.value;
    state.to = toBox.value;
  }

  /** Writes the state to the address bar (a new history entry, so Back works) and loads it. */
  function go(replace) {
    var search = logStateToSearch(state);
    var url = window.location.pathname + (search ? '?' + search : '');
    if (url !== window.location.pathname + window.location.search) {
      window.history[replace ? 'replaceState' : 'pushState'](null, '', url);
    }
    syncControls();
    return load();
  }

  function selectedIds() {
    return Array.prototype.map.call(
      tbody.querySelectorAll('input[name="trade_ids[]"]:checked'),
      function (box) { return box.value; }
    );
  }

  function updateSelection() {
    var ids = selectedIds();
    if (countBox) countBox.textContent = String(ids.length);
    if (bulkBar) bulkBar.hidden = ids.length === 0;
    var pairButton = document.querySelector('[data-action="pair-trades"]');
    var unpairButton = document.querySelector('[data-action="unpair-trade"]');
    if (pairButton) pairButton.hidden = !canPairSelection(ids);
    if (unpairButton) {
      var only = ids.length === 1 ? tbody.querySelector('tr[data-trade-id="' + ids[0] + '"]') : null;
      unpairButton.hidden = !(only && only.dataset.paired === 'true');
    }
    if (selectAll) {
      var visible = rows();
      selectAll.checked = visible.length > 0 && ids.length === visible.length;
    }
  }

  function say(message, isError) {
    if (!pageAlert) return;
    pageAlert.textContent = message;
    pageAlert.className = 'alert ' + (isError ? 'alert--error' : 'alert--success');
    pageAlert.setAttribute('role', isError ? 'alert' : 'status');
    pageAlert.hidden = false;
  }

  tbody.addEventListener('change', function (event) {
    if (event.target.matches('input[name="trade_ids[]"]')) updateSelection();
  });

  if (selectAll) {
    selectAll.addEventListener('change', function () {
      rows().forEach(function (row) {
        var box = row.querySelector('input[name="trade_ids[]"]');
        if (box) box.checked = selectAll.checked;
      });
      updateSelection();
    });
  }

  /* Filters, tabs, sort and pages: each one changes the state and asks the server again. ---------- */

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    readForm();
    state.page = 1;
    go();
  });
  [filter, setupFilter, statusFilter].forEach(function (select) {
    select.addEventListener('change', function () { readForm(); state.page = 1; go(); });
  });
  document.querySelectorAll('[data-action="clear-filters"]').forEach(function (button) {
    button.addEventListener('click', function () {
      state = Object.assign({}, DEFAULT_STATE, { market: state.market, sort: state.sort, dir: state.dir, size: state.size });
      go();
    });
  });

  document.querySelectorAll('[data-market-tab]').forEach(function (tab) {
    tab.addEventListener('click', function (event) {
      event.preventDefault();
      state.market = tab.dataset.marketTab === 'all' ? '' : tab.dataset.marketTab;
      state.page = 1;
      go();
    });
  });

  document.querySelectorAll('[data-sort]').forEach(function (button) {
    button.addEventListener('click', function () {
      var next = nextSort(state, button.dataset.sort);
      state.sort = next.sort;
      state.dir = next.dir;
      state.page = 1;
      go();
    });
  });

  if (pageSizeBox) {
    pageSizeBox.addEventListener('change', function () {
      state.size = Number(pageSizeBox.value) || 25;
      state.page = 1;
      go();
    });
  }

  var pageList = document.querySelector('[data-page-list]');
  if (pageList) {
    pageList.addEventListener('click', function (event) {
      var link = event.target.closest('[data-page]');
      if (!link) return;
      event.preventDefault();
      if (link.getAttribute('aria-disabled') === 'true') return;
      var target = link.dataset.page;
      state.page = target === 'prev' ? state.page - 1 : target === 'next' ? state.page + 1 : Number(target);
      go();
    });
  }

  window.addEventListener('popstate', function () {
    state = parseLogState(new URLSearchParams(window.location.search));
    syncControls();
    load();
  });

  var moveButton = document.querySelector('[data-action="move-to-list"]');
  if (moveButton) {
    moveButton.addEventListener('click', function () {
      var ids = selectedIds();
      if (!ids.length) return;
      chooseListDialog('Move ' + ids.length + (ids.length === 1 ? ' trade' : ' trades') + ' to a list').then(function (choice) {
        // The dialog may have created a list even if the move was cancelled.
        return getLists().then(function (list) {
          lists = list;
          renderFilter();
          if (!choice) { renderListCells(); return; }
          return assignTradesToList(ids, choice.listId).then(function () {
            // The log may be filtered by list, so ask the server again rather than patch the rows.
            return load().then(function () { say(movedMessage(ids.length, listName(choice.listId))); });
          });
        });
      }).catch(function (error) {
        say((error && error.message) || 'Could not move the trades. Try again.', true);
      });
    });
  }

  /* ---------------------------------------------------------------------------
   * Real trades or samples
   * ------------------------------------------------------------------------- */

  var root = document.querySelector('.trade-log');
  var banner = document.querySelector('[data-sample-banner]');
  var emptyState = document.querySelector('[data-empty-state]');
  var tableScroll = tbody.closest('.table-scroll');
  var template = document.getElementById('trade-row-template');
  // Add trade with ?id= opens a saved trade for editing.
  var addLink = document.querySelector('.trade-log__actions a.btn--primary');
  var editHref = addLink ? addLink.getAttribute('href') : '/app/add-trade';
  var plainMoney = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

  function settle(state) {
    if (root) root.setAttribute('data-log-state', state);
  }

  function showSamples() {
    if (banner) banner.hidden = false;
    settle('samples');
  }

  function setField(scope, name, text) {
    var el = scope.querySelector('[data-field="' + name + '"]');
    if (el) el.textContent = text;
    return el;
  }

  function buildRow(data) {
    var v = logRowView(data);
    var tr = template.content.firstElementChild.cloneNode(true);
    tr.dataset.tradeId = v.id;
    var box = tr.querySelector('input[name="trade_ids[]"]');
    box.value = v.id;
    box.setAttribute('aria-label', 'Select ' + v.symbol + ' trade, ' + v.dateLabel);
    var time = setField(tr, 'date', v.dateLabel);
    time.setAttribute('datetime', v.date);
    var link = setField(tr, 'symbol', v.symbol);
    link.setAttribute('href', editHref + '?id=' + encodeURIComponent(v.id));
    setField(tr, 'market', v.market);
    setField(tr, 'direction', v.direction).classList.add(v.directionClass);
    setField(tr, 'quantity', v.quantity);
    setField(tr, 'avg_entry_price', v.entry);
    setField(tr, 'avg_exit_price', v.exit);
    var pnl = setField(tr, 'net_pnl', v.pnl);
    if (v.pnlClass) pnl.classList.add(v.pnlClass);
    setField(tr, 'r_multiple', v.r);
    setField(tr, 'setup', v.setup);
    var tags = tr.querySelector('[data-field="tags"]');
    if (v.tags.length) {
      v.tags.forEach(function (name) {
        var badge = document.createElement('span');
        badge.className = 'badge';
        badge.textContent = name;
        tags.appendChild(badge);
        tags.appendChild(document.createTextNode(' '));
      });
    } else {
      tags.innerHTML = '<span class="text-muted">\u2014</span>';
    }
    var status = setField(tr, 'status', v.status);
    if (v.open) status.classList.add('badge--primary');
    if (v.incomplete) {
      tr.dataset.incomplete = 'true';
      var flag = setField(tr, 'flag', v.missingLabel);
      flag.hidden = false;
      flag.title = 'Imported without ' + v.missingLabel.replace('Needs ', '') + '. Open the trade to add it, or pair it with other trades.';
    }
    if (v.paired) tr.dataset.paired = 'true';
    return tr;
  }

  function setTotal(name, text, klass) {
    var dd = document.querySelector('[data-total="' + name + '"]');
    if (!dd) return;
    dd.textContent = text;
    dd.className = klass || '';
  }

  function renderPagination(total) {
    var pages = pageCount(total, state.size);
    var range = rangeLabel(total, state.page, state.size);
    var summary = document.querySelector('[data-page-summary]');
    if (summary) {
      summary.innerHTML = total
        ? 'Showing <strong>' + range.first + '\u2013' + range.last + '</strong> of <strong>' + total + '</strong> ' + (total === 1 ? 'trade' : 'trades')
        : '';
    }
    var chevronPrev = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10 3L5 8l5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var chevronNext = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 3l5 5-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var html = '<li><a class="pagination__page" href="#" data-page="prev" aria-label="Previous page"' + (state.page <= 1 ? ' aria-disabled="true"' : '') + '>' + chevronPrev + '</a></li>';
    pageItems(state.page, pages).forEach(function (item) {
      html += item === null
        ? '<li><span class="pagination__page" aria-hidden="true">\u2026</span></li>'
        : '<li><a class="pagination__page" href="#" data-page="' + item + '"' + (item === state.page ? ' aria-current="page"' : '') + '>' + item + '</a></li>';
    });
    html += '<li><a class="pagination__page" href="#" data-page="next" aria-label="Next page"' + (state.page >= pages ? ' aria-disabled="true"' : '') + '>' + chevronNext + '</a></li>';
    pageList.innerHTML = html;
    var nav = document.querySelector('[data-pagination]');
    if (nav) nav.hidden = total === 0;
  }

  function showReal(page) {
    if (banner) banner.hidden = true;
    tbody.innerHTML = '';
    assignment = {};
    var list = page.trades;
    list.forEach(function (data) {
      tbody.appendChild(buildRow(data));
      if (data.list_id) assignment[data.id] = data.list_id;
    });

    var t = page.totals;
    setTotal('trade-count', String(t.count));
    setTotal('net-pnl', formatMoney(t.net_pnl), t.net_pnl > 0 ? 'text-gain' : t.net_pnl < 0 ? 'text-loss' : '');
    setTotal('win-rate', t.win_rate === null ? '\u2014' : (t.win_rate * 100).toFixed(1) + '%');
    setTotal('profit-factor', t.profit_factor === null ? '\u2014' : t.profit_factor.toFixed(2));
    setTotal('fees', plainMoney.format(t.fees));

    var counts = page.market_counts || {};
    var all = Object.keys(counts).reduce(function (sum, key) { return sum + (counts[key] || 0); }, 0);
    document.querySelectorAll('[data-market-tab]').forEach(function (tab) {
      var count = tab.querySelector('[data-market-count]');
      var key = tab.dataset.marketTab;
      if (count) count.textContent = String(key === 'all' ? all : counts[key] || 0);
    });

    renderPagination(page.total);
    var size = document.querySelector('.pagination__size');
    if (size) size.hidden = page.total === 0;

    if (tableScroll) tableScroll.hidden = list.length === 0;
    if (emptyState) {
      emptyState.hidden = list.length !== 0;
      var filtered = hasFilters(state);
      emptyState.querySelector('.empty-state__title').textContent = filtered ? 'No results' : 'No trades yet';
      emptyState.querySelector('.empty-state__text').textContent = filtered
        ? 'No trades match these filters. Clear them to see all of your trades.'
        : 'Import a file from your broker or add your first trade by hand. Your stats fill in as soon as you do.';
      emptyState.querySelector('[data-empty-actions]').hidden = filtered;
      emptyState.querySelector('[data-empty-clear]').hidden = !filtered;
    }

    var needs = page.incomplete_count || 0;
    var needsBar = document.querySelector('[data-needs-bar]');
    if (needsBar) {
      needsBar.hidden = needs === 0 && !state.needsOnly;
      document.querySelector('[data-needs-count]').textContent = String(needs);
      document.querySelector('[data-needs-label]').textContent = needs === 1 ? 'trade needs details.' : 'trades need details.';
    }
    syncNeedsToggle();

    renderListCells();
    updateSelection();
    settle('real');
  }

  function syncNeedsToggle() {
    var toggle = document.querySelector('[data-action="toggle-needs"]');
    if (!toggle) return;
    toggle.setAttribute('aria-pressed', state.needsOnly ? 'true' : 'false');
    toggle.textContent = state.needsOnly ? 'Show all trades' : 'Show only these';
  }

  var needsToggle = document.querySelector('[data-action="toggle-needs"]');
  if (needsToggle) {
    needsToggle.addEventListener('click', function () {
      state.needsOnly = !state.needsOnly;
      state.page = 1;
      go();
    });
  }

  /** Asks the server for the page the state describes, then draws it. */
  function load() {
    var mine = ++loadCounter;
    root.setAttribute('aria-busy', 'true');
    return listLogPage(toApiQuery(state)).then(function (page) {
      if (mine !== loadCounter) return;
      root.removeAttribute('aria-busy');
      // No backend configured (local design work): keep the samples.
      if (page === null) { showSamples(); return; }
      // A page past the end (for example after deleting the last rows): go to the last real page.
      var pages = pageCount(page.total, state.size);
      if (page.total > 0 && state.page > pages) { state.page = pages; return go(true); }
      if (page.total === 0 && !hasFilters(state)) {
        return sampleTradesDismissed().then(function (dismissed) {
          if (mine !== loadCounter) return;
          if (shouldShowSamples({ realTradeCount: 0, dismissed: dismissed })) showSamples(); else showReal(page);
        }, function () {
          // Can't tell: never risk showing samples to someone who has cleared them.
          if (mine === loadCounter) showReal(page);
        });
      }
      showReal(page);
    }).catch(function (error) {
      if (mine !== loadCounter) return;
      root.removeAttribute('aria-busy');
      tbody.innerHTML = '';
      if (tableScroll) tableScroll.hidden = true;
      settle('error');
      say((error && error.message) || 'Could not load your trades. Refresh to try again.', true);
    });
  }

  /* Bulk actions: Add tag and Delete ------------------------------------------ */

  // A small modal asking for one line of text. Resolves with the text, or null when cancelled.
  function textDialog(title, label, confirmText) {
    return new Promise(function (resolve) {
      var dialog = document.createElement('dialog');
      dialog.className = 'dialog';
      dialog.setAttribute('aria-labelledby', 'trade-text-title');
      var f = document.createElement('form');
      f.className = 'dialog__form';
      f.method = 'dialog';
      var h = document.createElement('h2');
      h.className = 'dialog__title';
      h.id = 'trade-text-title';
      h.textContent = title;
      var wrap = document.createElement('div');
      wrap.className = 'field';
      var lab = document.createElement('label');
      lab.className = 'field__label';
      lab.htmlFor = 'trade-text-input';
      lab.textContent = label;
      var input = document.createElement('input');
      input.className = 'input';
      input.id = 'trade-text-input';
      input.type = 'text';
      input.maxLength = 40;
      input.autocomplete = 'off';
      wrap.appendChild(lab);
      wrap.appendChild(input);
      var actions = document.createElement('div');
      actions.className = 'dialog__actions';
      var cancel = document.createElement('button');
      cancel.className = 'btn btn--ghost';
      cancel.type = 'button';
      cancel.textContent = 'Cancel';
      var ok = document.createElement('button');
      ok.className = 'btn btn--primary';
      ok.type = 'submit';
      ok.textContent = confirmText;
      ok.disabled = true;
      actions.appendChild(cancel);
      actions.appendChild(ok);
      f.appendChild(h);
      f.appendChild(wrap);
      f.appendChild(actions);
      dialog.appendChild(f);
      document.body.appendChild(dialog);
      var result = null;
      input.addEventListener('input', function () { ok.disabled = input.value.trim() === ''; });
      cancel.addEventListener('click', function () { dialog.close(); });
      f.addEventListener('submit', function (event) {
        event.preventDefault();
        if (input.value.trim() === '') return;
        result = input.value.trim();
        dialog.close();
      });
      dialog.addEventListener('close', function () { dialog.remove(); resolve(result); });
      dialog.showModal();
      input.focus();
    });
  }

  var tagButton = document.querySelector('[data-action="add-tag"]');
  if (tagButton) {
    tagButton.addEventListener('click', function () {
      var ids = selectedIds();
      if (!ids.length) return;
      textDialog('Add a tag to ' + ids.length + (ids.length === 1 ? ' trade' : ' trades'), 'Tag', 'Add tag').then(function (tag) {
        if (!tag) return;
        return bulkTagTrades(ids, tag).then(function () {
          return load().then(function () { say(taggedMessage(ids.length, tag)); });
        });
      }).catch(function (error) {
        say((error && error.message) || 'Could not add the tag. Try again.', true);
      });
    });
  }

  var deleteButton = document.querySelector('[data-action="delete-trades"]');
  if (deleteButton) {
    deleteButton.addEventListener('click', function () {
      var ids = selectedIds();
      if (!ids.length) return;
      var text = bulkDeleteText(ids.length);
      confirmDialog(text.title, text.lines, 'Delete').then(function (yes) {
        if (!yes) return;
        return bulkDeleteTrades(ids).then(function (result) {
          return load().then(function () { say(deletedMessage(result.deleted)); });
        });
      }).catch(function (error) {
        say((error && error.message) || 'Could not delete the trades. Try again.', true);
      });
    });
  }

/* Pair and unpair ---------------------------------------------------------- */

  function dialogEl(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    if (text) node.textContent = text;
    return node;
  }

  // A small modal: title, body lines, and two buttons. Resolves true when the user confirms.
  function confirmDialog(title, lines, confirmText, options) {
    return new Promise(function (resolve) {
      var form = dialogEl('form', { class: 'dialog__form', method: 'dialog' });
      form.appendChild(dialogEl('h2', { class: 'dialog__title', id: 'trade-dialog-title' }, title));
      var list = dialogEl('ul', { class: 'pair-preview' });
      lines.forEach(function (line, index) {
        var li = dialogEl('li', { class: index > 1 && options && options.warnExtra ? 'pair-preview__line--open' : '' }, line);
        list.appendChild(li);
      });
      form.appendChild(list);
      var actions = dialogEl('div', { class: 'dialog__actions' });
      var cancel = dialogEl('button', { class: 'btn btn--ghost', type: 'button' }, 'Cancel');
      var confirm = dialogEl('button', { class: 'btn btn--primary', type: 'submit' }, confirmText || 'OK');
      if (options && options.disableConfirm) confirm.disabled = true;
      actions.appendChild(cancel);
      actions.appendChild(confirm);
      form.appendChild(actions);
      var dialog = dialogEl('dialog', { class: 'dialog', 'aria-labelledby': 'trade-dialog-title' });
      dialog.appendChild(form);
      document.body.appendChild(dialog);
      var result = false;
      cancel.addEventListener('click', function () { dialog.close(); });
      form.addEventListener('submit', function (event) { event.preventDefault(); result = true; dialog.close(); });
      dialog.addEventListener('close', function () { dialog.remove(); resolve(result); });
      dialog.showModal();
      cancel.focus();
    });
  }

  function reloadTrades() {
    return load();
  }

  function failMessage(error) {
    say(pairErrorText((error && error.code) || '', (error && error.message) || 'Something went wrong. Try again.'), true);
  }

  var pairButton = document.querySelector('[data-action="pair-trades"]');
  if (pairButton) {
    pairButton.addEventListener('click', function () {
      var ids = selectedIds();
      if (!canPairSelection(ids)) return;
      pairButton.disabled = true;
      previewPair(ids).then(function (preview) {
        var view = previewLines(preview);
        return confirmDialog('Pair ' + ids.length + ' trades', view.lines, 'Pair trades', { disableConfirm: !view.canPair, warnExtra: !view.balanced }).then(function (yes) {
          if (!yes || !view.canPair) return;
          return pairTrades(ids).then(function (result) {
            return reloadTrades().then(function () {
              say(result.remainder_trade_id ? 'Paired. The leftover quantity stays open as its own trade.' : 'Paired into one closed trade.');
            });
          });
        });
      }).catch(failMessage).then(function () { pairButton.disabled = false; });
    });
  }

  var unpairButton = document.querySelector('[data-action="unpair-trade"]');
  if (unpairButton) {
    unpairButton.addEventListener('click', function () {
      var ids = selectedIds();
      if (ids.length !== 1) return;
      confirmDialog('Unpair this trade?', ['The original trades come back as they were. Changes you made to the joined trade after pairing are not kept.'], 'Unpair').then(function (yes) {
        if (!yes) return;
        return unpairTrade(ids[0]).then(function (result) {
          return reloadTrades().then(function () { say('Unpaired. ' + result.trade_ids.length + ' trades are back.'); });
        });
      }).catch(failMessage);
    });
  }

  var clearButton = document.querySelector('[data-action="clear-samples"]');
  if (clearButton) {
    clearButton.addEventListener('click', function () {
      clearButton.disabled = true;
      dismissSampleTrades().then(function () {
        state = Object.assign({}, DEFAULT_STATE); go(true);
      }, function (error) {
        clearButton.disabled = false;
        say((error && error.message) || 'Could not clear the samples. Try again.', true);
      });
    });
  }

  // Fill the list and setup filters first, so a shared link's choices show, then ask for the first page.
  Promise.all([
    getLists().catch(function () { return []; }),
    initSetupFilter(setupFilter)
  ]).then(function (results) {
    lists = results[0];
    renderFilter();
    syncControls();
    return load();
  });
}
