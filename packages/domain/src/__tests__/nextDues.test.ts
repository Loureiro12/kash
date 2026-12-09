import { describe, expect, it } from 'vitest';
import { nextDues } from '../selectors/bills';
import type { Bill } from '../types';

const today = new Date(2026, 10, 20); // 20/11/2026
const bill = (id: string, name: string, dueDay: number, paid = false): Bill => ({ id, name, amount: 100, dueDay, paid, category: 'Casa' });
const invoice = (id: string, cardName: string, dueDate: string, dueLabel: string) => ({ id, cardName, total: 900, dueDate, dueLabel });

describe('próximos vencimentos', () => {
  it('junta faturas e contas fixas por data, do mais urgente ao mais distante, sem as pagas', () => {
    const bills = [bill('b1', 'Aluguel', 25), bill('b2', 'Internet', 5), bill('b3', 'Academia', 22, true)];
    const invoices = [invoice('i1', 'Inter', '2026-11-28', '28 nov')];
    const items = nextDues(bills, invoices, today, 5);
    expect(items.map((i) => i.id)).toEqual(['b2', 'b1', 'i1']);
    // dia 5 já passou (hoje é 20): atrasada, vem primeiro
    expect(items[0]).toMatchObject({ kind: 'bill', title: 'Internet', date: '2026-11-05', label: 'venceu dia 5', overdue: true });
    expect(items[1]).toMatchObject({ label: 'vence dia 25', overdue: false });
    expect(items[2]).toMatchObject({ kind: 'invoice', title: 'Fatura Inter', amount: 900, label: 'vence 28 nov', overdue: false });
  });

  it('limita a quantidade (padrão 2) e ajusta o dia 31 ao fim do mês', () => {
    const items = nextDues([bill('b1', 'Cartão loja', 31), bill('b2', 'Luz', 10), bill('b3', 'Água', 12)], [], today);
    expect(items).toHaveLength(2);
    expect(items.map((i) => i.title)).toEqual(['Luz', 'Água']);
    expect(nextDues([bill('b1', 'Cartão loja', 31)], [], today)[0]!.date).toBe('2026-11-30');
  });

  it('sem nada a pagar devolve lista vazia', () => {
    expect(nextDues([bill('b1', 'Aluguel', 25, true)], [], today)).toEqual([]);
  });
});
