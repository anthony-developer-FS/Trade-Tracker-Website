// @ts-nocheck
/**
 * Setup picker: fills a Setup <select> with the user's saved setups, then the
 * suggestions they haven't saved yet. Every option works: a saved setup sends
 * its real id, a suggestion or a typed name sends the name and the server
 * creates the setup on first use (same as tags). Rules live in #lib/trade/setups.
 */
import { listSetups } from '#lib/api/setups.ts';
import { NEW_SETUP_VALUE, buildSetupOptions } from '#lib/trade/setups.ts';

function option(value, text, group) {
  var o = document.createElement('option');
  o.value = value;
  o.textContent = text;
  if (group) group.appendChild(o);
  return o;
}

/** Fills the Add trade select. Resolves with the saved setups. */
export function initSetupPicker(select) {
  if (!select) return Promise.resolve([]);
  return listSetups().catch(function () { return []; }).then(function (saved) {
    var chosen = select.value;
    select.textContent = '';
    option('', 'No setup', select);
    var options = buildSetupOptions(saved);
    var mine = options.filter(function (o) { return o.kind === 'saved'; });
    var suggested = options.filter(function (o) { return o.kind === 'suggested'; });
    if (mine.length) {
      var g1 = document.createElement('optgroup');
      g1.label = 'Your setups';
      mine.forEach(function (o) { option(o.value, o.label, g1); });
      select.appendChild(g1);
    }
    if (suggested.length) {
      var g2 = document.createElement('optgroup');
      g2.label = 'Suggestions';
      suggested.forEach(function (o) { option(o.value, o.label, g2); });
      select.appendChild(g2);
    }
    option(NEW_SETUP_VALUE, '+ New setup\u2026', select);
    if (chosen) select.value = chosen;
    return saved;
  });
}

/** Fills a Trades page filter with the user's saved setups only (suggestions have no trades). */
export function initSetupFilter(select) {
  if (!select) return Promise.resolve([]);
  return listSetups().catch(function () { return []; }).then(function (saved) {
    var chosen = select.value;
    while (select.options.length > 1) select.remove(1);
    saved.forEach(function (s) { option(s.id, s.name, select); });
    if (chosen) select.value = chosen;
    return saved;
  });
}
