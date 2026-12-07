export function formatUsd(cents: number): string {
  const sign = cents < 0 ? '−' : '';
  const abs = Math.abs(Math.round(cents));
  const dollars = Math.floor(abs / 100);
  const rem = abs % 100;
  const grouped = dollars.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}$${grouped},${rem.toString().padStart(2, '0')}`;
}

export function formatBtc(sats: number): string {
  const sign = sats < 0 ? '−' : '';
  const abs = Math.abs(sats) / 1e8;
  const [whole, frac = ''] = abs.toFixed(5).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}${grouped},${frac} BTC`;
}

export function formatR(value: number): string {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${Math.abs(value).toFixed(2)} R`;
}

export function parseBtc(text: string): number {
  const normalized = text.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalized)) return 0;
  const sats = Math.round(Number(normalized) * 1e8);
  return Number.isSafeInteger(sats) ? sats : 0;
}

export function dollarsToCents(text: string): number | null {
  const normalized = text.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 100);
}
