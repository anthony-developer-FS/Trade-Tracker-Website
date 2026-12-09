/**
 * Pair trade: which selections can be paired, and the words for the preview and for errors.
 * The matching and P&L happen on the server (POST /trades/pair); this only describes them.
 */
import type { PairPreview } from '#lib/api/trades-core.ts';
import { formatMoney } from './format.ts';

export function canPairSelection(ids: string[]): boolean {
  return ids.length >= 2 && ids.length <= 100;
}

export type PreviewView = { canPair: boolean; balanced: boolean; lines: string[] };

function pnlText(pnl: number | null | undefined): string {
  return pnl === null || pnl === undefined ? 'no P&L yet' : `a P&L of ${formatMoney(pnl)}`;
}

export function previewLines(preview: PairPreview): PreviewView {
  if (!preview.can_pair) return { canPair: false, balanced: false, lines: [preview.message] };
  const lines = [`Bought ${preview.bought}, sold ${preview.sold}.`];
  const balanced = preview.remaining_open_quantity === 0;
  if (balanced) {
    lines.push(`They become one closed trade with ${pnlText(preview.pnl)}.`);
  } else {
    lines.push(`${preview.matched} close as one trade with ${pnlText(preview.pnl)}.`);
    const what = preview.remaining_open_side === 'sell' ? 'sold' : 'bought';
    lines.push(`${preview.remaining_open_quantity} ${what} shares stay open as their own trade.`);
  }
  return { canPair: true, balanced, lines };
}

const ERRORS: Record<string, string> = {
  not_open: 'Only open trades can be paired.',
  mixed_instruments: 'These trades are different instruments. Pair trades of the same symbol (and for options the same strike, expiration and call or put).',
  mixed_accounts: 'These trades are in different accounts. Move them to the same account first.',
  incomplete_trades: 'Add the missing quantity or price to these trades first, then pair them.',
  already_paired: 'One of these trades was made by an earlier pairing. Unpair it first.',
  nothing_to_close: 'There is nothing to close: pair at least one buy with one sell.',
  not_found: 'One of these trades is gone. Refresh the page.'
};

export function pairErrorText(code: string, message: string): string {
  return ERRORS[code] ?? message;
}
