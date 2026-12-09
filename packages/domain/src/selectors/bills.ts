import { toISODate } from '../dates';
import { round2 } from '../money';
import type { Account, Bill, Card } from '../types';
import { isCardId } from '../types';

export interface BillsSummary {
  pendingTotal: number;
  paidCount: number;
  count: number;
}

export function billsSummary(bills: Bill[]): BillsSummary {
  const pending = bills.filter((b) => !b.paid);
  return { pendingTotal: round2(pending.reduce((a, b) => a + b.amount, 0)), paidCount: bills.length - pending.length, count: bills.length };
}

/** Contas não pagas, ordenadas por vencimento. */
export const upcomingBills = (bills: Bill[]): Bill[] => bills.filter((b) => !b.paid).sort((a, b) => a.dueDay - b.dueDay);

export const billsTotal = (bills: Bill[]): number => round2(bills.reduce((a, b) => a + b.amount, 0));

/** Contas fixas cobradas num cartão (cobranças recorrentes da fatura), ordenadas por dia. */
export const cardBills = (bills: Bill[], cardId: string): Bill[] => bills.filter((b) => b.sourceId === cardId).sort((a, b) => a.dueDay - b.dueDay);

/** Nome de onde a conta é cobrada ("Cartão principal" / "Conta corrente"), ou null. */
export function billSourceName(bill: Bill, cards: Card[], accounts: Account[]): string | null {
  if (!bill.sourceId) return null;
  return (isCardId(bill.sourceId) ? cards.find((c) => c.id === bill.sourceId)?.name : accounts.find((a) => a.id === bill.sourceId)?.name) ?? null;
}

/** Um vencimento da lista "Próximas contas": fatura de cartão ou conta fixa. */
export interface DueItem {
  kind: 'invoice' | 'bill';
  id: string;
  /** "Fatura Inter" / "Internet" */
  title: string;
  amount: number;
  /** ISO do vencimento (conta fixa: no mês de `today`) */
  date: string;
  /** "vence 05 out" / "vence dia 5"; atrasado: "venceu 05 out" / "venceu dia 5" */
  label: string;
  /** vencimento antes de `today` e ainda não pago */
  overdue: boolean;
}

/**
 * Próximos vencimentos (faturas abertas e contas fixas não pagas), do mais urgente ao mais distante.
 * Atrasados vêm primeiro. Fatura: data de vencimento dela; conta fixa: o dia no mês atual.
 * Recebe faturas já com `dueDate`/`dueLabel` (ver `invoiceView`).
 */
export function nextDues(bills: Bill[], invoices: { id: string; cardName: string; total: number; dueDate: string; dueLabel: string }[], today: Date, limit = 2): DueItem[] {
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const todayIso = toISODate(today);
  const item = (kind: DueItem['kind'], id: string, title: string, amount: number, date: string, when: string): DueItem => {
    const overdue = date < todayIso;
    return { kind, id, title, amount, date, label: `${overdue ? 'venceu' : 'vence'} ${when}`, overdue };
  };
  const items: DueItem[] = [
    ...invoices.map((i) => item('invoice', i.id, `Fatura ${i.cardName}`.trim(), i.total, i.dueDate, i.dueLabel)),
    ...upcomingBills(bills).map((b) => item('bill', b.id, b.name, b.amount, toISODate(new Date(today.getFullYear(), today.getMonth(), Math.min(b.dueDay, lastDay))), `dia ${b.dueDay}`)),
  ];
  return items.sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title) : a.date < b.date ? -1 : 1)).slice(0, limit);
}
