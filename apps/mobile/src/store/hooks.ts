/**
 * Hooks derivados — ponte entre o store e os seletores puros do domínio.
 * As telas consomem estes hooks e nunca recalculam regras de negócio.
 */
import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { activePlans, billSourceName, monthRecap, tagSummary, tagTotals, budgetSplit, categoryDetail, categoryColorMap, categoryUsage, billsSummary, budgetStatus, cardBills, cardDates, cardInvoices, cardUsage, cardsSummary, categoryBreakdown, depositLabel, depositStatus, filterTxs, forecast, formatMoney, goalProgress, groupTxsByDay, invoiceView, monthDelta, monthIncome, monthlyHistory, monthSpent, monthTitle, nextDues, onboardingStatus, openInvoices, periodReport, previousMonthsSpent, sourceOptions, topCategoryTip, totalBalance, totalSaved, txTotals, txView, txViews, upcomingBills, type ReportPeriod, type TxFilters } from '@kash/domain';
import { now } from '@/lib/clock';
import { useKashStore } from './useKashStore';

/** Categorias do usuário e o mapa nome → cor (para chips, listas e relatório). */
export function useCategories() {
  const categories = useKashStore((s) => s.categories);
  return useMemo(() => ({ categories, colors: categoryColorMap(categories), names: categories.map((c) => c.name) }), [categories]);
}

/** Categorias com a contagem de uso (tela de gerenciar). */
/**
 * Categorias com o uso (lançamentos, contas fixas, parcelados) e a fatia dos gastos do mês atual
 * (`share`: mesma conta do Relatório; null quando a categoria não teve gasto no mês).
 */
export function useCategoriesWithUsage() {
  const { categories, txs, bills, plans } = useKashStore(useShallow((s) => ({ categories: s.categories, txs: s.txs, bills: s.bills, plans: s.plans })));
  return useMemo(() => {
    const slices = new Map(categoryBreakdown(txs, now()).map((sl) => [sl.name, sl]));
    return categories.map((c) => {
      const slice = slices.get(c.name);
      return { ...c, usage: categoryUsage(c.name, { txs, bills, plans }), share: slice ? { amount: slice.amount, pct: slice.pct } : null };
    });
  }, [categories, txs, bills, plans]);
}

/** Gasto do mês em cartão (fatura do mês) e no restante (contas, sem pagamento de fatura) — prévia do limite dividido. */
export function useMonthSpentSplit() {
  const { cards, txs } = useKashStore(useShallow((s) => ({ cards: s.cards, txs: s.txs })));
  return useMemo(() => {
    const split = budgetSplit(txs, cards.map((c) => c.id), { monthlyBudget: 1, cardBudget: 1 }, now());
    return { card: split.card!.spent, rest: split.rest!.spent, total: split.total.spent };
  }, [cards, txs]);
}

/** Formata dinheiro respeitando "ocultar valores". */
export function useMoney() {
  const hidden = useKashStore((s) => s.settings.hideValues);
  return useMemo(() => (value: number) => formatMoney(value, hidden), [hidden]);
}

export function useHomeSummary() {
  const { accounts, cards, txs, budget, cardBudget } = useKashStore(useShallow((s) => ({ accounts: s.accounts, cards: s.cards, txs: s.txs, budget: s.settings.monthlyBudget, cardBudget: s.settings.cardBudget })));
  return useMemo(() => {
    const today = now();
    const spent = monthSpent(txs, today);
    const split = budgetSplit(txs, cards.map((c) => c.id), { monthlyBudget: budget, cardBudget }, today);
    return {
      totalBalance: totalBalance(accounts),
      spent,
      income: monthIncome(txs, today),
      budget,
      budgetStatus: budgetStatus(spent, budget),
      /** limite dividido (null sem divisão) */
      card: split.card,
      rest: split.rest,
    };
  }, [accounts, cards, txs, budget, cardBudget]);
}

export function useRecentTxs(limit = 6) {
  const { txs, accounts, cards } = useKashStore(useShallow((s) => ({ txs: s.txs, accounts: s.accounts, cards: s.cards })));
  const { colors } = useCategories();
  return useMemo(() => {
    const today = now();
    return txViews(txs, accounts, cards, today, colors).slice(0, limit);
  }, [txs, accounts, cards, limit, colors]);
}

export function useUpcomingBills() {
  const bills = useKashStore((s) => s.bills);
  return useMemo(() => upcomingBills(bills), [bills]);
}

