import { describe, expect, it } from 'vitest';
import { cardsSummary } from '../selectors/cards';
import type { Card, Tx } from '../types';

const now = new Date(2026, 11, 9);
const card = (id: string, name: string, limit: number): Card => ({ id, name, last4: '0000', limit, closingDay: 28, dueDay: 5, gradientId: 'green' }) as Card;
const tx = (id: string, sourceId: string, amount: number, date = '2026-12-05'): Tx => ({ id, title: 'x', category: 'Comida', amount, date, sourceId });

describe('resumo de todos os cartões', () => {
  const cards = [card('c1', 'Inter', 3000), card('c2', 'Nubank', 2000), card('c3', 'Reserva', 1000)];
  const txs = [
    tx('a', 'c1', -600),
    tx('b', 'c2', -300),
    tx('c', 'c2', -100),
    tx('d', 'c1', -999, '2026-11-20'), // mês passado: fora
    tx('e', 'acc1', -50), // conta, não cartão: fora
    tx('f', 'c1', 80), // estorno/entrada no cartão: não soma
  ];

  it('soma o mês de todos os cartões e divide por cartão, do maior ao menor', () => {
    const s = cardsSummary(cards, txs, now);
    expect(s.total).toBe(1000);
    expect(s.parts).toEqual([
      { cardId: 'c1', name: 'Inter', amount: 600, pct: 60 },
      { cardId: 'c2', name: 'Nubank', amount: 400, pct: 40 },
      { cardId: 'c3', name: 'Reserva', amount: 0, pct: 0 },
    ]);
  });

  it('limite somado, disponível e % usado', () => {
    expect(cardsSummary(cards, txs, now)).toMatchObject({ limit: 6000, available: 5000, limitPct: 17 });
  });

  it('sem gastos: total zero e porcentagens zeradas', () => {
    const s = cardsSummary(cards, [], now);
    expect(s.total).toBe(0);
    expect(s.parts.every((p) => p.pct === 0)).toBe(true);
  });
});
