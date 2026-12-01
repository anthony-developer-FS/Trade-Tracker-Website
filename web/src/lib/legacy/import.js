// @ts-nocheck
/*
 * Import page behaviour, carried over from assets/js/pages/import.js as it was.
 * It needs the SheetJS global (XLSX), which the page loads before calling this.
 * initImport(deps) runs once the page has mounted.
 * deps: { submitImport, tradesHref, signal } (signal removes the window listeners on leave).
 */
/**
 * Import page (app/import.html).
 *
 * The browser's job here: read the file the user picked, show it back to them,
 * let them match columns, run light "is this cell filled and readable" checks,
 * and pack a payload. It does NOT decide what a row means. Matching fills into
 * trades, normalizing symbols and options, P&L, de-duplication and the rest
 * happen on TradeLab's servers.
 *
 * Parsing uses SheetJS (assets/vendor/sheetjs, self-hosted, no network calls),
 * which reads xlsx, xlsm, xlsb, xls, ods, csv and tsv.
 *
 * The send step is deps.submitImport (src/lib/api/trades.ts), where the payload shape is documented.
 *
 * Contents: 1 Fields and header names, 2 Reading a file, 3 Matching columns,
 * 4 Light checks, 5 Payload, 6 Screens.
 */
export function initImport(deps) {
  var root = document.querySelector('[data-import]');
  if (!root) return;

  var MAX_FILE_BYTES = 25 * 1024 * 1024;
  var MAX_ROWS = 50000;
  var PAGE_SIZE = 100;
  var HEADER_SCAN_ROWS = 40;

  /* ===========================================================================
   * 1. Fields and header names
   * The fields we ask the user to match, and the header names we recognize for
   * each. Names are compared with everything but letters and digits removed
   * ("Trade Price ($)" -> "tradepricer"). This list only helps the user; the
   * server does its own matching of known broker layouts.
   * ========================================================================= */

  var IMPORT_FIELDS = [
    { key: 'symbol', label: 'Symbol', group: 'core', required: true, hint: 'Ticker, contract or pair',
      names: ['symbol', 'ticker', 'tickersymbol', 'underlyingsymbol', 'underlying', 'instrument', 'contract', 'contractname', 'security', 'product', 'pair', 'stock', 'asset'] },
    { key: 'side', label: 'Buy or sell', group: 'core', required: false, hint: 'Skip it if your quantity is negative for sells',
      names: ['side', 'action', 'buysell', 'buyorsell', 'bs', 'transactiontype', 'tradeaction', 'boughtsold', 'boughtorsold', 'sellbuy', 'tradetype', 'orderside', 'bos', 'direction'] },
    { key: 'executed_at', label: 'Date and time', group: 'core', required: true, hint: 'When the fill happened',
      names: ['datetime', 'dateandtime', 'executiontime', 'exectime', 'executedat', 'timestamp', 'filltime', 'filledtime', 'executiondate', 'tradedatetime', 'tradedate', 'transactiondate', 'date'] },
    { key: 'quantity', label: 'Quantity', group: 'core', required: true, hint: 'Shares, contracts or units',
      names: ['quantity', 'qty', 'shares', 'contracts', 'filledqty', 'filledquantity', 'tradequantity', 'quantityfilled', 'size', 'lots', 'units', 'amount', 'volume'] },
    { key: 'price', label: 'Price', group: 'core', required: true, hint: 'Price per share or contract',
      names: ['price', 'fillprice', 'tradeprice', 'tprice', 'executionprice', 'executedprice', 'filledprice', 'avgfillprice', 'avgprice', 'averageprice', 'unitprice'] },

    { key: 'fees', label: 'Fees', group: 'extra', required: false, hint: 'Commission and fees together',
      names: ['fees', 'fee', 'commission', 'commissions', 'commissionsandfees', 'commissionsfees', 'commfee', 'commfees', 'totalfees', 'totalcommission', 'regfee', 'brokerage'] },
    { key: 'executed_time', label: 'Time (if separate)', group: 'extra', required: false, hint: 'Only when the date and time are in different columns',
      names: ['time', 'tradetime', 'executiontimeonly', 'timeofday', 'fillclock'] },
    { key: 'asset_class', label: 'Market', group: 'extra', required: false, hint: 'Stock, option, future or crypto',
      names: ['assetclass', 'assettype', 'securitytype', 'sectype', 'instrumenttype', 'producttype', 'market', 'category', 'type'] },
    { key: 'option_type', label: 'Call or put', group: 'extra', required: false, hint: 'For options',
      names: ['optiontype', 'putcall', 'callput', 'right', 'cp'] },
    { key: 'strike', label: 'Strike', group: 'extra', required: false, hint: 'For options',
      names: ['strike', 'strikeprice'] },
    { key: 'expiration_date', label: 'Expiration', group: 'extra', required: false, hint: 'For options and futures',
      names: ['expiration', 'expirationdate', 'expiry', 'expirydate', 'expdate', 'exp'] },
    { key: 'account', label: 'Account', group: 'extra', required: false, hint: 'If the sheet mixes accounts',
      names: ['account', 'accountnumber', 'accountname', 'accountid', 'acct'] },
    { key: 'order_id', label: 'Order or trade ID', group: 'extra', required: false, hint: 'Helps avoid importing the same fill twice',
      names: ['orderid', 'ordernumber', 'tradeid', 'executionid', 'execid', 'fillid', 'transactionid', 'confirmation', 'id'] },
    { key: 'notes', label: 'Notes', group: 'extra', required: false, hint: 'Anything you wrote',
      names: ['notes', 'note', 'comment', 'comments', 'memo', 'remarks'] }
  ];

  var FIELD_BY_KEY = {};
  IMPORT_FIELDS.forEach(function (f) { FIELD_BY_KEY[f.key] = f; });

  // Words that mean "this row says buy or sell", used only to warn about a cell we can't read.
  var SIDE_WORDS = /\b(buy|bought|bot|sell|sold|sld|bto|stc|sto|btc|long|short|cover|open|close|b|s)\b|^(b|s)$/i;

  var FILE_KINDS = ['xlsx', 'xlsm', 'xlsb', 'xls', 'ods', 'csv', 'tsv', 'txt'];

  /* ===========================================================================
   * State and elements
   * ========================================================================= */

  var state = {
    step: 1,
    file: null,
    workbook: null,
    sheetName: '',
    matrix: [],          // every row of the sheet as arrays of text
    headerRow: 0,        // 0-based index into matrix
    headers: [],         // unique header text per column
    dataRows: [],        // [{ n: sheetRowNumber, cells: [...] }] below the header
    mapping: {},         // field key -> column index
    autoMapped: {},      // field key -> true when we guessed it
    checked: null,       // result of checkRows()
    filter: 'all',
    shown: PAGE_SIZE,
    sent: false
  };

  function $(selector, scope) { return (scope || root).querySelector(selector); }
  function $all(selector, scope) { return Array.prototype.slice.call((scope || root).querySelectorAll(selector)); }

  var el = {
    alert: $('[data-import-alert]'),
    steps: $all('[data-step]'),
    tabs: $all('[data-step-tab]'),
    back: $('[data-action="back"]'),
    next: $('[data-action="next"]'),
    note: $('[data-actions-note]'),
    dropzone: $('[data-dropzone]'),
    fileInput: $('[data-file-input]'),
    fileCard: $('[data-file-card]'),
    sheetField: $('[data-sheet-field]'),
    sheetSelect: $('[data-sheet-select]'),
    timezone: $('#import-timezone'),
    headerRow: $('[data-header-row]'),
    reviewBody: $('[data-review-body]'),
    reviewHead: $('[data-review-head]'),
    showMore: $('[data-action="show-more"]')
  };

  /* ===========================================================================
   * Small helpers
   * ========================================================================= */

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function norm(text) {
    return String(text).toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function plural(n, one, many) {
    return n.toLocaleString() + ' ' + (n === 1 ? one : (many || one + 's'));
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function showAlert(kind, text) {
    el.alert.className = 'alert alert--' + kind + ' import__alert';
    el.alert.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    el.alert.textContent = text;
    el.alert.hidden = false;
    el.alert.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function clearAlert() {
    el.alert.hidden = true;
  }

  function columnName(index) {
    var name = '';
    index += 1;
    while (index > 0) {
      var rem = (index - 1) % 26;
      name = String.fromCharCode(65 + rem) + name;
      index = Math.floor((index - 1) / 26);
    }
    return name;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ===========================================================================
   * 2. Reading a file
   * ========================================================================= */

  function extensionOf(name) {
    var match = /\.([a-z0-9]+)$/i.exec(name);
    return match ? match[1].toLowerCase() : '';
  }

  function readFile(file) {
    clearAlert();
    var kind = extensionOf(file.name);

    if (FILE_KINDS.indexOf(kind) === -1) {
      showAlert('error', '“' + file.name + '” isn’t a spreadsheet we can read. Use an Excel file (.xlsx, .xls), a CSV or TSV, or an .ods sheet.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      showAlert('error', 'That file is ' + formatBytes(file.size) + '. The limit is ' + formatBytes(MAX_FILE_BYTES) + '. Split it by year and import the pieces.');
      return;
    }
    if (typeof XLSX === 'undefined') {
      showAlert('error', 'The spreadsheet reader did not load. Refresh the page and try again.');
      return;
    }

    el.dropzone.classList.add('is-reading');
    readAsArrayBuffer(file).then(function (buffer) {
      var workbook;
      try {
        // raw: true keeps CSV text exactly as written (no "0001" -> 1).
        // cellNF keeps each cell's number format so real dates can be told from plain numbers.
        workbook = XLSX.read(new Uint8Array(buffer), { type: 'array', raw: true, cellDates: false, cellNF: true });
      } catch (error) {
        throw new Error('We couldn’t open “' + file.name + '”. If it’s password protected, save a copy without the password first.');
      }
      if (!workbook.SheetNames || !workbook.SheetNames.length) {
        throw new Error('That file has no sheets in it.');
      }
      resetFile();
      state.file = file;
      state.workbook = workbook;
      state.sent = false;
      fillSheetSelect();
      useSheet(guessSheet(workbook));
      showFileCard();
      goTo(1);
    }).catch(function (error) {
      showAlert('error', error.message || 'We couldn’t read that file.');
    }).then(function () {
      el.dropzone.classList.remove('is-reading');
    });
  }

  function readAsArrayBuffer(file) {
    if (file.arrayBuffer) return file.arrayBuffer();
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { reject(new Error('We couldn’t read that file.')); };
      reader.readAsArrayBuffer(file);
    });
  }

  // The first sheet that has any data, so a cover sheet doesn't win.
  function guessSheet(workbook) {
    for (var i = 0; i < workbook.SheetNames.length; i++) {
      var ref = workbook.Sheets[workbook.SheetNames[i]]['!ref'];
      if (ref) {
        var range = XLSX.utils.decode_range(ref);
        if (range.e.r > range.s.r) return workbook.SheetNames[i];
      }
    }
    return workbook.SheetNames[0];
  }

  // One cell as the text the user sees. Dates stored as real dates become
  // 'YYYY-MM-DDTHH:mm:ss' so the day/month order is never ambiguous.
  function cellText(cell) {
    if (!cell || cell.v === undefined || cell.v === null) return '';
    if (cell.t === 'e') return '';
    if (cell.t === 'b') return cell.v ? 'TRUE' : 'FALSE';
    if (cell.t === 'd' && cell.v instanceof Date) {
      return isoFromParts(cell.v.getUTCFullYear(), cell.v.getUTCMonth() + 1, cell.v.getUTCDate(), cell.v.getUTCHours(), cell.v.getUTCMinutes(), cell.v.getUTCSeconds());
    }
    if (cell.t === 'n') {
      if (cell.z && XLSX.SSF && XLSX.SSF.is_date && XLSX.SSF.is_date(cell.z)) {
        var parts = XLSX.SSF.parse_date_code(cell.v);
        if (parts) {
          if (cell.v < 1) return pad(parts.H) + ':' + pad(parts.M) + ':' + pad(Math.round(parts.S));
          return isoFromParts(parts.y, parts.m, parts.d, parts.H, parts.M, Math.round(parts.S));
        }
      }
      return String(cell.v);
    }
    return String(cell.v).trim();
  }

  function isoFromParts(y, m, d, H, M, S) {
    if (S === 60) { S = 59; }
    return y + '-' + pad(m) + '-' + pad(d) + 'T' + pad(H) + ':' + pad(M) + ':' + pad(S);
  }

  function sheetToMatrix(sheet) {
    if (!sheet || !sheet['!ref']) return [];
    var range = XLSX.utils.decode_range(sheet['!ref']);
    var rows = [];
    for (var r = range.s.r; r <= range.e.r; r++) {
      var row = [];
      for (var c = range.s.c; c <= range.e.c; c++) {
        row.push(cellText(sheet[XLSX.utils.encode_cell({ r: r, c: c })]));
      }
      rows.push(row);
    }
    return rows;
  }

  function fillSheetSelect() {
    el.sheetSelect.innerHTML = '';
    state.workbook.SheetNames.forEach(function (name) {
      var option = make('option', '', name);
      option.value = name;
      el.sheetSelect.appendChild(option);
    });
    el.sheetField.hidden = state.workbook.SheetNames.length < 2;
  }

  function useSheet(name) {
    state.sheetName = name;
    el.sheetSelect.value = name;
    state.matrix = sheetToMatrix(state.workbook.Sheets[name]);
    state.mapping = {};
    state.autoMapped = {};
    state.checked = null;
    setHeaderRow(detectHeaderRow(state.matrix));
    showFileCard();
  }

  function resetFile() {
    state.file = null;
    state.workbook = null;
    state.matrix = [];
    state.dataRows = [];
    state.headers = [];
    state.mapping = {};
    state.autoMapped = {};
    state.checked = null;
    state.step = 1;
  }

  function showFileCard() {
    var has = !!state.file;
    el.fileCard.hidden = !has;
    el.dropzone.hidden = has;
    if (!has) return;
    $('[data-file-name]').textContent = state.file.name;
    $('[data-file-type]').textContent = (extensionOf(state.file.name) || 'file').toUpperCase();
    $('[data-file-meta]').textContent = formatBytes(state.file.size) + ' · ' + plural(state.dataRows.length, 'row') + ' found' +
      (state.workbook.SheetNames.length > 1 ? ' on “' + state.sheetName + '”' : '');
    updateNav();
  }

  /* ===========================================================================
   * 3. Matching columns
   * ========================================================================= */

  var ALL_ALIASES = {};
  IMPORT_FIELDS.forEach(function (f) { f.names.forEach(function (n) { ALL_ALIASES[n] = true; }); });

  // The header row is the one in the first rows with the most recognizable
  // names (broker exports often start with a few lines of account info).
  function detectHeaderRow(matrix) {
    var best = -1;
    var bestScore = 0;
    for (var i = 0; i < Math.min(matrix.length, HEADER_SCAN_ROWS); i++) {
      var score = 0;
      matrix[i].forEach(function (cell) {
        if (cell && ALL_ALIASES[norm(cell)]) score += 1;
      });
      if (score > bestScore) { best = i; bestScore = score; }
    }
    if (bestScore >= 2) return best;

    // Nothing recognized: the first row with at least two filled cells.
    for (var j = 0; j < Math.min(matrix.length, HEADER_SCAN_ROWS); j++) {
      var filled = matrix[j].filter(function (cell) { return cell !== ''; }).length;
      if (filled >= 2) return j;
    }
    return 0;
  }

  function setHeaderRow(index) {
    state.headerRow = Math.max(0, Math.min(index, Math.max(0, state.matrix.length - 1)));
    el.headerRow.max = String(Math.max(1, state.matrix.length));
    el.headerRow.value = String(state.headerRow + 1);

    var width = state.matrix.reduce(function (max, row) { return Math.max(max, row.length); }, 0);
    var header = state.matrix[state.headerRow] || [];
    var seen = {};
    state.headers = [];
    for (var c = 0; c < width; c++) {
      var text = (header[c] || '').trim() || 'Column ' + columnName(c);
      var base = text;
      var count = 2;
      while (seen[text.toLowerCase()]) { text = base + ' (' + count + ')'; count += 1; }
      seen[text.toLowerCase()] = true;
      state.headers.push(text);
    }

    state.dataRows = [];
    for (var r = state.headerRow + 1; r < state.matrix.length; r++) {
      state.dataRows.push({ n: r + 1, cells: state.matrix[r] });
    }
    state.mapping = {};
    state.autoMapped = {};
    state.checked = null;
    autoMap();
  }

  // Best guess for each field. Exact names beat partial ones, and a column is used once.
  function autoMap() {
    var candidates = [];
    state.headers.forEach(function (header, col) {
      var n = norm(header);
      if (!n || /^column[a-z]+$/.test(n)) return;
      IMPORT_FIELDS.forEach(function (field) {
        field.names.forEach(function (alias, rank) {
          var score = 0;
          if (n === alias) score = 100 - Math.min(rank, 40);
          else if (alias.length >= 5 && n.indexOf(alias) === 0) score = 55;
          else if (alias.length >= 6 && n.indexOf(alias) !== -1) score = 40;
          if (score) candidates.push({ field: field.key, col: col, score: score });
        });
      });
    });
    candidates.sort(function (a, b) { return b.score - a.score; });

    var usedCols = {};
    candidates.forEach(function (c) {
      if (state.mapping[c.field] !== undefined || usedCols[c.col]) return;
      state.mapping[c.field] = c.col;
      state.autoMapped[c.field] = true;
      usedCols[c.col] = true;
    });

    // "Date" and "Time" in two columns: the time column only helps when the date is date-only.
    if (state.mapping.executed_time !== undefined && state.mapping.executed_at === undefined) {
      state.mapping.executed_at = state.mapping.executed_time;
      state.autoMapped.executed_at = true;
      delete state.mapping.executed_time;
      delete state.autoMapped.executed_time;
    }
    // Only keep a separate time column if the date column does not already carry a time.
    if (state.mapping.executed_time !== undefined && state.mapping.executed_at !== undefined) {
      var sample = firstValues(state.mapping.executed_at, 5);
      var hasTime = sample.length && sample.every(function (v) { return /\d{1,2}:\d{2}/.test(v); });
      if (hasTime) { delete state.mapping.executed_time; delete state.autoMapped.executed_time; }
    }
  }

  function firstValues(col, count) {
    var values = [];
    for (var i = 0; i < state.dataRows.length && values.length < count; i++) {
      var v = (state.dataRows[i].cells[col] || '').trim();
      if (v) values.push(v);
    }
    return values;
  }

  function buildMapScreen() {
    ['core', 'extra'].forEach(function (group) {
      var list = $('[data-map-list="' + group + '"]');
      list.innerHTML = '';
      IMPORT_FIELDS.filter(function (f) { return f.group === group; }).forEach(function (field) {
        list.appendChild(mapRow(field));
      });
    });
    renderLeftovers();
  }

  function mapRow(field) {
    var li = make('li', 'map-row');
    li.dataset.field = field.key;

    var label = make('div', 'map-row__label');
    var name = make('span', 'map-row__name', field.label);
    label.appendChild(name);
    if (field.required) label.appendChild(make('span', 'pill pill--required', 'Required'));
    label.appendChild(make('span', 'map-row__hint', field.hint));
    li.appendChild(label);

    var selectId = 'map-' + field.key;
    var selectWrap = make('div', 'map-row__control');
    var select = make('select', 'select');
    select.id = selectId;
    select.setAttribute('aria-label', 'Column for ' + field.label);
    var none = make('option', '', field.required ? 'Pick a column…' : 'Not in my sheet');
    none.value = '';
    select.appendChild(none);
    state.headers.forEach(function (header, col) {
      var option = make('option', '', header);
      option.value = String(col);
      select.appendChild(option);
    });
    select.value = state.mapping[field.key] === undefined ? '' : String(state.mapping[field.key]);
    select.addEventListener('change', function () {
      if (select.value === '') delete state.mapping[field.key];
      else state.mapping[field.key] = Number(select.value);
      delete state.autoMapped[field.key];
      state.checked = null;
      refreshMapRow(li, field);
      renderLeftovers();
      updateNav();
    });
    selectWrap.appendChild(select);
    li.appendChild(selectWrap);

    li.appendChild(make('div', 'map-row__sample'));
    li.appendChild(make('span', 'map-row__state'));
    refreshMapRow(li, field);
    return li;
  }

  function refreshMapRow(li, field) {
    var col = state.mapping[field.key];
    var sample = li.querySelector('.map-row__sample');
    var badge = li.querySelector('.map-row__state');
    sample.innerHTML = '';

    li.classList.toggle('is-missing', col === undefined && field.required);
    li.classList.toggle('is-mapped', col !== undefined);

    if (col === undefined) {
      badge.className = 'map-row__state ' + (field.required ? 'is-pick' : 'is-skip');
      badge.textContent = field.required ? 'Needs a column' : 'Skipped';
      return;
    }
    firstValues(col, 3).forEach(function (value) {
      sample.appendChild(make('span', 'sample-chip', value.length > 22 ? value.slice(0, 21) + '…' : value));
    });
    if (!sample.children.length) sample.appendChild(make('span', 'sample-chip sample-chip--empty', 'empty'));
    badge.className = 'map-row__state ' + (state.autoMapped[field.key] ? 'is-auto' : 'is-set');
    badge.textContent = state.autoMapped[field.key] ? 'Matched' : 'Set by you';
  }

  function renderLeftovers() {
    var list = $('[data-leftovers]');
    list.innerHTML = '';
    var used = {};
    Object.keys(state.mapping).forEach(function (key) { used[state.mapping[key]] = true; });
    state.headers.forEach(function (header, col) {
      if (used[col]) return;
      // A column with nothing in it isn't worth mentioning.
      if (!firstValues(col, 1).length) return;
      list.appendChild(make('li', 'leftovers__item', header));
    });
    $('[data-leftovers-empty]').hidden = list.children.length > 0;
  }

  // What stops the user from leaving step 2. Returns a message or ''.
  function mappingProblem() {
    var missing = IMPORT_FIELDS.filter(function (f) { return f.required && state.mapping[f.key] === undefined; });
    if (missing.length) {
      return 'Pick a column for ' + missing.map(function (f) { return f.label.toLowerCase(); }).join(', ') + '.';
    }
    var byCol = {};
    var clash = '';
    Object.keys(state.mapping).forEach(function (key) {
      var col = state.mapping[key];
      if (byCol[col]) clash = '“' + state.headers[col] + '” is matched to both ' + FIELD_BY_KEY[byCol[col]].label.toLowerCase() + ' and ' + FIELD_BY_KEY[key].label.toLowerCase() + '.';
      byCol[col] = key;
    });
    return clash;
  }

  /* ===========================================================================
   * 4. Light checks
   * Only "is it filled" and "does it read as a number or a date". What a row
   * means as a trade is decided on the server.
   * ========================================================================= */

  function toNumber(text) {
    var t = String(text).trim();
    if (!t) return NaN;
    var negative = /^\(.*\)$/.test(t) || /^-/.test(t);
    t = t.replace(/[()\s$€£,]/g, '').replace(/^[-+]/, '');
    if (!/^\d*\.?\d+(e[-+]?\d+)?$/i.test(t)) return NaN;
    var n = Number(t);
    return negative ? -n : n;
  }

  // Does this text read as a date? Honors the user's day/month setting.
  function readsAsDate(text, order) {
    var t = String(text).trim();
    if (!t) return false;
    if (/^\d{4}-\d{1,2}-\d{1,2}([T ]\d{1,2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?$/.test(t)) return order === 'auto' || order === 'ymd';
    var m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2}|\d{4})(?:[ T,]+\d{1,2}:\d{2}.*)?$/.exec(t);
    if (m) {
      var a = Number(m[1]);
      var b = Number(m[2]);
      if (order === 'mdy') return a >= 1 && a <= 12 && b >= 1 && b <= 31;
      if (order === 'dmy') return b >= 1 && b <= 12 && a >= 1 && a <= 31;
      if (order === 'ymd') return false;
      return (a <= 12 && b <= 31) || (b <= 12 && a <= 31);
    }
    // "Mar 14, 2026 9:31 AM", "14 March 2026"
    if (/[a-z]{3}/i.test(t) && /\d{4}/.test(t)) return !Number.isNaN(Date.parse(t));
    return false;
  }

  function readsAsTime(text) {
    return /^\d{1,2}:\d{2}(:\d{2})?(\.\d+)?\s*([ap]\.?m\.?)?$/i.test(String(text).trim());
  }

  function currentSettings() {
    return {
      broker_account_id: $('#import-account').value || null,
      broker_hint: $('#import-broker').value || null,
      time_zone: el.timezone.value || null,
      date_order: $('#import-date-order').value || 'auto'
    };
  }

  function cell(row, key) {
    var col = state.mapping[key];
    return col === undefined ? '' : (row.cells[col] || '').trim();
  }

  // Looks at every data row once. Each row gets a status:
  //   ignored  blank or a stray note (fewer than two filled cells)
  //   error    something we can't read, so it would be left out
  //   warn     importable, but worth a look
  //   ok       fine
  function checkRows() {
    var settings = currentSettings();
    var hasSide = state.mapping.side !== undefined;
    var sawNegative = false;
    var symbols = {};
    var results = [];
    var counts = { ok: 0, warn: 0, error: 0, ignored: 0 };
    var reasons = {};

    function note(list, text) {
      list.push(text);
    }

    state.dataRows.forEach(function (row) {
      var filled = row.cells.filter(function (c) { return String(c).trim() !== ''; }).length;
      if (filled < 2) {
        counts.ignored += 1;
        results.push({ row: row, status: 'ignored', errors: [], warnings: [] });
        return;
      }

      var errors = [];
      var warnings = [];

      var symbol = cell(row, 'symbol');
      if (!symbol) note(errors, 'Symbol is empty');
      else symbols[symbol.toUpperCase()] = true;

      var when = cell(row, 'executed_at');
      var time = cell(row, 'executed_time');
      if (!when) note(errors, 'Date is empty');
      else if (!readsAsDate(when, settings.date_order)) {
        if (readsAsTime(when) && state.mapping.executed_time === undefined) note(errors, 'Only a time, no date');
        else note(errors, '“' + clip(when) + '” doesn’t read as a date' + (settings.date_order !== 'auto' ? ' in the format you picked' : ''));
      }
      if (time && !readsAsTime(time) && !readsAsDate(time, 'auto')) note(warnings, 'Time “' + clip(time) + '” is odd');

      var qtyText = cell(row, 'quantity');
      var qty = toNumber(qtyText);
      if (!qtyText) note(errors, 'Quantity is empty');
      else if (Number.isNaN(qty)) note(errors, 'Quantity “' + clip(qtyText) + '” isn’t a number');
      else if (qty === 0) note(errors, 'Quantity is 0');
      else if (qty < 0) sawNegative = true;

      var priceText = cell(row, 'price');
      var price = toNumber(priceText);
      if (!priceText) note(errors, 'Price is empty');
      else if (Number.isNaN(price)) note(errors, 'Price “' + clip(priceText) + '” isn’t a number');
      else if (price < 0) note(errors, 'Price is negative');

      if (hasSide) {
        var side = cell(row, 'side');
        if (!side) note(errors, 'Buy or sell is empty');
        else if (!SIDE_WORDS.test(side)) note(warnings, '“' + clip(side) + '” isn’t a buy or sell we recognize');
      }

      var fees = cell(row, 'fees');
      if (fees && Number.isNaN(toNumber(fees))) note(warnings, 'Fees “' + clip(fees) + '” isn’t a number');
      var strike = cell(row, 'strike');
      if (strike && Number.isNaN(toNumber(strike))) note(warnings, 'Strike “' + clip(strike) + '” isn’t a number');
      var expiry = cell(row, 'expiration_date');
      if (expiry && !readsAsDate(expiry, settings.date_order)) note(warnings, 'Expiration “' + clip(expiry) + '” doesn’t read as a date');

      var status = errors.length ? 'error' : (warnings.length ? 'warn' : 'ok');
      counts[status] += 1;
      errors.concat(warnings).forEach(function (text) {
        var key = text.replace(/“[^”]*”/g, '“…”');
        reasons[key] = (reasons[key] || 0) + 1;
      });
      results.push({ row: row, status: status, errors: errors, warnings: warnings });
    });

    var notes = [];
    if (!hasSide && counts.ok + counts.warn > 0 && !sawNegative) {
      notes.push('There’s no buy/sell column and no negative quantities, so every row would look like a buy. Match a buy or sell column in the last step if you have one.');
    }
    if (counts.ignored) notes.push(plural(counts.ignored, 'blank or note row') + ' skipped automatically.');
    if (state.dataRows.length > MAX_ROWS) notes.push('Large sheet: only the first ' + MAX_ROWS.toLocaleString() + ' rows will be read.');

    state.checked = {
      results: results,
      counts: counts,
      symbols: Object.keys(symbols).length,
      reasons: reasons,
      notes: notes
    };
  }

  function clip(text) {
    return text.length > 24 ? text.slice(0, 23) + '…' : text;
  }

  /* ===========================================================================
   * 5. Payload (shape documented in assets/js/lib/server.js)
   * ========================================================================= */

  function buildPayload() {
    var settings = currentSettings();
    var saveMapping = $('#import-save-mapping').checked;
    var keepFile = $('#import-keep-file').checked;

    var mapping = {};
    Object.keys(state.mapping).forEach(function (key) {
      mapping[key] = state.headers[state.mapping[key]];
    });

    // Rows that need a look are always left out; send() makes the user agree to that first.
    var included = state.checked.results.filter(function (r) {
      return r.status === 'ok' || r.status === 'warn';
    }).slice(0, MAX_ROWS);

    var rows = included.map(function (r) {
      var values = {};
      Object.keys(state.mapping).forEach(function (key) {
        values[key] = (r.row.cells[state.mapping[key]] || '').trim();
      });
      var raw = {};
      state.headers.forEach(function (header, col) {
        raw[header] = (r.row.cells[col] || '').trim();
      });
      return { row_number: r.row.n, values: values, raw: raw };
    });

    var counts = state.checked.counts;
    return {
      schema_version: 1,
      kind: 'trade_import',
      time_zone: settings.time_zone,
      source: {
        file_name: state.file.name,
        file_size: state.file.size,
        file_type: extensionOf(state.file.name),
        sheet_name: state.sheetName,
        sheet_count: state.workbook.SheetNames.length,
        header_row: state.headerRow + 1,
        headers: state.headers.slice(),
        broker_hint: settings.broker_hint
      },
      settings: {
        broker_account_id: settings.broker_account_id,
        date_order: settings.date_order,
        keep_original_file: keepFile
      },
      mapping: mapping,
      save_mapping_as: saveMapping ? ($('#import-mapping-name').value.trim() || 'My layout') : null,
      rows: rows,
      summary: {
        rows_read: state.dataRows.length,
        rows_included: rows.length,
        rows_skipped: state.dataRows.length - rows.length
      }
    };
  }

  function send() {
    var counts = state.checked.counts;
    var skipBox = $('#import-skip-problems');
    if (counts.error && !skipBox.checked) {
      showAlert('error', 'Tick the box to leave out the ' + plural(counts.error, 'row') + ' that need a look, or go back and fix them.');
      skipBox.focus();
      return;
    }
    if (!(counts.ok + counts.warn)) return;

    var button = $('[data-action="send"]');
    var payload = buildPayload();
    var originalFile = payload.settings.keep_original_file ? state.file : null;
    clearAlert();
    button.disabled = true;
    button.classList.add('is-busy');

    deps.submitImport(payload, originalFile).then(function (result) {
      state.sent = true;
      showResult(result, payload);
    }, function (error) {
      button.disabled = false;
      showAlert('error', (error && error.message) || 'The import didn’t go through. Try again.');
    }).then(function () {
      button.classList.remove('is-busy');
    });
  }

  function showResult(result, payload) {
    var box = $('[data-result]');
    var text = $('[data-result-text]');
    var sticker = $('[data-result-sticker]');
    var actions = $('[data-result-actions]');
    actions.innerHTML = '';
    box.hidden = false;
    box.classList.toggle('result--wip', result.status === 'not_connected');

    if (result.status === 'not_connected') {
      sticker.textContent = 'Almost';
      text.textContent = 'Your file was read and packed, but TradeLab’s servers aren’t connected to this page yet, so nothing was imported. You can download the payload to look at it.';
      var download = make('button', 'btn btn--secondary btn--sm', 'Download payload (JSON)');
      download.type = 'button';
      download.addEventListener('click', function () { downloadText('tradelab-import-payload.json', JSON.stringify(payload, null, 2), 'application/json'); });
      actions.appendChild(download);
      $('[data-action="send"]').disabled = false;
    } else {
      sticker.textContent = 'Done!';
      text.textContent = plural(payload.summary.rows_included, 'row') + ' sent. They’ll show up in your trade log once they’re processed.';
      var link = make('a', 'btn btn--primary btn--sm', 'Go to my trades');
      link.href = deps.tradesHref + '?imported=1';
      actions.appendChild(link);
      $('[data-action="send"]').hidden = true;
    }
    box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function downloadText(name, text, type) {
    var url = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  var TEMPLATE_CSV = [
    'Date/Time,Symbol,Side,Quantity,Price,Fees',
    '2026-03-02 09:31:12,AAPL,Buy,100,212.40,1.00',
    '2026-03-02 11:05:47,AAPL,Sell,100,214.15,1.00',
    '2026-03-03 10:12:03,TSLA,Sell,50,238.90,1.00',
    '2026-03-03 13:44:30,TSLA,Buy,50,235.10,1.00'
  ].join('\r\n') + '\r\n';

  /* ===========================================================================
   * 6. Screens
   * ========================================================================= */

  function goTo(step) {
    state.step = step;
    el.steps.forEach(function (panel) { panel.hidden = Number(panel.dataset.step) !== step; });
    el.tabs.forEach(function (tab) {
      var n = Number(tab.dataset.stepTab);
      tab.classList.toggle('is-current', n === step);
      tab.classList.toggle('is-done', n < step);
      if (n === step) tab.setAttribute('aria-current', 'step');
      else tab.removeAttribute('aria-current');
      tab.querySelector('.import-steps__num').textContent = n < step ? '✓' : String(n);
    });
    clearAlert();

    if (step === 2) buildMapScreen();
    if (step === 3) buildReviewScreen();
    if (step === 4) buildConfirmScreen();

    updateNav();
    var heading = $('[data-step="' + step + '"] [tabindex="-1"]');
    if (heading && step > 1) {
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  }

  function updateNav() {
    el.back.hidden = state.step === 1;
    el.next.hidden = state.step === 4;
    var ready = !!state.file;
    var note = '';
    if (state.step === 1) {
      note = ready ? '' : 'Pick a file to start.';
      el.next.disabled = !ready;
    } else if (state.step === 2) {
      note = mappingProblem();
      el.next.disabled = !!note;
    } else if (state.step === 3) {
      var counts = state.checked ? state.checked.counts : null;
      var importable = counts ? counts.ok + counts.warn : 0;
      el.next.disabled = !importable;
      note = counts && !importable ? 'No rows can be imported yet. Go back and check your columns.' : '';
    }
    el.note.textContent = note;
  }

  /* Step 3 ------------------------------------------------------------------ */

  function reviewColumns() {
    var keys = IMPORT_FIELDS.filter(function (f) { return state.mapping[f.key] !== undefined; }).map(function (f) { return f.key; });
    return keys.slice(0, 8);
  }

  function buildReviewScreen() {
    checkRows();
    var checked = state.checked;
    $('[data-tile="read"]').textContent = (checked.counts.ok + checked.counts.warn + checked.counts.error).toLocaleString();
    $('[data-tile="ready"]').textContent = (checked.counts.ok + checked.counts.warn).toLocaleString();
    $('[data-tile="errors"]').textContent = checked.counts.error.toLocaleString();
    $('[data-tile="symbols"]').textContent = checked.symbols.toLocaleString();
    $('[data-tile="errors"]').closest('.tile').classList.toggle('is-quiet', checked.counts.error === 0);

    var summary = $('[data-issue-summary]');
    summary.innerHTML = '';
    var lines = checked.notes.map(function (text) { return { text: text, count: 0 }; });
    Object.keys(checked.reasons).sort(function (a, b) { return checked.reasons[b] - checked.reasons[a]; }).slice(0, 5).forEach(function (reason) {
      lines.push({ text: reason, count: checked.reasons[reason] });
    });
    lines.forEach(function (line) {
      var li = make('li', 'issue-summary__item');
      if (line.count) li.appendChild(make('b', '', line.count.toLocaleString() + '×'));
      li.appendChild(document.createTextNode(' ' + line.text));
      summary.appendChild(li);
    });
    summary.hidden = !lines.length;

    el.reviewHead.innerHTML = '';
    var tr = make('tr');
    tr.appendChild(make('th', '', 'Row'));
    reviewColumns().forEach(function (key) {
      var th = make('th', FIELD_BY_KEY[key].key === 'quantity' || key === 'price' || key === 'fees' ? 'is-numeric' : '', FIELD_BY_KEY[key].label);
      tr.appendChild(th);
    });
    tr.appendChild(make('th', '', 'Check'));
    el.reviewHead.appendChild(tr);

    state.filter = 'all';
    $('#filter-all').checked = true;
    state.shown = PAGE_SIZE;
    renderReviewRows();
  }

  function renderReviewRows() {
    var results = state.checked.results.filter(function (r) {
      if (r.status === 'ignored') return false;
      return state.filter === 'all' || r.status === 'error' || r.status === 'warn';
    });
    el.reviewBody.innerHTML = '';
    var keys = reviewColumns();
    results.slice(0, state.shown).forEach(function (r) {
      var tr = make('tr', 'is-' + r.status);
      tr.appendChild(make('td', 'review__rownum', String(r.row.n)));
      keys.forEach(function (key) {
        var td = make('td', ['quantity', 'price', 'fees'].indexOf(key) !== -1 ? 'is-numeric' : '', cell(r.row, key));
        if (!td.textContent) { td.textContent = '—'; td.classList.add('is-empty'); }
        tr.appendChild(td);
      });
      var status = make('td', 'review__check');
      if (r.status === 'ok') {
        status.appendChild(make('span', 'badge badge--gain', 'Ready'));
      } else {
        status.appendChild(make('span', 'badge ' + (r.status === 'error' ? 'badge--loss' : 'badge--warning'), r.status === 'error' ? 'Skip' : 'Check'));
        status.appendChild(make('span', 'review__why', r.errors.concat(r.warnings).join('. ')));
      }
      tr.appendChild(status);
      el.reviewBody.appendChild(tr);
    });
    if (!results.length) {
      var empty = make('tr');
      var td = make('td', 'review__none', state.filter === 'all' ? 'No rows to show.' : 'Nothing needs a look. Every row is ready.');
      td.colSpan = keys.length + 2;
      empty.appendChild(td);
      el.reviewBody.appendChild(empty);
    }
    $('[data-review-count]').textContent = 'Showing ' + Math.min(state.shown, results.length).toLocaleString() + ' of ' + results.length.toLocaleString();
    el.showMore.hidden = results.length <= state.shown;
  }

  /* Step 4 ------------------------------------------------------------------ */

  function buildConfirmScreen() {
    var counts = state.checked.counts;
    var importable = counts.ok + counts.warn;
    var settings = currentSettings();
    var accountSelect = $('#import-account');

    $('[data-receipt="rows"]').textContent = importable.toLocaleString();
    $('[data-send-count]').textContent = importable.toLocaleString();
    $('[data-receipt="file"]').textContent = state.file.name;
    $('[data-receipt="sheet"]').textContent = state.sheetName;
    $('[data-receipt="account"]').textContent = accountSelect.options[accountSelect.selectedIndex].text;
    $('[data-receipt="timezone"]').textContent = settings.time_zone || 'Your time zone';
    $('[data-receipt="columns"]').textContent = Object.keys(state.mapping).length + ' of ' + state.headers.length;
    $('[data-receipt-row="skipped"]').hidden = !counts.error;
    $('[data-receipt="skipped"]').textContent = plural(counts.error, 'row') + ' that need a look';

    var skipField = $('[data-skip-field]');
    skipField.hidden = !counts.error;
    $('[data-skip-count]').textContent = counts.error.toLocaleString();
    $('#import-skip-problems').checked = false;
    $('[data-result]').hidden = true;
    $('[data-action="send"]').hidden = false;
    $('[data-action="send"]').disabled = false;
  }

  /* Wiring ------------------------------------------------------------------ */

  function populateTimeZones() {
    var zones = [];
    try { zones = Intl.supportedValuesOf('timeZone'); } catch (e) { zones = []; }
    var mine = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (mine && zones.indexOf(mine) === -1) zones.unshift(mine);
    if (!zones.length) zones = mine ? [mine] : ['UTC'];
    if (zones.indexOf('UTC') === -1) zones.push('UTC');
    zones.forEach(function (zone) {
      var option = make('option', '', zone.replace(/_/g, ' '));
      option.value = zone;
      el.timezone.appendChild(option);
    });
    el.timezone.value = mine || zones[0];
  }

  function pickFile(files) {
    if (!files || !files.length) return;
    if (files.length > 1) showAlert('info', 'One file at a time. We used “' + files[0].name + '”.');
    readFile(files[0]);
  }

  el.fileInput.addEventListener('change', function () {
    var files = el.fileInput.files;
    pickFile(files);
    el.fileInput.value = '';
  });

  ['dragenter', 'dragover'].forEach(function (name) {
    el.dropzone.addEventListener(name, function (event) {
      event.preventDefault();
      el.dropzone.classList.add('is-dragover');
    });
  });
  ['dragleave', 'drop'].forEach(function (name) {
    el.dropzone.addEventListener(name, function () { el.dropzone.classList.remove('is-dragover'); });
  });
  el.dropzone.addEventListener('drop', function (event) {
    event.preventDefault();
    pickFile(event.dataTransfer && event.dataTransfer.files);
  });
  // A file dropped beside the zone should not make the browser open it.
  ['dragover', 'drop'].forEach(function (name) {
    window.addEventListener(name, function (event) { event.preventDefault(); }, { signal: deps.signal });
  });

  el.sheetSelect.addEventListener('change', function () { useSheet(el.sheetSelect.value); });

  el.headerRow.addEventListener('change', function () {
    var n = Math.floor(Number(el.headerRow.value));
    if (!(n >= 1)) n = 1;
    setHeaderRow(n - 1);
    buildMapScreen();
    updateNav();
  });

  $('#import-date-order').addEventListener('change', function () { state.checked = null; });
  el.timezone.addEventListener('change', function () { state.checked = null; });

  $all('input[name="review_filter"]').forEach(function (radio) {
    radio.addEventListener('change', function () {
      state.filter = radio.value;
      state.shown = PAGE_SIZE;
      renderReviewRows();
    });
  });

  $('#import-save-mapping').addEventListener('change', function (event) {
    var field = $('[data-mapping-name-field]');
    field.hidden = !event.target.checked;
    if (event.target.checked) $('#import-mapping-name').focus();
  });

  root.addEventListener('click', function (event) {
    var action = event.target.closest('[data-action]');
    if (!action) return;
    var name = action.dataset.action;

    if (name === 'remove-file') {
      resetFile();
      showFileCard();
      goTo(1);
    } else if (name === 'download-template') {
      event.preventDefault();
      downloadText('tradelab-starter-sheet.csv', TEMPLATE_CSV, 'text/csv');
    } else if (name === 'show-more') {
      state.shown += PAGE_SIZE;
      renderReviewRows();
    } else if (name === 'back') {
      goTo(Math.max(1, state.step - 1));
    } else if (name === 'next') {
      if (state.step === 2) {
        var problem = mappingProblem();
        if (problem) { showAlert('error', problem); return; }
      }
      goTo(Math.min(4, state.step + 1));
    } else if (name === 'send') {
      send();
    }
  });

  populateTimeZones();
  updateNav();
}
