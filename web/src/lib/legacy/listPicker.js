// @ts-nocheck
/**
 * List picker: fills a List <select> and lets the user add a list
 * from a small dialog. One component for Add Trade, Import and Trades.
 *
 * A list is optional: it is a tag on a trade, and every trade is always in
 * "All trades". Trades without one are shown as "No list".
 * Rules (names) live in #lib/trade; data calls are in #lib/api/lists (GET /usage gives the limit).
 */
import { BROKERS, createList, deleteList, getUsage, getLists } from '#lib/api/lists.ts';
import { validateListInput } from '#lib/trade/lists.ts';
import { NO_LIST_LABEL, meterFull, meterText } from '#lib/trade/limits.ts';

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
 * Opens the "Add a list" dialog. Resolves with the new List, or null if cancelled.
 * `existing` is the current lists (for the unique-name rule).
 */
export function openListDialog(existing) {
  return new Promise(function (resolve) {
    var name = el('input', { class: 'input', type: 'text', id: 'new-list-name', maxlength: '80', autocomplete: 'off', placeholder: 'Breakouts, Schwab IRA, ...' });
    var broker = el('select', { class: 'select', id: 'new-list-broker' },
      [el('option', { value: '', text: 'Pick a broker' })].concat(
        BROKERS.map(function (b) { return el('option', { value: b.id, text: b.name }); })));
    var last4 = el('input', { class: 'input input--mono', type: 'text', id: 'new-list-last4', maxlength: '8', autocomplete: 'off', placeholder: '1234' });
    var paper = el('input', { type: 'checkbox', id: 'new-list-paper' });
    var paperRow = el('label', { class: 'choice', for: 'new-list-paper' }, [paper, el('span', { text: 'Paper trading account' })]);
    var alertBox = el('div', { class: 'alert alert--error', role: 'alert', hidden: '' });
    var cancel = el('button', { class: 'btn btn--ghost', type: 'button', text: 'Cancel' });
    var save = el('button', { class: 'btn btn--primary', type: 'submit', text: 'Add list' });

    var form = el('form', { class: 'dialog__form', novalidate: '' }, [
      el('h2', { class: 'dialog__title', id: 'new-list-title', text: 'Add a list' }),
      el('p', { class: 'field__hint', text: 'A list tracks one strategy or brokerage account, so you can analyze its performance on its own. Optional for every trade.' }),
      alertBox,
      field('new-list-name', 'Name', name),
      field('new-list-broker', 'Broker', broker),
      field('new-list-last4', 'Last 4 of the account number (optional)', last4, 'Never the full number.'),
      paperRow,
      el('div', { class: 'dialog__actions' }, [cancel, save])
    ]);
    var dialog = el('dialog', { class: 'dialog', 'aria-labelledby': 'new-list-title' }, [form]);
    document.body.appendChild(dialog);

    var result = null;
    function close(value) { result = value; if (dialog.open) dialog.close(); }

    function showErrors(errors) {
      ['name', 'broker', 'last4'].forEach(function (key) {
        var input = { name: name, broker: broker, last4: last4 }[key];
        var errKey = key === 'broker' ? 'broker_id' : key === 'last4' ? 'account_last4' : 'name';
        var box = document.getElementById('new-list-' + key + '-error');
        box.textContent = errors[errKey] || '';
        box.hidden = !errors[errKey];
        if (errors[errKey]) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      alertBox.hidden = true;
      var input = { name: name.value, broker_id: broker.value, account_last4: last4.value, is_paper: paper.checked };
      var check = validateListInput(input, existing);
      showErrors(check.ok ? {} : check.errors);
      if (!check.ok) { var first = form.querySelector('[aria-invalid="true"]'); if (first) first.focus(); return; }
      save.disabled = true;
      cancel.disabled = true;
      createList(input).then(close, function (error) {
        // invalid_payload names the fields; conflict is a duplicate name.
        if (error && error.fields) showErrors(error.fields);
        else if (error && error.code === 'conflict') showErrors({ name: error.message });
        alertBox.textContent = error && error.message ? error.message : 'Could not add the list. Try again.';
        alertBox.hidden = false;
        save.disabled = false;
        cancel.disabled = false;
      });
    });
    cancel.addEventListener('click', function () { close(null); });
    // Escape: ignored while the list is being created, so it cannot be lost.
    dialog.addEventListener('cancel', function (event) {
      if (save.disabled) event.preventDefault(); else result = null;
    });
    dialog.addEventListener('close', function () { dialog.remove(); resolve(result); });

    dialog.showModal();
    name.focus();
  });
}

/**
 * Fills `select` with: "No list", the user's lists, "+ Add a list...", "Manage lists...".
 * Choosing the last one opens the dialog; the new list is selected on success.
 * Returns { refresh }.
 */
export async function initListPicker(select, opts) {
  opts = opts || {};
  var lists = [];
  var meter = null; // lists meter from GET /usage; null until loaded or if it fails
  var previous = select.value || '';

  function render(selectedId) {
    select.innerHTML = '';
    select.appendChild(el('option', { value: '', text: opts.noneLabel || NO_LIST_LABEL }));
    lists.forEach(function (a) { select.appendChild(el('option', { value: a.id, text: a.name })); });
    var current = meter ? { used: lists.length, limit: meter.limit } : null;
    var atLimit = current && meterFull(current);
    var add = el('option', { value: NEW_VALUE, text: atLimit ? 'List limit reached (' + meterText(current, 'lists') + ')' : '+ Add a list…' });
    if (atLimit) add.disabled = true;
    select.appendChild(add);
    if (lists.length && !opts.noManage) select.appendChild(el('option', { value: MANAGE_VALUE, text: 'Manage lists…' }));
    select.value = selectedId || '';
    previous = select.value;
  }

  async function refresh(selectedId) {
    var loaded = await Promise.all([getLists(), getUsage().catch(function () { return null; })]);
    lists = loaded[0];
    meter = loaded[1] ? loaded[1].lists : null;
    render(selectedId === undefined ? previous : selectedId);
  }

  select.addEventListener('change', function () {
    if (select.value === MANAGE_VALUE) {
      select.value = previous;
      manageListsDialog(lists).then(function (deletedIds) {
        if (!deletedIds.length) { select.focus(); return; }
        var keep = deletedIds.indexOf(previous) === -1 ? previous : '';
        refresh(keep).then(function () {
          select.focus();
          if (keep !== previous && opts.onChange) opts.onChange(null);
          if (opts.onListsDeleted) opts.onListsDeleted(deletedIds);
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
    openListDialog(lists).then(function (created) {
      if (!created) { select.focus(); return; }
      lists = lists.concat(created);
      render(created.id);
      select.focus();
      if (opts.onChange) opts.onChange(created.id);
    });
  });

  await refresh('');
  return { refresh: refresh };
}

/**
 * A small dialog that asks which list to use (used by "Move to list").
 * Resolves with { listId } (null = no list), or null if cancelled.
 */
export function chooseListDialog(title) {
  return new Promise(function (resolve) {
    var select = el('select', { class: 'select', id: 'choose-list' });
    var cancel = el('button', { class: 'btn btn--ghost', type: 'button', text: 'Cancel' });
    var ok = el('button', { class: 'btn btn--primary', type: 'submit', text: 'Move' });
    var form = el('form', { class: 'dialog__form' }, [
      el('h2', { class: 'dialog__title', id: 'choose-list-title', text: title }),
      field('choose-list', 'List', select, 'Choose ' + NO_LIST_LABEL + ' to take them out of any list. They stay in All trades.'),
      el('div', { class: 'dialog__actions' }, [cancel, ok])
    ]);
    var dialog = el('dialog', { class: 'dialog', 'aria-labelledby': 'choose-list-title' }, [form]);
    document.body.appendChild(dialog);

    var result = null;
    initListPicker(select, { noManage: true }).then(function () { select.focus(); });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      result = { listId: select.value || null };
      dialog.close();
    });
    cancel.addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('close', function () { dialog.remove(); resolve(result); });
    dialog.showModal();
  });
}

/**
 * Lists the user's lists with a Delete button each. Deleting asks first and
 * says what happens: the trades stay (in All trades, with no list); only
 * the list's own grouping and stats go. No archiving.
 * Resolves with the ids that were deleted.
 */
export function manageListsDialog(lists) {
  return new Promise(function (resolve) {
    var deleted = [];
    var list = el('ul', { class: 'list-manage' });
    var status = el('p', { class: 'alert alert--success', role: 'status', hidden: '' });
    var alertBox = el('div', { class: 'alert alert--error', role: 'alert', hidden: '' });
    var done = el('button', { class: 'btn btn--primary', type: 'button', text: 'Done' });
    var form = el('div', { class: 'dialog__form' }, [
      el('h2', { class: 'dialog__title', id: 'manage-lists-title', text: 'Manage lists' }),
      el('p', { class: 'field__hint', text: 'Each list tracks one strategy or account so you can analyze its performance on its own. Every trade is always in All trades.' }),
      status, alertBox, list,
      el('div', { class: 'dialog__actions' }, [done])
    ]);
    var dialog = el('dialog', { class: 'dialog', 'aria-labelledby': 'manage-lists-title' }, [form]);
    document.body.appendChild(dialog);

    function row(list) {
      var remove = el('button', { class: 'btn btn--ghost btn--danger', type: 'button', text: 'Delete' });
      var label = el('span', { class: 'list-manage__name', text: list.name + (list.account_last4 ? ' ··' + list.account_last4 : '') });
      var item = el('li', { class: 'list-manage__item' }, [label, remove]);
      remove.addEventListener('click', function () { confirmDelete(list, item, remove); });
      return item;
    }

    function confirmDelete(list, item, remove) {
      var warn = el('div', { class: 'list-manage__confirm', role: 'group', 'aria-label': 'Delete ' + list.name }, [
        el('p', { text: 'Delete “' + list.name + '”? Its trades stay in All trades and show as ' + NO_LIST_LABEL +
          '. You will lose this list’s separate performance and stats. This cannot be undone.' })
      ]);
      var yes = el('button', { class: 'btn btn--danger', type: 'button', text: 'Delete list' });
      var no = el('button', { class: 'btn btn--ghost', type: 'button', text: 'Keep it' });
      warn.appendChild(el('div', { class: 'dialog__actions' }, [no, yes]));
      remove.hidden = true;
      item.appendChild(warn);
      no.focus();
      no.addEventListener('click', function () { warn.remove(); remove.hidden = false; remove.focus(); });
      yes.addEventListener('click', function () {
        yes.disabled = true; no.disabled = true; alertBox.hidden = true;
        deleteList(list.id).then(function (r) {
          deleted.push(list.id);
          item.remove();
          var n = r.tradesUnlinked;
          status.textContent = '“' + list.name + '” deleted. ' + (n === 1 ? '1 trade is' : n + ' trades are') + ' now under ' + NO_LIST_LABEL + ', still in All trades.';
          status.hidden = false;
          done.focus();
        }, function (error) {
          alertBox.textContent = (error && error.message) || 'Could not delete the list. Try again.';
          alertBox.hidden = false;
          yes.disabled = false; no.disabled = false;
        });
      });
    }

    lists.forEach(function (a) { list.appendChild(row(a)); });
    done.addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('close', function () { dialog.remove(); resolve(deleted); });
    dialog.showModal();
    done.focus();
  });
}
