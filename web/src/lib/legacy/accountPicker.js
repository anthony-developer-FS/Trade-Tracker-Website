// @ts-nocheck
/**
 * Account picker: fills an Account <select> and lets the user add an account
 * from a small dialog. One component for Add Trade, Import and Trades.
 *
 * An account is optional: it is a tag on a trade, and every trade is always in
 * "All accounts". Trades without one are shown as "No account".
 * Rules (names) live in #lib/trade; data calls are in #lib/api/accounts (GET /usage gives the limit).
 */
import { BROKERS, createAccount, deleteAccount, getUsage, listAccounts } from '#lib/api/accounts.ts';
import { validateAccountInput } from '#lib/trade/accounts.ts';
import { NO_ACCOUNT_LABEL, meterFull, meterText } from '#lib/trade/limits.ts';

var NEW_VALUE = '__new';
var MANAGE_VALUE = '__manage';

function el(tag, attrs, children) {
  var node = document.createElement(tag);
  Object.keys(attrs || {}).forEach(function (key) {
    if (key === 'text') node.textContent = attrs[key];
    else if (key === 'class') node.className = attrs[key];
    else node.setAttribute(key, attrs[key]);
  });
  (children || []).forEach(function (child) { node.appendChild(child); });
  return node;
}

function field(id, label, control, hint) {
  var kids = [el('label', { class: 'field__label', for: id, text: label }), control];
  if (hint) kids.push(el('span', { class: 'field__hint', text: hint }));
  kids.push(el('span', { class: 'field__error', id: id + '-error', hidden: '' }));
  return el('div', { class: 'field' }, kids);
}

/**
 * Opens the "Add an account" dialog. Resolves with the new Account, or null if cancelled.
 * `existing` is the current account list (for the unique-name rule).
 */
