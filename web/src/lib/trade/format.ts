/** Display helpers for trade numbers. A missing value always shows as a dash. */

export type AssetClass = 'stock' | 'option' | 'future' | 'crypto';

const DASH = '—';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

// +$1,375.00 / -$170.00 / $0.00
export function formatMoney(value: number | null): string {
  if (value === null || Number.isNaN(value)) return DASH;
  const text = money.format(Math.abs(value));
  return value > 0 ? `+${text}` : value < 0 ? `-${text}` : text;
}

const priceFormats: Record<AssetClass, Intl.NumberFormat> = {
  stock: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 4 }),
  option: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 4 }),
  future: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 4 }),
  crypto: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 8 })
};

export function formatPrice(value: number | null, assetClass: AssetClass): string {
  if (value === null || Number.isNaN(value)) return DASH;
  return priceFormats[assetClass].format(value);
}

export function formatR(value: number | null): string {
  if (value === null || Number.isNaN(value)) return DASH;
  return `${value.toFixed(2)}R`;
}

// 0m, 45m, 1h 12m, 1d 1h
export function formatHold(minutes: number | null): string {
  if (minutes === null || Number.isNaN(minutes)) return DASH;
  const total = Math.round(minutes);
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const mins = total % 60;
  if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  return `${mins}m`;
}
