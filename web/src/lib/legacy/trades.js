// @ts-nocheck
/**
 * Trades page behaviour: real trades from GET /trades (or the sample rows for a brand-new
 * user), account column, account filter, row selection and "Move to account".
 * Sample rows show only until the user has a real trade (#lib/trade/sample-trades.ts).
 */
import { assignTradesToAccount, listAccounts } from '#lib/api/accounts.ts';
import { dismissSampleTrades, listAllTrades, pairTrades, previewPair, sampleTradesDismissed, unpairTrade } from '#lib/api/trades.ts';
import { canPairSelection, pairErrorText, previewLines } from '#lib/trade/pairing.ts';
import { logRowView, logTotals, marketCounts, shouldShowSamples } from '#lib/trade/sample-trades.ts';
import { formatMoney } from '#lib/trade/format.ts';
import { movedMessage } from '#lib/trade/accounts.ts';
import { NO_ACCOUNT_LABEL } from '#lib/trade/limits.ts';
import { chooseAccountDialog } from '#lib/legacy/accountPicker.js';

export function initTrades() {
  var tbody = document.querySelector('[data-trade-rows]');
  if (!tbody) return;

  var bulkBar = document.querySelector('[data-bulk-bar]');
  var countBox = document.querySelector('[data-selected-count]');
  var selectAll = document.querySelector('[data-select-all]');
  var filter = document.getElementById('filter-account');
  var pageAlert = document.querySelector('[data-page-alert]');

  var accounts = [];
  var assignment = {}; // trade id -> account id (absent = no account)
  var needsOnly = false; // the "Show only these" toggle for trades that need details

  function rows() {
    return Array.prototype.slice.call(tbody.querySelectorAll('tr[data-trade-id]'));
  }

  function accountName(id) {
    var found = accounts.filter(function (a) { return a.id === id; })[0];
    return found ? found.name : null;
  }

  function renderAccountCells() {
    rows().forEach(function (row) {
      var cell = row.querySelector('[data-field="account"]');
      if (!cell) return;
      var name = accountName(assignment[row.dataset.tradeId]);
      cell.innerHTML = '';
      var span = document.createElement('span');
      span.className = name ? 'badge' : 'text-muted';
      span.textContent = name || NO_ACCOUNT_LABEL;
      cell.appendChild(span);
    });
  }

  function renderFilter() {
    var current = filter.value;
    filter.options[1].textContent = NO_ACCOUNT_LABEL;
    while (filter.options.length > 2) filter.remove(2);
    accounts.forEach(function (a) {
      var option = document.createElement('option');
      option.value = a.id;
      option.textContent = a.name;
      filter.appendChild(option);
    });
    filter.value = current && Array.prototype.some.call(filter.options, function (o) { return o.value === current; }) ? current : '';
  }

  function applyFilter() {
    var chosen = filter.value;
    rows().forEach(function (row) {
      var id = assignment[row.dataset.tradeId] || null;
      row.hidden = chosen === '__none' ? id !== null : chosen !== '' ? id !== chosen : false;
      if (needsOnly && row.dataset.incomplete !== 'true') row.hidden = true;
      if (row.hidden) {
        var box = row.querySelector('input[name="trade_ids[]"]');
        if (box) box.checked = false;
      }
    });
    updateSelection();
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
      var visible = rows().filter(function (r) { return !r.hidden; });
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
        if (box) box.checked = selectAll.checked && !row.hidden;
      });
      updateSelection();
    });
  }

  filter.addEventListener('change', applyFilter);
  // The form's Clear button resets the select without a change event.
  if (filter.form) filter.form.addEventListener('reset', function () { setTimeout(applyFilter); });

  var moveButton = document.querySelector('[data-action="move-to-account"]');
  if (moveButton) {
    moveButton.addEventListener('click', function () {
      var ids = selectedIds();
      if (!ids.length) return;
      chooseAccountDialog('Move ' + ids.length + (ids.length === 1 ? ' trade' : ' trades') + ' to an account').then(function (choice) {
        // The dialog may have created an account even if the move was cancelled.
        return listAccounts().then(function (list) {
          accounts = list;
          renderFilter();
          if (!choice) { renderAccountCells(); return; }
          return assignTradesToAccount(ids, choice.accountId).then(function () {
            ids.forEach(function (id) {
              if (choice.accountId) assignment[id] = choice.accountId; else delete assignment[id];
            });
            renderAccountCells();
            applyFilter();
            say(movedMessage(ids.length, accountName(choice.accountId)));
          });
        });
      }).catch(function (error) {
        say((error && error.message) || 'Could not move the trades. Try again.', true);
      });
    });
  }

  listAccounts().then(function (list) {
    accounts = list;
    renderFilter();
    renderAccountCells();
    updateSelection();
  });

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

  function showReal(list) {
    if (banner) banner.hidden = true;
    tbody.innerHTML = '';
    assignment = {};
    list.forEach(function (data) {
      tbody.appendChild(buildRow(data));
      if (data.broker_account_id) assignment[data.id] = data.broker_account_id;
    });

    var t = logTotals(list);
    setTotal('trade-count', String(t.count));
    setTotal('net-pnl', formatMoney(t.netPnl), t.netPnl > 0 ? 'text-gain' : t.netPnl < 0 ? 'text-loss' : '');
    setTotal('win-rate', t.winRate === null ? '\u2014' : (t.winRate * 100).toFixed(1) + '%');
    setTotal('profit-factor', t.profitFactor === null ? '\u2014' : t.profitFactor.toFixed(2));
    setTotal('fees', plainMoney.format(t.fees));

    var counts = marketCounts(list);
    document.querySelectorAll('[data-market-tab]').forEach(function (tab) {
      var count = tab.querySelector('[data-market-count]');
      if (count) count.textContent = String(counts[tab.dataset.marketTab] || 0);
    });

    var summary = document.querySelector('[data-page-summary]');
    if (summary) summary.innerHTML = list.length ? 'Showing all <strong>' + list.length + '</strong> ' + (list.length === 1 ? 'trade' : 'trades') : '';
    var pageList = document.querySelector('[data-page-list]');
    if (pageList) pageList.hidden = true;
    var size = document.querySelector('.pagination__size');
    if (size) size.hidden = true;

    if (tableScroll) tableScroll.hidden = list.length === 0;
    if (emptyState) emptyState.hidden = list.length !== 0;

    var needs = list.filter(function (row) { return row.incomplete === true; }).length;
    var needsBar = document.querySelector('[data-needs-bar]');
    if (needsBar) {
      needsBar.hidden = needs === 0;
      document.querySelector('[data-needs-count]').textContent = String(needs);
      document.querySelector('[data-needs-label]').textContent = needs === 1 ? 'trade needs details.' : 'trades need details.';
    }
    if (!needs) needsOnly = false;
    syncNeedsToggle();

    renderAccountCells();
    applyFilter();
    settle('real');
  }

  function syncNeedsToggle() {
    var toggle = document.querySelector('[data-action="toggle-needs"]');
    if (!toggle) return;
    toggle.setAttribute('aria-pressed', needsOnly ? 'true' : 'false');
    toggle.textContent = needsOnly ? 'Show all trades' : 'Show only these';
  }

  var needsToggle = document.querySelector('[data-action="toggle-needs"]');
  if (needsToggle) {
    needsToggle.addEventListener('click', function () {
      needsOnly = !needsOnly;
      syncNeedsToggle();
      applyFilter();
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
    return listAllTrades().then(function (list) { if (list) showReal(list); });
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
        showReal([]);
      }, function (error) {
        clearButton.disabled = false;
        say((error && error.message) || 'Could not clear the samples. Try again.', true);
      });
    });
  }

  // Whether the samples are gone is stored per user on the server: the first trade sets it, and so does
  // Clear samples. It never resets, so it holds in every browser and after every trade is deleted.
  listAllTrades().then(function (list) {
    // No backend configured (local design work): keep the samples.
    if (list === null) { showSamples(); return; }
    if (list.length) { showReal(list); return; }
    return sampleTradesDismissed().then(function (dismissed) {
      if (shouldShowSamples({ realTradeCount: 0, dismissed: dismissed })) showSamples();
      else showReal([]);
    }, function () {
      // Can't tell: never risk showing samples to someone who has cleared them.
      showReal([]);
    });
  }).catch(function (error) {
    tbody.innerHTML = '';
    if (tableScroll) tableScroll.hidden = true;
    settle('error');
    say((error && error.message) || 'Could not load your trades. Refresh to try again.', true);
  });
}