export function openAccountDialog(existing) {
  return new Promise(function (resolve) {
    var name = el('input', { class: 'input', type: 'text', id: 'new-account-name', maxlength: '80', autocomplete: 'off', placeholder: 'Swing trades, Schwab IRA, ...' });
    var broker = el('select', { class: 'select', id: 'new-account-broker' },
      [el('option', { value: '', text: 'Pick a broker' })].concat(
        BROKERS.map(function (b) { return el('option', { value: b.id, text: b.name }); })));
    var last4 = el('input', { class: 'input input--mono', type: 'text', id: 'new-account-last4', maxlength: '8', autocomplete: 'off', placeholder: '1234' });
    var paper = el('input', { type: 'checkbox', id: 'new-account-paper' });
    var paperRow = el('label', { class: 'choice', for: 'new-account-paper' }, [paper, el('span', { text: 'Paper trading account' })]);
    var alertBox = el('div', { class: 'alert alert--error', role: 'alert', hidden: '' });
    var cancel = el('button', { class: 'btn btn--ghost', type: 'button', text: 'Cancel' });
    var save = el('button', { class: 'btn btn--primary', type: 'submit', text: 'Add account' });

    var form = el('form', { class: 'dialog__form', novalidate: '' }, [
      el('h2', { class: 'dialog__title', id: 'new-account-title', text: 'Add an account' }),
      el('p', { class: 'field__hint', text: 'A name for a broker account or a strategy, so you can compare them. Optional for every trade.' }),
      alertBox,
      field('new-account-name', 'Name', name),
      field('new-account-broker', 'Broker', broker),
      field('new-account-last4', 'Last 4 of the account number (optional)', last4, 'Never the full number.'),
      paperRow,
      el('div', { class: 'dialog__actions' }, [cancel, save])
    ]);
    var dialog = el('dialog', { class: 'dialog', 'aria-labelledby': 'new-account-title' }, [form]);
    document.body.appendChild(dialog);

    var result = null;
    function close(value) { result = value; if (dialog.open) dialog.close(); }

    function showErrors(errors) {
      ['name', 'broker', 'last4'].forEach(function (key) {
        var input = { name: name, broker: broker, last4: last4 }[key];
        var errKey = key === 'broker' ? 'broker_id' : key === 'last4' ? 'account_last4' : 'name';
        var box = document.getElementById('new-account-' + key + '-error');
        box.textContent = errors[errKey] || '';
        box.hidden = !errors[errKey];
        if (errors[errKey]) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      alertBox.hidden = true;
      var input = { name: name.value, broker_id: broker.value, account_last4: last4.value, is_paper: paper.checked };
      var check = validateAccountInput(input, existing);
      showErrors(check.ok ? {} : check.errors);
      if (!check.ok) { var first = form.querySelector('[aria-invalid="true"]'); if (first) first.focus(); return; }
      save.disabled = true;
      cancel.disabled = true;
      createAccount(input).then(close, function (error) {
        // invalid_payload names the fields; conflict is a duplicate name.
        if (error && error.fields) showErrors(error.fields);
        else if (error && error.code === 'conflict') showErrors({ name: error.message });
        alertBox.textContent = error && error.message ? error.message : 'Could not add the account. Try again.';
        alertBox.hidden = false;
        save.disabled = false;
        cancel.disabled = false;
      });
    });
    cancel.addEventListener('click', function () { close(null); });
    // Escape: ignored while the account is being created, so it cannot be lost.
    dialog.addEventListener('cancel', function (event) {
      if (save.disabled) event.preventDefault(); else result = null;
    });
    dialog.addEventListener('close', function () { dialog.remove(); resolve(result); });

    dialog.showModal();
    name.focus();
  });
}

/**
 * Fills `select` with: "No account", the user's accounts, "+ Add an account...", "Manage accounts...".
 * Choosing the last one opens the dialog; the new account is selected on success.
 * Returns { refresh }.
 */
export async function initAccountPicker(select, opts) {
  opts = opts || {};
  var accounts = [];
  var meter = null; // accounts meter from GET /usage; null until loaded or if it fails
  var previous = select.value || '';

  function render(selectedId) {
    select.innerHTML = '';
    select.appendChild(el('option', { value: '', text: opts.noneLabel || NO_ACCOUNT_LABEL }));
    accounts.forEach(function (a) { select.appendChild(el('option', { value: a.id, text: a.name })); });
    var current = meter ? { used: accounts.length, limit: meter.limit } : null;
    var atLimit = current && meterFull(current);
    var add = el('option', { value: NEW_VALUE, text: atLimit ? 'Account limit reached (' + meterText(current, 'accounts') + ')' : '+ Add an account…' });
    if (atLimit) add.disabled = true;
    select.appendChild(add);
    if (accounts.length && !opts.noManage) select.appendChild(el('option', { value: MANAGE_VALUE, text: 'Manage accounts…' }));
    select.value = selectedId || '';
    previous = select.value;
  }

  async function refresh(selectedId) {
    var loaded = await Promise.all([listAccounts(), getUsage().catch(function () { return null; })]);
    accounts = loaded[0];
    meter = loaded[1] ? loaded[1].accounts : null;
    render(selectedId === undefined ? previous : selectedId);
  }

  select.addEventListener('change', function () {
    if (select.value === MANAGE_VALUE) {
      select.value = previous;
      manageAccountsDialog(accounts).then(function (deletedIds) {
        if (!deletedIds.length) { select.focus(); return; }
        var keep = deletedIds.indexOf(previous) === -1 ? previous : '';
        refresh(keep).then(function () {
          select.focus();
          if (keep !== previous && opts.onChange) opts.onChange(null);
          if (opts.onAccountsDeleted) opts.onAccountsDeleted(deletedIds);
        });
      });
      return;
    }
    if (select.value !== NEW_VALUE) {
      previous = select.value;
      if (opts.onChange) opts.onChange(select.value || null);
      return;
    }
    select.value = previous;
    openAccountDialog(accounts).then(function (created) {
      if (!created) { select.focus(); return; }
      accounts = accounts.concat(created);
      render(created.id);
      select.focus();
      if (opts.onChange) opts.onChange(created.id);
    });
  });

  await refresh('');
  return { refresh: refresh };
}

/**
 * A small dialog that asks which account to use (used by "Move to account").
 * Resolves with { accountId } (null = no account), or null if cancelled.
 */
export function chooseAccountDialog(title) {
  return new Promise(function (resolve) {
    var select = el('select', { class: 'select', id: 'choose-account' });
    var cancel = el('button', { class: 'btn btn--ghost', type: 'button', text: 'Cancel' });
    var ok = el('button', { class: 'btn btn--primary', type: 'submit', text: 'Move' });
    var form = el('form', { class: 'dialog__form' }, [
      el('h2', { class: 'dialog__title', id: 'choose-account-title', text: title }),
      field('choose-account', 'Account', select, 'Choose ' + NO_ACCOUNT_LABEL + ' to take them out of any account. They stay in All accounts.'),
      el('div', { class: 'dialog__actions' }, [cancel, ok])
    ]);
    var dialog = el('dialog', { class: 'dialog', 'aria-labelledby': 'choose-account-title' }, [form]);
    document.body.appendChild(dialog);

    var result = null;
    initAccountPicker(select, { noManage: true }).then(function () { select.focus(); });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      result = { accountId: select.value || null };
      dialog.close();
    });
    cancel.addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('close', function () { dialog.remove(); resolve(result); });
    dialog.showModal();
  });
}

