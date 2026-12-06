// @ts-nocheck
/**
 * Add trade page behaviour, carried over from assets/js/addTrade.js as it was.
 * It drives the page's markup directly; moving it to reactive Svelte state is a later cleanup.
 *
 * initAddTrade(deps) runs once the page has mounted. deps: { submitTrade, onSaved }.
 *
 * The browser's job here: collect what the user typed, check that the form is
 * usable (required fields, valid numbers), and pack a clean payload. No trade
 * math lives here. Net P&L, averages, R-multiples and the rest are worked out
 * on TradeLab's servers when the trade is saved.
 *
 * The send step is deps.submitTrade (src/lib/api/trades.ts), where the payload shape is documented.
 */
import { parseFillInput, summarizeTrade } from '#lib/trade/trade-math.ts';
import { describeOption, futuresMultiplier, normalizeFuturesSymbol, parseOccSymbol, symbolPlaceholder } from '#lib/trade/contracts.ts';
import { formatHold, formatMoney, formatPrice, formatR } from '#lib/trade/format.ts';
import { NEW_SETUP_VALUE, resolveSetupChoice } from '#lib/trade/setups.ts';
import { checkTradeForm } from '#lib/trade/form-errors.ts';
import { FREE_MAX_SCREENSHOTS_PER_TRADE, meterFull, meterText } from '#lib/trade/limits.ts';