/** Faturas fechadas e não pagas, com nome do cartão e vencimento. */
export function useOpenInvoices() {
  const { invoices, cards } = useKashStore(useShallow((s) => ({ invoices: s.invoices, cards: s.cards })));
  return useMemo(() => openInvoices(invoices).map((i) => invoiceView(i, cards)), [invoices, cards]);
}

export function useBillsSummary() {
  const bills = useKashStore((s) => s.bills);
  return useMemo(() => billsSummary(bills), [bills]);
}

export function useForecast() {
  const { plans, bills, cards, accounts } = useKashStore(useShallow((s) => ({ plans: s.plans, bills: s.bills, cards: s.cards, accounts: s.accounts })));
  return useMemo(() => forecast(plans, bills, cards, now(), accounts), [plans, bills, cards, accounts]);
}

/** Contas fixas com o nome de onde são cobradas. */
export function useBillsView() {
  const { bills, cards, accounts } = useKashStore(useShallow((s) => ({ bills: s.bills, cards: s.cards, accounts: s.accounts })));
  return useMemo(() => bills.map((bill) => ({ bill, sourceName: billSourceName(bill, cards, accounts) })), [bills, cards, accounts]);
}

export function useCardsOverview() {
  const { cards, txs, plans, bills, invoices, accounts, selectedCardId } = useKashStore(
    useShallow((s) => ({ cards: s.cards, txs: s.txs, plans: s.plans, bills: s.bills, invoices: s.invoices, accounts: s.accounts, selectedCardId: s.ui.selectedCardId })),
  );
  const { colors } = useCategories();
  return useMemo(() => {
    const today = now();
    const list = cards.map((card) => ({ card, usage: cardUsage(card, txs, today), dates: cardDates(card, today) }));
    const selected = list.find((c) => c.card.id === selectedCardId) ?? list[0] ?? null;
    const selectedTxs = selected ? txs.filter((t) => t.sourceId === selected.card.id).map((t) => txView(t, accounts, cards, today, colors)) : [];
    const selectedPlans = selected ? activePlans(plans, selected.card.id, today) : [];
    const selectedBills = selected ? cardBills(bills, selected.card.id) : [];
    const selectedInvoices = selected ? cardInvoices(invoices, selected.card.id).map((i) => invoiceView(i, cards)) : [];
    // todos os cartões juntos (resumo do topo da tela)
    const summary = cardsSummary(cards, txs, today);
    return { list, selected, selectedTxs, selectedPlans, selectedBills, selectedInvoices, summary };
  }, [cards, txs, plans, bills, invoices, accounts, selectedCardId, colors]);
}

export function useGoalsOverview() {
  const { goals, txs, accounts } = useKashStore(useShallow((s) => ({ goals: s.goals, txs: s.txs, accounts: s.accounts })));
  return useMemo(() => {
    const today = now();
    return {
      goals: goals.map((goal) => {
        const deposit = depositStatus(goal, today);
        return {
          goal,
          progress: goalProgress(goal),
          deposit,
          depositLabel: depositLabel(deposit, today),
          accountName: accounts.find((a) => a.id === goal.accountId)?.name ?? null,
        };
      }),
      totalSaved: totalSaved(goals),
      tip: topCategoryTip(txs, today),
    };
  }, [goals, txs, accounts]);
}

export function useReport() {
  const txs = useKashStore((s) => s.txs);
  const { colors } = useCategories();
  return useMemo(() => {
    const today = now();
    const previous = previousMonthsSpent(txs, today);
    return { spent: monthSpent(txs, today), history: monthlyHistory(txs, today, previous), delta: monthDelta(txs, today, previous), categories: categoryBreakdown(txs, today, colors) };
  }, [txs, colors]);
}

/** Relatório de um dia, semana ou mês (offset 0 = atual): totais, comparação, ritmo, categorias e lançamentos. */
export function usePeriodReport(kind: ReportPeriod, offset: number) {
  const { txs, accounts, cards, monthlyBudget } = useKashStore(useShallow((s) => ({ txs: s.txs, accounts: s.accounts, cards: s.cards, monthlyBudget: s.settings.monthlyBudget })));
  const { colors } = useCategories();
  return useMemo(() => {
    const today = now();
    const report = periodReport(txs, kind, offset, today, { monthlyBudget, colors });
    return { ...report, topViews: txViews(report.top, accounts, cards, today, colors), groups: groupTxsByDay(report.txs, accounts, cards, today, colors) };
  }, [txs, accounts, cards, monthlyBudget, colors, kind, offset]);
}

