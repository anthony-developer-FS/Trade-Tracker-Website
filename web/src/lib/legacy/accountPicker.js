// @ts-nocheck
/**
 * Account picker: fills an Account <select> and lets the user add an account
 * from a small dialog. One component for Add Trade, Import and Trades.
 *
 * An account is optional. Trades without one are shown as "Main".
 * Rules (names, limit) live in #lib/trade; data calls are the stubs in #lib/api/accounts.
 */
import { BROKERS, createAccount, listAccounts } from '#lib/api/accounts.ts';
import { validateAccountInput } from '#lib/trade/accounts.ts';
import { FREE_MAX_ACCOUNTS, NO_ACCOUNT_LABEL, isAtLimit, usageText } from '#lib/trade/limits.ts';

var NEW_VALUE = '__new';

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
 * Fills `select` with: "No account (Main)", the user's accounts, "+ Add an account...".
 * Choosing the last one opens the dialog; the new account is selected on success.
 * Returns { refresh }.
 */
export async function initAccountPicker(select, opts) {
  opts = opts || {};
  var accounts = [];
  var previous = select.value || '';

  function render(selectedId) {
    select.innerHTML = '';
    select.appendChild(el('option', { value: '', text: opts.noneLabel || 'No account (' + NO_ACCOUNT_LABEL + ')' }));
    accounts.forEach(function (a) { select.appendChild(el('option', { value: a.id, text: a.name })); });
    var atLimit = isAtLimit(accounts.length, FREE_MAX_ACCOUNTS);
    var add = el('option', { value: NEW_VALUE, text: atLimit ? 'Account limit reached (' + usageText(accounts.length, FREE_MAX_ACCOUNTS, 'accounts') + ')' : '+ Add an account…' });
    if (atLimit) add.disabled = true;
    select.appendChild(add);
    select.value = selectedId || '';
    previous = select.value;
  }

  async function refresh(selectedId) {
    accounts = await listAccounts();
    render(selectedId === undefined ? previous : selectedId);
  }

  select.addEventListener('change', function () {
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
 * Resolves with { accountId } (null = Main), or null if cancelled.
 */
export function chooseAccountDialog(title) {
  return new Promise(function (resolve) {
    var select = el('select', { class: 'select', id: 'choose-account' });
    var cancel = el('button', { class: 'btn btn--ghost', type: 'button', text: 'Cancel' });
    var ok = el('button', { class: 'btn btn--primary', type: 'submit', text: 'Move' });
    var form = el('form', { class: 'dialog__form' }, [
      el('h2', { class: 'dialog__title', id: 'choose-account-title', text: title }),
      field('choose-account', 'Account', select, 'Choose ' + NO_ACCOUNT_LABEL + ' to take them out of any account.'),
      el('div', { class: 'dialog__actions' }, [cancel, ok])
    ]);
    var dialog = el('dialog', { class: 'dialog', 'aria-labelledby': 'choose-account-title' }, [form]);
    document.body.appendChild(dialog);

    var result = null;
    initAccountPicker(select).then(function () { select.focus(); });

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