export function initAddTrade(deps) {

  var MAX_SCREENSHOT_BYTES = 10 * 1024 * 1024;
  var MAX_SCREENSHOTS = FREE_MAX_SCREENSHOTS_PER_TRADE;

  var form = document.getElementById('trade-form');
  if (!form) return;

  var alertBox = form.querySelector('[data-form-alert]');
  var fillsList = form.querySelector('[data-fills-list]');
  var fillTemplate = document.getElementById('fill-template');
  var tagInput = document.getElementById('tag-input');
  var chipInput = form.querySelector('[data-chip-input]');
  var suggestions = form.querySelector('[data-tag-suggestions]');
  var screenshotInput = document.getElementById('screenshots');
  var statusBadge = form.querySelector('[data-summary="status"]');

  var tags = [];
  // Plan meters from deps.getUsage() (GET /usage). A null limit means unlimited.
  var usage = {
    trades: { used: 0, limit: null },
    accounts: { used: 0, limit: null },
    screenshots: { used: 0, limit: null }
  };
  var blocked = false; // true at the plan's trade limit (never when editing)
  var editing = !!new URLSearchParams(window.location.search).get('id');
  var screenshots = [];
  var savedShots = 0; // screenshots already on the trade being edited
  var thumbs = null;

  /* ---------------------------------------------------------------------------
   * Small helpers
   * ------------------------------------------------------------------------- */

  function field(name) {
    return form.elements[name];
  }

  function value(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }

  // '' -> null, otherwise a finite number (or NaN when the text is not a number).
  function numberOrNull(text) {
    text = String(text).trim();
    return text === '' ? null : Number(text);
  }

  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }

  // The current time in the form a datetime-local input expects.
  function nowLocal() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  function withSeconds(localValue) {
    // datetime-local drops the seconds when they are 00.
    return localValue.length === 16 ? localValue + ':00' : localValue;
  }

  function showAlert(kind, messages) {
    if (!alertBox) return;
    messages = [].concat(messages);
    alertBox.className = 'alert alert--' + kind;
    alertBox.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    alertBox.innerHTML = '';
    if (messages.length === 1 && typeof messages[0] === 'string') {
      alertBox.textContent = messages[0];
    } else {
      var intro = document.createElement('strong');
      intro.textContent = 'Please fix these before saving:';
      var list = document.createElement('ul');
      messages.forEach(function (message) {
        var item = document.createElement('li');
        if (message && typeof message === 'object') {
          // A problem tied to a field: the line jumps to that field.
          var jump = document.createElement('button');
          jump.type = 'button';
          jump.className = 'alert__jump';
          jump.textContent = message.message;
          jump.addEventListener('click', function () { focusField(message.el); });
          item.appendChild(jump);
        } else {
          item.textContent = message;
        }
        list.appendChild(item);
      });
      alertBox.appendChild(intro);
      alertBox.appendChild(list);
    }
    alertBox.hidden = false;
    alertBox.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function clearAlert() {
    if (alertBox) alertBox.hidden = true;
  }

  function clearInvalid() {
    form.querySelectorAll('[aria-invalid="true"]').forEach(function (el) {
      el.removeAttribute('aria-invalid');
    });
  }

  function markInvalid(el) {
    if (el) el.setAttribute('aria-invalid', 'true');
  }

  function focusField(el) {
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.focus({ preventScroll: true });
  }

  // Fixing a field clears its red right away, without waiting for the next Save.
  function revalidateField(el) {
    if (el && el.getAttribute && el.getAttribute('aria-invalid') === 'true') {
      var remaining = validate(buildPayload('save'), el);
      if (!remaining.some(function (p) { return p.el === el; })) el.removeAttribute('aria-invalid');
    }
  }

  /* ---------------------------------------------------------------------------
   * Fills: add, remove, renumber
   * ------------------------------------------------------------------------- */

  function fills() {
    return Array.prototype.slice.call(fillsList.querySelectorAll('[data-fill]'));
  }

  // Keeps ids, names and labels in step (0, 1, 2 ...) after adding or removing a row.
  function renumberFills() {
    fills().forEach(function (row, index) {
      row.querySelectorAll('[id^="fill-"], [name^="fills["], label[for^="fill-"]').forEach(function (el) {
        if (el.id) el.id = el.id.replace(/^fill-\d+-/, 'fill-' + index + '-');
        if (el.name) el.name = el.name.replace(/^fills\[\d+\]/, 'fills[' + index + ']');
        if (el.tagName === 'LABEL') el.htmlFor = el.htmlFor.replace(/^fill-\d+-/, 'fill-' + index + '-');
      });
      var remove = row.querySelector('[data-action="remove-fill"]');
      if (remove) {
        remove.setAttribute('aria-label', 'Remove fill ' + (index + 1));
        remove.disabled = fills().length === 1;
      }
    });
    updateStatus();
  }

  function addFill(defaults) {
    var index = fills().length;
    var html = fillTemplate.innerHTML
      .replace(/__INDEX__/g, String(index))
      .replace(/__NUMBER__/g, String(index + 1));
    var holder = document.createElement('ol');
    holder.innerHTML = html;
    var row = holder.firstElementChild;
    fillsList.appendChild(row);
    renumberFills();

    defaults = defaults || {};
    var time = row.querySelector('[name$="[executed_at]"]');
    if (time) time.value = defaults.time || nowLocal();
    var side = row.querySelector('[name$="[side]"]');
    if (side && defaults.side) side.value = defaults.side;
    return row;
  }

  form.addEventListener('click', function (event) {
    var add = event.target.closest('[data-action="add-fill"]');
    if (add) {
      var rows = fills();
      var last = rows[rows.length - 1];
      // A new fill usually closes the trade, so default to the opposite side.
      var lastSide = last && last.querySelector('[name$="[side]"]').value;
      addFill({ side: lastSide === 'buy' ? 'sell' : 'buy' }).querySelector('input, select').focus();
      return;
    }

    var remove = event.target.closest('[data-action="remove-fill"]');
    if (remove && fills().length > 1) {
      remove.closest('[data-fill]').remove();
      renumberFills();
    }
  });

  // The opening fill follows the direction: buy to open a long, sell to open a short.
  form.addEventListener('change', function (event) {
    if (event.target.name !== 'direction') return;
    var first = fills()[0];
    var side = first && first.querySelector('[name$="[side]"]');
    if (side) side.value = event.target.value === 'short' ? 'sell' : 'buy';
    var second = fills()[1];
    var secondSide = second && second.querySelector('[name$="[side]"]');
    if (secondSide) secondSide.value = event.target.value === 'short' ? 'buy' : 'sell';
  });

  // Fill the date of any fill that was left blank with "now" so the form starts usable.
  fills().forEach(function (row) {
    var time = row.querySelector('[name$="[executed_at]"]');
    if (time && !time.value) time.value = nowLocal();
  });
  renumberFills();

  function updateStatus() {
    updatePreview();
  }

  /* ---------------------------------------------------------------------------
   * Contract match line (futures and options) and the live summary
   * ------------------------------------------------------------------------- */

  var matchBox = form.querySelector('[data-match]');
  var multiplierInput = document.getElementById('multiplier');
  var multiplierField = form.querySelector('[data-multiplier-field]');

  function assetClass() {
    return field('asset_class').value;
  }

  function updateMatch() {
    var klass = assetClass();
    var symbol = value('symbol');
    var text = '';
    var warn = false;

    var futures = klass === 'future' ? futuresState() : null;
    if (multiplierField) multiplierField.hidden = !(futures && futures.kind === 'unlisted');

    if (futures && futures.kind === 'listed') {
      text = futures.spec.root + ': ' + futures.spec.name + ', $' + futures.spec.multiplier + ' per point. Set automatically.';
    } else if (futures && futures.kind === 'unlisted') {
      text = futures.root + ' isn\u2019t on our list yet. Enter its multiplier below.';
      warn = true;
    } else if (klass === 'option' && symbol) {
      var occ = parseOccSymbol(symbol);
      if (occ) {
        // A full OCC symbol was pasted: spread it over the fields and keep just the underlying.
        document.getElementById('symbol').value = occ.underlying;
        document.getElementById(occ.type === 'call' ? 'option-call' : 'option-put').checked = true;
        document.getElementById('strike').value = String(occ.strike);
        document.getElementById('expiration').value = occ.expiration;
      }
      var strike = numberOrNull(value('strike'));
      var expiration = value('expiration');
      if (strike > 0 && expiration) {
        text = describeOption({
          underlying: value('symbol').toUpperCase(),
          type: field('option_type').value,
          strike: strike,
          expiration: expiration
        }) + ', 100 shares per contract. Enter the premium per share: 2.50 is $250 a contract.';
      }
    }

    if (matchBox) {
      matchBox.textContent = text;
      matchBox.hidden = !text;
      matchBox.classList.toggle('match--warn', warn);
    }
  }

  // Listed contracts use our table; only an unlisted root takes the typed multiplier.
  function futuresState() {
    return futuresMultiplier(value('symbol'), multiplierInput ? multiplierInput.value : '');
  }

  // Each market gets an example symbol that fits it.
  var symbolInput = document.getElementById('symbol');
  function applyPlaceholder() {
    symbolInput.placeholder = symbolPlaceholder(assetClass());
  }
  applyPlaceholder();
  form.addEventListener('change', function (event) {
    if (event.target.name === 'asset_class') applyPlaceholder();
  });

  // The multiplier for the live preview: stocks and crypto 1, options 100, futures from our table (or typed, if unlisted).
  function multiplier() {
    var klass = assetClass();
    if (klass === 'option') return 100;
    if (klass === 'future') return futuresState().multiplier;
    return 1;
  }

  function setSummary(key, text, tone) {
    var node = form.querySelector('[data-summary="' + key + '"]');
    if (!node) return;
    node.textContent = text;
    node.classList.toggle('text-gain', tone === 'gain');
    node.classList.toggle('text-loss', tone === 'loss');
  }

  function toneOf(n) {
    return n > 0 ? 'gain' : n < 0 ? 'loss' : '';
  }

  function updatePreview() {
    var warning = form.querySelector('[data-summary-warning]');
    var klass = assetClass();
    var mult = multiplier();

    // Only fills that are complete count toward the preview.
    var complete = fills().map(function (row) {
      function get(key) { return row.querySelector('[name$="[' + key + ']"]').value.trim(); }
      return parseFillInput({
        side: get('side'),
        quantity: get('quantity'),
        price: get('price'),
        fees: get('fees'),
        executedAt: get('executed_at') ? withSeconds(get('executed_at')) : ''
      });
    }).filter(Boolean);

    var dash = '\u2014';
    if (!complete.length || mult === null) {
      ['gross-pnl', 'fees', 'avg-entry', 'avg-exit', 'quantity', 'r-multiple', 'hold-time'].forEach(function (key) { setSummary(key, dash); });
      setSummary('net-pnl', dash);
      if (statusBadge) statusBadge.textContent = 'Draft \u00b7 ' + fills().length + (fills().length === 1 ? ' fill' : ' fills');
      if (warning) {
        warning.textContent = klass === 'future' && mult === null && complete.length
          ? (futuresState().kind === 'empty' ? 'Enter the contract to see P&L.' : 'Enter the multiplier to see P&L.')
          : '';
        warning.hidden = !warning.textContent;
      }
      return;
    }

    var summary = summarizeTrade({
      direction: field('direction').value,
      multiplier: mult,
      plannedRisk: numberOrNull(value('planned-risk')),
      fills: complete
    });

    setSummary('net-pnl', formatMoney(summary.net), toneOf(summary.net));
    setSummary('gross-pnl', formatMoney(summary.gross), toneOf(summary.gross));
    setSummary('fees', formatMoney(summary.fees ? -summary.fees : 0));
    setSummary('avg-entry', formatPrice(summary.avgEntry, klass));
    setSummary('avg-exit', formatPrice(summary.avgExit, klass));
    setSummary('quantity', String(summary.quantity));
    setSummary('r-multiple', formatR(summary.rMultiple));
    setSummary('hold-time', formatHold(summary.holdMinutes));
    if (statusBadge) statusBadge.textContent = summary.status === 'closed' ? 'Closed' : 'Open';
    if (warning) {
      warning.textContent = summary.closeExceedsOpen ? 'You closed more than you opened. Extra quantity is ignored.' : '';
      warning.hidden = !warning.textContent;
    }
  }

  form.addEventListener('input', function () { updateMatch(); updatePreview(); });
  form.addEventListener('change', function () { updateMatch(); updatePreview(); });

  /* ---------------------------------------------------------------------------
   * Plan usage: trade meter, upgrade box, screenshot count
   * ------------------------------------------------------------------------- */

  var meter = form.querySelector('[data-usage="trades"]');
  var upgradeBox = form.querySelector('[data-upgrade]');
  var screenshotCount = form.querySelector('[data-screenshot-count]');

  function applyUsage() {
    if (meter) {
      meter.textContent = meterText(usage.trades, 'trades');
      meter.hidden = false;
    }
    blocked = !editing && meterFull(usage.trades);
    if (upgradeBox) upgradeBox.hidden = !blocked;
    form.querySelectorAll('button[type="submit"]').forEach(function (button) { button.disabled = blocked || saving; });
    if (screenshotCount) {
      screenshotCount.textContent = (savedShots + screenshots.length) + ' of ' + MAX_SCREENSHOTS + ' on this trade \u00b7 ' +
        meterText({ used: usage.screenshots.used + screenshots.length, limit: usage.screenshots.limit }, 'screenshots');
    }
  }

  if (deps.getUsage) {
    deps.getUsage().then(function (u) { usage = u; applyUsage(); }, function () {});
  }

  /* ---------------------------------------------------------------------------
   * Setup: a saved setup, a suggestion, or "+ New setup\u2026" with a typed name.
   * The options are filled by setupPicker.js; what is sent is decided in #lib/trade/setups.
   * ------------------------------------------------------------------------- */

  var setupSelect = document.getElementById('setup');
  var setupNew = document.getElementById('setup-new');

  function syncNewSetup() {
    if (!setupSelect || !setupNew) return;
    var show = setupSelect.value === NEW_SETUP_VALUE;
    setupNew.hidden = !show;
    if (show) setupNew.focus();
  }
  if (setupSelect) setupSelect.addEventListener('change', syncNewSetup);

  /* ---------------------------------------------------------------------------
   * Tags: chips
   * ------------------------------------------------------------------------- */

  function createChip(name) {
    var chip = document.createElement('span');
    chip.className = 'chip';
    chip.textContent = name;
    chip.appendChild(removeButton(name));
    chipInput.insertBefore(chip, tagInput);
  }

  function removeButton(name) {
    var remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'chip__remove';
    remove.setAttribute('aria-label', 'Remove tag ' + name);
    remove.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3 3l6 6M9 3L3 9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    return remove;
  }

  function hasTag(name) {
    return tags.some(function (tag) { return tag.toLowerCase() === name.toLowerCase(); });
  }

  function addTag(name) {
    name = name.trim().replace(/\s+/g, ' ').slice(0, 40);
    if (!name || hasTag(name)) return;
    tags.push(name);
    createChip(name);
  }

  function removeTag(chip) {
    var name = chip.firstChild.textContent;
    tags = tags.filter(function (tag) { return tag !== name; });
    chip.remove();
  }

  // Chips already in the markup (the "Followed plan" example) count as tags.
  chipInput.querySelectorAll('.chip').forEach(function (chip) {
    tags.push(chip.firstChild.textContent.trim());
  });

  chipInput.addEventListener('click', function (event) {
    var remove = event.target.closest('.chip__remove');
    if (remove) {
      removeTag(remove.closest('.chip'));
      tagInput.focus();
    } else if (event.target === chipInput) {
      tagInput.focus();
    }
  });

  tagInput.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addTag(tagInput.value);
      tagInput.value = '';
    } else if (event.key === 'Backspace' && !tagInput.value) {
      var chips = chipInput.querySelectorAll('.chip');
      if (chips.length) removeTag(chips[chips.length - 1]);
    }
  });

  // Pasting or typing "a, b" adds both.
  tagInput.addEventListener('input', function () {
    if (tagInput.value.indexOf(',') === -1) return;
    var parts = tagInput.value.split(',');
    tagInput.value = parts.pop();
    parts.forEach(addTag);
  });

  // A tag that was typed but not confirmed with Enter is not lost on blur.
  tagInput.addEventListener('blur', function () {
    if (tagInput.value.trim()) {
      addTag(tagInput.value);
      tagInput.value = '';
    }
  });

  if (suggestions) {
    suggestions.addEventListener('click', function (event) {
      var button = event.target.closest('.chip-suggestion');
      if (!button) return;
      addTag(button.textContent.replace(/^\+\s*/, ''));
      button.remove();
    });
  }

  /* ---------------------------------------------------------------------------
   * Screenshots: thumbnails, remove, size and type checks
   * ------------------------------------------------------------------------- */

  function renderThumbs() {
    if (!thumbs) {
      thumbs = document.createElement('ul');
      thumbs.className = 'thumbs';
      thumbs.setAttribute('aria-label', 'Chosen screenshots');
      screenshotInput.closest('.field').appendChild(thumbs);
    }
    thumbs.innerHTML = '';
    screenshots.forEach(function (file, index) {
      var item = document.createElement('li');
      item.className = 'thumbs__item';
      var img = document.createElement('img');
      img.className = 'thumbs__img';
      img.alt = file.name;
      img.src = URL.createObjectURL(file);
      img.addEventListener('load', function () { URL.revokeObjectURL(img.src); });
      var remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'icon-btn thumbs__remove';
      remove.setAttribute('aria-label', 'Remove ' + file.name);
      remove.dataset.index = String(index);
      remove.innerHTML = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
      item.appendChild(img);
      item.appendChild(remove);
      thumbs.appendChild(item);
    });
    applyUsage();
  }

  screenshotInput.addEventListener('change', function () {
    var problems = [];
    Array.prototype.forEach.call(screenshotInput.files, function (file) {
      if (!/^image\//.test(file.type)) {
        problems.push(file.name + ' is not an image.');
      } else if (file.size > MAX_SCREENSHOT_BYTES) {
        problems.push(file.name + ' is over 10 MB.');
      } else if (savedShots + screenshots.length >= MAX_SCREENSHOTS) {
        problems.push('Your plan allows ' + MAX_SCREENSHOTS + ' screenshot per trade.');
      } else if (meterFull({ used: usage.screenshots.used + screenshots.length, limit: usage.screenshots.limit })) {
        problems.push('Your plan allows ' + usage.screenshots.limit + ' screenshots in total. Delete one or upgrade to add more.');
      } else {
        screenshots.push(file);
      }
    });
    screenshotInput.value = ''; // the files live in `screenshots` from here on
    renderThumbs();
    if (problems.length) showAlert('error', problems.length === 1 ? problems[0] : problems);
  });

  form.addEventListener('click', function (event) {
    var remove = event.target.closest('.thumbs__remove');
    if (!remove) return;
    screenshots.splice(Number(remove.dataset.index), 1);
    renderThumbs();
  });

  var dropzone = form.querySelector('[data-dropzone]');
  if (dropzone) {
    ['dragenter', 'dragover'].forEach(function (name) {
      dropzone.addEventListener(name, function () { dropzone.classList.add('is-dragover'); });
    });
    ['dragleave', 'drop'].forEach(function (name) {
      dropzone.addEventListener(name, function () { dropzone.classList.remove('is-dragover'); });
    });
  }

  /* ---------------------------------------------------------------------------
   * Read the form into a payload (shape documented in lib/server.js)
   * ------------------------------------------------------------------------- */

  function buildPayload(intent) {
    var assetClass = field('asset_class').value;
    var isOption = assetClass === 'option';
    var isFuture = assetClass === 'future';
    var chosenSetup = resolveSetupChoice(setupSelect ? setupSelect.value : '', setupNew ? setupNew.value : '');

    return {
      schema_version: 1,
      kind: 'manual_trade',
      trade_id: new URLSearchParams(window.location.search).get('id'),
      time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone || null,
      instrument: {
        asset_class: assetClass,
        symbol: isFuture ? normalizeFuturesSymbol(value('symbol')) : value('symbol').toUpperCase(),
        option_type: isOption ? field('option_type').value : null,
        strike: isOption ? numberOrNull(value('strike')) : null,
        expiration_date: isOption ? (value('expiration') || null) : null,
        // Futures only: dollars per 1.0 point. From our table for a listed contract; typed by the user only for an unlisted one.
        multiplier: isFuture ? futuresState().multiplier : null
      },
      direction: field('direction').value,
      broker_account_id: value('broker-account') || null,
      fills: fills().map(function (row) {
        function get(key) { return row.querySelector('[name$="[' + key + ']"]').value.trim(); }
        var fill = {
          side: get('side'),
          executed_at: get('executed_at') ? withSeconds(get('executed_at')) : '',
          quantity: numberOrNull(get('quantity')),
          price: numberOrNull(get('price')),
          fees: numberOrNull(get('fees')) || 0
        };
        // Editing: a fill that came from the server keeps its id so it is updated in place.
        if (row.dataset.fillId) fill.id = row.dataset.fillId;
        return fill;
      }),
      plan: {
        stop_price: numberOrNull(value('stop-price')),
        target_price: numberOrNull(value('target-price')),
        planned_risk: numberOrNull(value('planned-risk'))
      },
      organize: {
        setup_id: chosenSetup.setup_id,
        setup_name: chosenSetup.setup_name,
        rating: field('rating').value ? Number(field('rating').value) : null,
        tags: tags.slice(),
        trade_list_ids: Array.prototype.map.call(
          form.querySelectorAll('[name="trade_list_ids[]"]:checked'),
          function (box) { return box.value; }
        )
      },
      notes: value('notes'),
      intent: intent
    };
  }

  /* ---------------------------------------------------------------------------
   * Checks before sending (form usability only, not trading rules)
   * ------------------------------------------------------------------------- */

  // Returns [{ message, el }]. Marks each bad field aria-invalid (the red box and red label come from CSS).
  // keepMarks: re-check without clearing marks on other fields (used while the user is typing).
  function validate(payload, keepMarks) {
    if (!keepMarks) clearInvalid();
    var rows = fills();
    var ids = { symbol: 'symbol', strike: 'strike', expiration: 'expiration', stop: 'stop-price', target: 'target-price', planned_risk: 'planned-risk' };
    var inst = payload.instrument;
    var found = checkTradeForm({
      market: inst.asset_class,
      symbol: inst.symbol,
      strike: inst.strike,
      expiration: inst.expiration_date || '',
      multiplierMissing: inst.multiplier === null,
      fills: payload.fills,
      plannedRisk: payload.plan.planned_risk,
      stopPrice: payload.plan.stop_price,
      targetPrice: payload.plan.target_price
    });
    var mapped = found.map(function (problem) {
      var el;
      if (problem.fill !== undefined) el = rows[problem.fill].querySelector('[name$="[' + problem.field + ']"]');
      else if (problem.field === 'multiplier') el = multiplierInput;
      else el = document.getElementById(ids[problem.field]);
      if (!keepMarks) markInvalid(el);
      return { message: problem.message, el: el };
    });
    // A "+ New setup" with no name would silently save no setup, so ask for the name.
    if (setupSelect && setupSelect.value === NEW_SETUP_VALUE && !payload.organize.setup_name) {
      if (!keepMarks) markInvalid(setupNew);
      mapped.push({ message: 'Name your new setup, or pick one from the list.', el: setupNew });
    }
    return mapped;
  }

  /* ---------------------------------------------------------------------------
   * Submit
   * ------------------------------------------------------------------------- */

  var saving = false;

  ['input', 'change'].forEach(function (name) {
    form.addEventListener(name, function (event) { revalidateField(event.target); });
  });

  function setSaving(on) {
    saving = on;
    form.querySelectorAll('button[type="submit"]').forEach(function (button) { button.disabled = on || blocked; });
  }

  function resetForNext() {
    // "Save and add another" keeps the market, account and direction, clears the rest.
    var keep = {
      market: field('asset_class').value,
      account: value('broker-account'),
      direction: field('direction').value
    };
    form.reset();
    syncNewSetup();
    // A suggestion saved with the last trade is now one of the user's own setups.
    if (deps.refreshSetups) deps.refreshSetups().then(syncNewSetup);
    field('asset_class').value = keep.market;
    document.getElementById('broker-account').value = keep.account;
    field('direction').value = keep.direction;

    while (fills().length > 2) fills().pop().remove();
    while (fills().length < 2) addFill();
    fills().forEach(function (row) { row.querySelector('[name$="[executed_at]"]').value = nowLocal(); });
    renumberFills();
    applyPlaceholder();

    chipInput.querySelectorAll('.chip').forEach(function (chip) { chip.remove(); });
    tags = [];
    screenshots = [];
    renderThumbs();
    clearInvalid();
    updateMatch();
    updatePreview();
    applyUsage();
    document.getElementById('symbol').focus();
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (saving || blocked) return;

    var intent = event.submitter && event.submitter.value === 'save-and-new' ? 'save-and-new' : 'save';
    clearAlert();

    var payload = buildPayload(intent);
    var problems = validate(payload);
    if (problems.length) {
      showAlert('error', problems);
      var firstBad = form.querySelector('[aria-invalid="true"]');
      if (firstBad) firstBad.focus({ preventScroll: true });
      return;
    }
    clearAlert();

    setSaving(true);
    deps.submitTrade(payload, screenshots.slice()).then(function (result) {
      if (result.status === 'not_connected') {
        showAlert('info', 'Your trade was checked and packed, but TradeLab’s servers are not connected yet, so nothing was saved. The payload is in the browser console.');
        return;
      }
      if (!editing) usage.trades.used += 1;
      usage.screenshots.used += screenshots.length;
      applyUsage();
      if (intent === 'save-and-new') {
        resetForNext();
        showAlert('success', 'Trade saved. Add the next one.');
      } else {
        deps.onSaved();
      }
    }, function (error) {
      // ApiError (lib/api/http.ts): the server's message is written for the user.
      showAlert('error', (error && error.message) || 'The trade could not be saved. Try again.');
      if (error && error.code === 'limit_reached') {
        // The server is the final word: refresh the meters so the upgrade box shows.
        if (deps.getUsage) deps.getUsage().then(function (u) { usage = u; applyUsage(); }, function () {});
      }
      if (error && error.code === 'unauthorized' && deps.onSignedOut) deps.onSignedOut();
    }).then(function () {
      setSaving(false);
    });
  });

  /* ---------------------------------------------------------------------------
   * Edit: load a saved trade (typed or imported) into the form
   * ------------------------------------------------------------------------- */

  function setRadio(name, val) {
    var input = form.querySelector('input[name="' + name + '"][value="' + val + '"]');
    if (input) input.checked = true;
  }

  function setValue(id, val) {
    var el = document.getElementById(id);
    if (el) el.value = val === null || val === undefined ? '' : String(val);
  }

  function fillForm(trade) {
    var inst = trade.instrument;
    setRadio('asset_class', inst.asset_class);
    setValue('symbol', inst.symbol);
    if (inst.asset_class === 'option') {
      setRadio('option_type', inst.option_type);
      setValue('strike', inst.strike);
      setValue('expiration', inst.expiration_date);
    }
    // Only an unlisted contract shows the field; for a listed one the table value wins anyway.
    if (inst.asset_class === 'future' && inst.multiplier !== null) setValue('multiplier', inst.multiplier);
    setRadio('direction', trade.direction);
    var account = document.getElementById('broker-account');
    if (account && trade.broker_account_id) account.value = trade.broker_account_id;

    fills().forEach(function (row) { row.remove(); });
    trade.fills.forEach(function (f) {
      var row = addFill({ side: f.side, time: f.executed_at });
      row.dataset.fillId = f.id;
      row.querySelector('[name$="[quantity]"]').value = f.quantity;
      row.querySelector('[name$="[price]"]').value = f.price;
      row.querySelector('[name$="[fees]"]').value = f.fees || '';
    });
    if (!fills().length) addFill();
    renumberFills();

    setValue('stop-price', trade.plan.stop_price);
    setValue('target-price', trade.plan.target_price);
    setValue('planned-risk', trade.plan.planned_risk);

    var setup = document.getElementById('setup');
    if (setup && trade.organize.setup_id && Array.prototype.some.call(setup.options, function (o) { return o.value === trade.organize.setup_id; })) {
      setup.value = trade.organize.setup_id;
    }
    form.querySelectorAll('input[name="rating"]').forEach(function (r) { r.checked = String(trade.organize.rating) === r.value; });
    chipInput.querySelectorAll('.chip').forEach(function (chip) { chip.remove(); });
    tags = [];
    (trade.organize.tags || []).forEach(addTag);
    form.querySelectorAll('[name="trade_list_ids[]"]').forEach(function (box) {
      box.checked = (trade.organize.trade_list_ids || []).indexOf(box.value) !== -1;
    });
    setValue('notes', trade.notes);

    var saved = (trade.screenshots || []).length;
    savedShots = saved;
    applyPlaceholder();
    updateMatch();
    updatePreview();
    applyUsage();
  }

  if (editing && deps.loadTrade) {
    var tradeId = new URLSearchParams(window.location.search).get('id');
    var title = document.querySelector('[data-form-title]');
    var crumb = document.querySelector('[data-form-crumb]');
    if (title) title.textContent = 'Edit trade';
    if (crumb) crumb.textContent = 'Edit trade';
    form.querySelectorAll('button[type="submit"][value="save-and-new"]').forEach(function (b) { b.hidden = true; });
    setSaving(true);
    deps.loadTrade(tradeId, Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC').then(function (trade) {
      if (!trade) {
        showAlert('info', 'This site isn’t connected to TradeLab’s servers yet, so the trade can’t be loaded.');
        return;
      }
      fillForm(trade);
      if (trade.source === 'import') {
        showAlert('info', 'This trade came from an import. Fix anything that was read wrong, then save.');
      }
    }, function (error) {
      showAlert('error', error && error.code === 'not_found'
        ? 'That trade wasn’t found. It may have been deleted.'
        : (error && error.message) || 'The trade could not be loaded. Try again.');
    }).then(function () { setSaving(false); });
  }
}