/** Detalhe de uma categoria (barras dos últimos meses, onde mais gastou e os lançamentos do mês escolhido). */
export function useCategoryDetail(category: string, offset: number) {
  const { txs, accounts, cards } = useKashStore(useShallow((s) => ({ txs: s.txs, accounts: s.accounts, cards: s.cards })));
  const { colors } = useCategories();
  return useMemo(() => {
    const today = now();
    const detail = categoryDetail(txs, category, today, offset, { colors });
    return { ...detail, groups: groupTxsByDay(detail.txs, accounts, cards, today, colors) };
  }, [txs, accounts, cards, colors, category, offset]);
}

/** Lista completa de lançamentos de um mês, filtrada e agrupada por dia. */
export function useTransactionsList(filters: TxFilters) {
  const { txs, accounts, cards } = useKashStore(useShallow((s) => ({ txs: s.txs, accounts: s.accounts, cards: s.cards })));
  const { colors } = useCategories();
  return useMemo(() => {
    const today = now();
    const list = filterTxs(txs, filters, today);
    return { groups: groupTxsByDay(list, accounts, cards, today, colors), totals: txTotals(list), title: monthTitle(filters.monthOffset, today) };
  }, [txs, accounts, cards, filters, colors]);
}

export function useSourceOptions() {
  const { cards, accounts } = useKashStore(useShallow((s) => ({ cards: s.cards, accounts: s.accounts })));
  return useMemo(() => sourceOptions(cards, accounts), [cards, accounts]);
}

/** Primeiro acesso: passos marcados pelos dados (mesma regra da web). */
export function useOnboardingStatus() {
  const { accounts, cards, txs, bills, goals, settings } = useKashStore(useShallow((s) => ({ accounts: s.accounts, cards: s.cards, txs: s.txs, bills: s.bills, goals: s.goals, settings: s.settings })));
  return useMemo(() => onboardingStatus({ accounts, cards, txs, bills, goals, settings }), [accounts, cards, txs, bills, goals, settings]);
}

/** Retrospectiva de um mês fechado (yyyy-mm); null se o mês não teve lançamentos. */
export function useMonthRecap(month: string) {
  const { txs, cards, categories, monthlyBudget, cardBudget } = useKashStore(
    useShallow((s) => ({ txs: s.txs, cards: s.cards, categories: s.categories, monthlyBudget: s.settings.monthlyBudget, cardBudget: s.settings.cardBudget })),
  );
  return useMemo(
    () => monthRecap(txs, month, { cardIds: cards.map((c) => c.id), settings: { monthlyBudget, cardBudget }, colors: categoryColorMap(categories) }),
    [txs, cards, categories, month, monthlyBudget, cardBudget],
  );
}

/** Tags usadas, com totais (mais recente primeiro). */
export function useTagTotals() {
  const txs = useKashStore((s) => s.txs);
  return useMemo(() => tagTotals(txs), [txs]);
}

/** Resumo de uma tag e os lançamentos dela prontos para a lista. */
export function useTagSummary(tag: string) {
  const { txs, accounts, cards } = useKashStore(useShallow((s) => ({ txs: s.txs, accounts: s.accounts, cards: s.cards })));
  const { colors } = useCategories();
  return useMemo(() => {
    const summary = tagSummary(txs, tag, colors);
    if (!summary) return null;
    const today = now();
    return { ...summary, views: summary.txs.map((t) => txView(t, accounts, cards, today, colors)) };
  }, [txs, accounts, cards, colors, tag]);
}

/** true enquanto a escrita do item (ex.: `bill:<id>`) não volta do servidor */
export function usePending(key: string): boolean {
  return useKashStore((s) => Boolean(s.ui.pending[key]));
}

/** Próximos vencimentos (faturas abertas + contas fixas não pagas), os mais urgentes primeiro. */
export function useNextDues(limit = 2) {
  const { bills, invoices, cards } = useKashStore(useShallow((s) => ({ bills: s.bills, invoices: s.invoices, cards: s.cards })));
  return useMemo(() => nextDues(bills, openInvoices(invoices).map((i) => invoiceView(i, cards)), now(), limit), [bills, invoices, cards, limit]);
}
