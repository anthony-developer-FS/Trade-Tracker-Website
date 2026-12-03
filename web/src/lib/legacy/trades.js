// @ts-nocheck
/**
 * Trades page behaviour: account column, account filter, row selection and
 * "Move to account". The rows are still sample markup; real rows arrive with the
 * backend hand-off, so account assignments live in memory for this page visit.
 */
import { assignTradesToAccount, listAccounts } from '#lib/api/accounts.ts';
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
  var assignment = {}; // trade id -> account id (absent = Main)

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
    filter.options[1].textContent = NO_ACCOUNT_LABEL + ' (no account)';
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
}
