import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { NORMAL_HEADERS, recognizeBroker, schwabJsonToMatrix } from './broker-formats';

/** Minimal CSV reader for the fixtures (quotes, commas inside quotes, blank lines kept). */
function csv(name: string): string[][] {
  const text = readFileSync(new URL(`./fixtures/brokers/${name}`, import.meta.url), 'utf8').replace(/\r/g, '');
  return text.split('\n').map((line) => {
    const cells: string[] = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]!;
      if (quoted) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') quoted = false;
        else cur += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ',') { cells.push(cur); cur = ''; }
      else cur += ch;
    }
    cells.push(cur);
    return cells;
  });
}

/** Rows as { header: value } objects, header row excluded. */
function table(matrix: string[][]) {
  const [head, ...rest] = matrix;
  return rest.map((r) => Object.fromEntries(head!.map((h, i) => [h, r[i]])));
}

describe('recognizeBroker', () => {
  test('returns null for a sheet it does not know', () => {
    expect(recognizeBroker([['Foo', 'Bar'], ['1', '2']])).toBeNull();
    expect(recognizeBroker([])).toBeNull();
  });

  describe('Schwab', () => {
    const rec = recognizeBroker(csv('schwab.csv'))!;
    const rows = table(rec.matrix);

    test('is recognized and uses the shared column names', () => {
      expect(rec.broker).toBe('schwab');
      expect(rec.matrix[0]).toEqual(NORMAL_HEADERS);
    });

    test('keeps trades and drops interest, transfers, journals and the totals row', () => {
      expect(rows.map((r) => r.Action)).toEqual(['Buy', 'Buy to Close', 'Sell to Open', 'Sell', 'Buy']);
      expect(rec.skipped).toBe(3);
    });

    test('cleans money and quantities, reads the date', () => {
      const buy = rows[0]!;
      expect(buy).toMatchObject({ Date: '2025-06-20', Symbol: 'ABCD', Quantity: '80', Price: '0.4678', 'Asset class': 'stock' });
      const big = rows[4]!;
      expect(big).toMatchObject({ Quantity: '1019', Price: '11.50', Fees: '' });
      expect(rows[3]!.Fees).toBe('0.01');
    });

    test('splits option symbols into underlying, call/put, strike, expiration', () => {
      expect(rows[2]).toMatchObject({
        Symbol: 'ABCD', 'Asset class': 'option', 'Option type': 'call', Strike: '1.00', Expiration: '2025-05-16', Quantity: '3', Price: '0.10', Fees: '1.99'
      });
    });

    test('an expired short option becomes a buy to close at 0, dated the "as of" day', () => {
      expect(rows[1]).toMatchObject({ Date: '2025-05-16', Action: 'Buy to Close', Price: '0', Quantity: '3', 'Asset class': 'option' });
    });

    test('row numbers point at the original rows', () => {
      expect(rec.rowNumbers.slice(1)).toEqual([2, 3, 4, 5, 6]);
    });

    test('the JSON export reads the same as the CSV', () => {
      const json = readFileSync(new URL('./fixtures/brokers/schwab.json', import.meta.url), 'utf8');
      const fromJson = recognizeBroker(schwabJsonToMatrix(json)!)!;
      expect(fromJson.broker).toBe('schwab');
      expect(table(fromJson.matrix)).toEqual(rows);
    });

    test('schwabJsonToMatrix refuses anything else', () => {
      expect(schwabJsonToMatrix('not json')).toBeNull();
      expect(schwabJsonToMatrix('{"a":1}')).toBeNull();
    });
  });

  describe('Fidelity', () => {
    const rec = recognizeBroker(csv('fidelity.csv'))!;
    const rows = table(rec.matrix);

    test('is recognized past the blank preamble lines', () => {
      expect(rec.broker).toBe('fidelity');
      expect(rows).toHaveLength(4);
    });

    test('keeps buys and sells; drops reinvestments, dividends, transfers and the disclaimer', () => {
      expect(rows.map((r) => r.Action)).toEqual(['Buy', 'Sell', 'Buy', 'Sell to Open']);
      expect(rec.skipped).toBe(3);
    });

    test('sell quantities lose their minus sign, fees add up, dates are ISO', () => {
      expect(rows[1]).toMatchObject({ Date: '2024-10-31', Symbol: 'PLBY', Quantity: '80', Price: '1.2', Fees: '0.52' });
    });

    test('an empty Symbol falls back to the code in the action text, and says so', () => {
      expect(rows[2]!.Symbol).toBe('74843N106');
      expect(rec.notes.join(' ')).toMatch(/1 row.*code/i);
    });

    test('option rows are split out', () => {
      expect(rows[3]).toMatchObject({ Symbol: 'SOFI', 'Asset class': 'option', 'Option type': 'put', Strike: '12', Expiration: '2026-12-31', Quantity: '1', Fees: '0.68' });
    });
  });

  describe('thinkorswim', () => {
    const rec = recognizeBroker(csv('thinkorswim.csv'))!;
    const rows = table(rec.matrix);

    test('is recognized and reads the Account Trade History section only', () => {
      expect(rec.broker).toBe('thinkorswim');
      expect(rows).toHaveLength(5);
    });

    test('keeps the date and the time of day', () => {
      expect(rows.find((r) => r.Symbol === 'LX' && r.Action === 'Buy')!.Date).toBe('2024-10-02T06:33:32');
    });

    test('quantity is absolute, side comes from BUY/SELL', () => {
      const sell = rows.find((r) => r.Symbol === 'LX' && r.Action === 'Sell')!;
      expect(sell).toMatchObject({ Quantity: '100', Price: '4.362' });
    });

    test('fees come from the matching Cash Balance line', () => {
      expect(rows.find((r) => r.Symbol === 'LX' && r.Action === 'Sell')!.Fees).toBe('0.03');
      expect(rows.find((r) => r.Symbol === 'EVGO')!.Fees).toBe('');
    });

    test('an option fill gets call/put, strike, expiration and open/close', () => {
      expect(rows.find((r) => r.Symbol === 'SPY')).toMatchObject({
        Action: 'Buy to Open', 'Asset class': 'option', 'Option type': 'call', Strike: '560', Expiration: '2024-10-18', Price: '.50', Fees: '0.65'
      });
    });

    test('without a trade history section it falls back to the Cash Balance lines', () => {
      const cut = csv('thinkorswim.csv').filter((r) => !/^,\d/.test(r.join(',')) );
      const noHistory = cut.filter((r) => !['Account Trade History'].includes(r[0]!));
      const fb = recognizeBroker(noHistory)!;
      const fbRows = table(fb.matrix);
      expect(fb.broker).toBe('thinkorswim');
      expect(fbRows.map((r) => r.Symbol).sort()).toEqual(['EVGO', 'LX', 'LX', 'SPY']);
      expect(fbRows.find((r) => r.Symbol === 'SPY')).toMatchObject({ 'Option type': 'call', Strike: '560', Expiration: '2024-10-18', Action: 'Buy' });
    });
  });

  describe('Robinhood', () => {
    const rec = recognizeBroker(csv('robinhood.csv'))!;
    const rows = table(rec.matrix);

    test('is recognized; keeps trades, drops transfers, interest, card payments and the footer', () => {
      expect(rec.broker).toBe('robinhood');
      expect(rows.map((r) => r.Action)).toEqual(['Sell to Open', 'Buy to Close', 'Buy', 'Sell', 'Buy to Close', 'Sell to Open']);
      expect(rec.skipped).toBe(4);
    });

    test('options come from the description, the ticker from Instrument', () => {
      expect(rows[0]).toMatchObject({ Date: '2026-12-01', Symbol: 'SOFI', 'Asset class': 'option', 'Option type': 'put', Strike: '12.50', Expiration: '2026-12-31', Quantity: '1', Price: '0.26' });
    });

    test('fees are what is left between quantity x price and the amount', () => {
      expect(rows[0]!.Fees).toBe('0.03');
      expect(rows[1]!.Fees).toBe('0.02');
      expect(rows[2]!.Fees).toBe('');
    });

    test('stocks are plain buys and sells with the ticker', () => {
      expect(rows[2]).toMatchObject({ Symbol: 'TSLA', 'Asset class': 'stock', Quantity: '35', Price: '250.10' });
    });

    test('a short option that expired is closed at 0', () => {
      expect(rows[4]).toMatchObject({ Symbol: 'AAL', Action: 'Buy to Close', Price: '0', Date: '2026-11-20' });
    });
  });

  describe('cells that show only #### (a column too narrow when the file was saved)', () => {
    test('a #### date keeps the row, with the date left empty for the page to fill in', () => {
      const m = csv('schwab.csv');
      m[1]![0] = '########';
      const rows = table(recognizeBroker(m)!.matrix);
      expect(rows[0]).toMatchObject({ Date: '', Symbol: 'ABCD', Quantity: '80' });
    });

    test('a #### quantity or price comes out empty, not as text', () => {
      const m = csv('fidelity.csv');
      const head = m.findIndex((r) => r[0] === 'Run Date');
      m[head + 3]![6] = '#####';
      m[head + 3]![5] = '###';
      const rows = table(recognizeBroker(m)!.matrix);
      expect(rows[0]).toMatchObject({ Symbol: 'PLBY', Quantity: '', Price: '' });
    });
  });
});
