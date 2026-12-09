import { describe, expect, it } from 'vitest';
import { overBudgetHint } from '../selectors/budget';

describe('frase de quando passou do limite', () => {
  it('conta os dias que faltam pro mês virar', () => {
    expect(overBudgetHint(new Date(2026, 11, 9))).toBe('Faltam 22 dias pro mês virar: segure o que não for essencial.');
    expect(overBudgetHint(new Date(2026, 10, 29))).toBe('Falta 1 dia pro mês virar: segure o que não for essencial.');
  });
  it('no último dia, avisa que o mês novo começa amanhã', () => {
    expect(overBudgetHint(new Date(2026, 1, 28))).toBe('Amanhã começa um mês novo, com o limite zerado.');
  });
});