/**
 * Lists the user's accounts with a Delete button each. Deleting asks first and
 * says what happens: the trades stay (in All accounts, with no account); only
 * the account's own grouping and stats go. No archiving.
 * Resolves with the ids that were deleted.
 */
export function manageAccountsDialog(accounts) {
  return new Promise(function (resolve) {
    var deleted = [];
    var list = el('ul', { class: 'account-list' });
    var status = el('p', { class: 'alert alert--success', role: 'status', hidden: '' });
    var alertBox = el('div', { class: 'alert alert--error', role: 'alert', hidden: '' });
    var done = el('button', { class: 'btn btn--primary', type: 'button', text: 'Done' });
    var form = el('div', { class: 'dialog__form' }, [
      el('h2', { class: 'dialog__title', id: 'manage-accounts-title', text: 'Manage accounts' }),
      el('p', { class: 'field__hint', text: 'Accounts are labels on your trades. Every trade is always in All accounts.' }),
      status, alertBox, list,
      el('div', { class: 'dialog__actions' }, [done])
    ]);
    var dialog = el('dialog', { class: 'dialog', 'aria-labelledby': 'manage-accounts-title' }, [form]);
    document.body.appendChild(dialog);

    function row(account) {
      var remove = el('button', { class: 'btn btn--ghost btn--danger', type: 'button', text: 'Delete' });
      var label = el('span', { class: 'account-list__name', text: account.name + (account.account_last4 ? ' ··' + account.account_last4 : '') });
      var item = el('li', { class: 'account-list__item' }, [label, remove]);
      remove.addEventListener('click', function () { confirmDelete(account, item, remove); });
      return item;
    }

    function confirmDelete(account, item, remove) {
      var warn = el('div', { class: 'account-list__confirm', role: 'group', 'aria-label': 'Delete ' + account.name }, [
        el('p', { text: 'Delete “' + account.name + '”? Its trades stay in All accounts and show as ' + NO_ACCOUNT_LABEL +
          '. You will lose this account’s separate performance and stats. This cannot be undone.' })
      ]);
      var yes = el('button', { class: 'btn btn--danger', type: 'button', text: 'Delete account' });
      var no = el('button', { class: 'btn btn--ghost', type: 'button', text: 'Keep it' });
      warn.appendChild(el('div', { class: 'dialog__actions' }, [no, yes]));
      remove.hidden = true;
      item.appendChild(warn);
      no.focus();
      no.addEventListener('click', function () { warn.remove(); remove.hidden = false; remove.focus(); });
      yes.addEventListener('click', function () {
        yes.disabled = true; no.disabled = true; alertBox.hidden = true;
        deleteAccount(account.id).then(function (r) {
          deleted.push(account.id);
          item.remove();
          var n = r.tradesUnlinked;
          status.textContent = '“' + account.name + '” deleted. ' + (n === 1 ? '1 trade is' : n + ' trades are') + ' now under ' + NO_ACCOUNT_LABEL + ', still in All accounts.';
          status.hidden = false;
          done.focus();
        }, function (error) {
          alertBox.textContent = (error && error.message) || 'Could not delete the account. Try again.';
          alertBox.hidden = false;
          yes.disabled = false; no.disabled = false;
        });
      });
    }

    accounts.forEach(function (a) { list.appendChild(row(a)); });
    done.addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('close', function () { dialog.remove(); resolve(deleted); });
    dialog.showModal();
    done.focus();
  });
}
