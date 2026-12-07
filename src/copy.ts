import type { ExitReason } from './engine/trading';

export const EXIT_LABEL: Record<ExitReason, string> = {
  manual: 'Handmatig',
  stop_loss: 'Stop',
  take_profit: 'Target',
  liquidation: 'Liquidation',
};

export function dutchError(error: unknown): string {
  const message = error instanceof Error ? error.message : 'Mislukt.';
  if (message.startsWith('Insufficient')) return 'Te weinig cash voor deze size, fee en margin.';
  if (message.includes('stop below')) return 'Zet de stop onder de huidige prijs.';
  if (message.includes('stop above')) return 'Zet de stop boven de huidige prijs.';
  if (message.includes('target above')) return 'Zet de target boven de huidige prijs.';
  if (message.includes('target below')) return 'Zet de target onder de huidige prijs.';
  if (message.includes('0.0001')) return 'Size tussen 0,0001 en 1 BTC.';
  if (message.includes('another trade')) return 'Sluit eerst de open positie.';
  if (message.includes('working order') || message.includes('Cancel')) return 'Annuleer eerst de werkende limit.';
  if (message.includes('valid limit')) return 'Vul een geldige limit in.';
  if (message.includes('valid stop') || message.includes('take-profit')) return 'Prijs van stop of target is ongeldig.';
  if (message.includes('Invalid leverage')) return 'Leverage is 1×, 2× of 5×.';
  if (message.includes('level 5')) return 'Short opent op level 5.';
  if (message.includes('level 7')) return '2× opent op level 7.';
  if (message.includes('level 10')) return 'Limit orders openen op level 10.';
  if (message.includes('level 12')) return '5× opent op level 12.';
  if (message.includes('already closed')) return 'Deze trade is al dicht.';
  if (message.includes('40')) return 'Maximaal 40 tekeningen.';
  if (message.includes('too long')) return 'De notitie is te lang.';
  return message;
}
