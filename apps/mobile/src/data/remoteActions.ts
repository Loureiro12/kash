/**
 * Persistência das ações do store no Supabase.
 * O store continua aplicando a mudança localmente (passo otimista); aqui cada ação ganha um "depois"
 * que envia a mudança ao servidor via @kash/supabase-client e refaz o snapshot (ver `persist`).
 * Manter o mapeamento fora do store deixa a lógica local testável sem rede e a remota testável com mocks.
 */
import { toISODate, canEditItem, ACCOUNT_KINDS, type AccountKind, type Category, type SourceType } from '@kash/domain';
import * as api from '@kash/supabase-client';
import { supabase } from '@/services/supabase';
import { now } from '@/lib/clock';
import { useKashStore, type KashState } from '@/store';
import { persist, type PersistOptions } from './persist';
import { DATA_SOURCE } from './source';

type State = KashState;
type AnyFn = (...args: any[]) => any;
type ActionName = { [K in keyof State]: State[K] extends AnyFn ? K : never }[keyof State];

/** tipo da origem pelo que existe no estado (ids do servidor não têm prefixo) */
const sourceTypeOf = (s: State, id: string): SourceType => (s.cards.some((c) => c.id === id) ? 'card' : 'account');

/** "Poupança · Banco X" → { kind, institution } */
export function splitAccountKind(kind: string): { kind: AccountKind; institution: string } {
  const [k, ...rest] = kind.split(' · ');
  const known = ACCOUNT_KINDS.find((x) => x === k) ?? 'Conta corrente';
  return { kind: known, institution: rest.join(' · ') };
}

let lastDeleteGroup: string | null = null;
let installed = false;
/** ações originais (locais), para desinstalar nos testes sem empilhar wrappers */
const originals: Partial<State> = {};

interface WrapOptions extends PersistOptions {
  /** não executa a versão local (o servidor faz o trabalho e o snapshot traz o resultado) */
  replaceLocal?: boolean;
  /** chave do item (ex.: `bill:<id>`) marcada como pendente até o servidor responder e o snapshot voltar */
  pendingKey?: (args: any[]) => string;
}

function wrap<K extends ActionName>(
  name: K,
  remote: (args: Parameters<Extract<State[K], AnyFn>>, before: State, after: State) => Promise<unknown> | undefined,
  options: WrapOptions = {},
) {
  const original = useKashStore.getState()[name] as AnyFn;
  (originals as Record<string, unknown>)[name] = original;
  const toast = (message: string) => useKashStore.getState().showToast(message);
  const wrapped: AnyFn = (...args) => {
    const before = useKashStore.getState();
    const result = options.replaceLocal ? undefined : original(...args);
    const after = useKashStore.getState();
    const task = remote(args as Parameters<Extract<State[K], AnyFn>>, before, after);
    if (task) {
      const key = options.pendingKey?.(args);
      const setPending = (on: boolean) => key && useKashStore.getState().setPending(key, on);
      setPending(true);
      void persist(() => task, { onError: options.onError ?? toast, onSuccess: options.onSuccess }).finally(() => setPending(false));
    }
    return result;
  };
  useKashStore.setState({ [name]: wrapped } as Partial<State>);
}

// data LOCAL de hoje, pelo relógio do app (toISOString seria UTC: depois das 21h no Brasil já é amanhã)
const today = () => toISODate(now());

/** espaço do casal para gravar: `shared` ausente = não muda; true = do casal; false = pessoal */
const householdOf = (state: State, shared: boolean | undefined): string | null | undefined =>
  shared === undefined ? undefined : shared && state.household ? state.household.id : null;

/** Liga as ações do store ao servidor. Idempotente; no modo `seed` não faz nada. */
export function installRemoteActions() {
  if (installed || DATA_SOURCE !== 'remote') return;
  installed = true;
  const db = supabase;

  // lançamentos
  wrap('addTransaction', ([input], before, after) => {
    const amount = input.amountCents / 100;
    if (amount <= 0) return undefined;
    const sourceType = sourceTypeOf(before, input.sourceId);
    if (input.kind === 'income') {
      if (sourceType !== 'account') return undefined;
      return api.createTransaction(db, { title: input.note.trim() || 'Entrada', category: 'Entrada', amount, date: input.date ?? today(), sourceType, sourceId: input.sourceId, tag: input.tag ?? null });
    }
    const title = input.note.trim() || input.category;
    if (sourceType === 'card' && input.installments > 1) {
      // o store já calculou qual parcela cai neste mês (e a data dela); o servidor recebe o mesmo
      const plan = after.plans.find((p) => !before.plans.some((b) => b.id === p.id));
      if (!plan) return undefined; // compra já quitada: nada a lançar
      const tx = after.txs.find((t) => t.planId === plan.id);
      return api.addInstallmentPurchase(db, { title, category: input.category, cardId: input.sourceId, total: amount, installments: input.installments, date: tx?.date ?? input.date, current: plan.current });
    }
    return api.createTransaction(db, { title, category: input.category, amount, date: input.date ?? today(), sourceType, sourceId: input.sourceId, tag: input.tag ?? null });
  });
  wrap('updateTransaction', async ([id], before, after) => {
    const tx = after.txs.find((t) => t.id === id);
    if (!tx) return undefined;
    // parcela que mudou de cartão: move o parcelamento inteiro antes de salvar o resto
    const old = before.txs.find((t) => t.id === id);
    if (tx.planId && old && old.sourceId !== tx.sourceId) await api.movePlanToCard(db, tx.planId, tx.sourceId);
    const category: Category | 'Entrada' | undefined = tx.category === 'Fatura' ? undefined : tx.category;
    return api.updateTransaction(db, id, { title: tx.title, amount: Math.abs(tx.amount), date: tx.date, sourceType: sourceTypeOf(after, tx.sourceId), sourceId: tx.sourceId, tag: tx.tag ?? null, ...(category ? { category } : {}) });
  });
  wrap('deleteTransaction', ([id, scope]) => api.softDeleteTransaction(db, id, scope ?? 'single'), {
    onSuccess: (group) => {
      lastDeleteGroup = typeof group === 'string' ? group : null;
    },
  });
  wrap('undoDelete', () => {
    const group = lastDeleteGroup;
    lastDeleteGroup = null;
    return group ? api.undoDeleteTransaction(db, group) : undefined;
  });

  // transferências: o servidor cria/edita as duas pernas (o local já aplicou o otimista)
  wrap('addTransfer', ([input]) => api.createTransfer(db, { fromAccountId: input.fromAccountId, toAccountId: input.toAccountId, amount: input.amountCents / 100, date: input.date ?? today(), title: input.note }));
  wrap('updateTransfer', ([transferId, input], before) => {
    const out = before.txs.find((t) => t.transferId === transferId && t.amount < 0);
    return api.updateTransfer(db, transferId, { fromAccountId: input.fromAccountId, toAccountId: input.toAccountId, amount: input.amountCents / 100, date: input.date ?? out?.date ?? today(), title: input.note });
  });

  // cartões
  wrap('addCard', ([input], before) => api.createCard(db, { name: input.name, last4: input.last4, limit: input.limit, closingDay: input.closingDay ?? 1, dueDay: input.dueDay ?? 10, gradientId: input.gradientId, color: input.color ?? null, householdId: householdOf(before, input.shared) }), {
    onSuccess: (card) => {
      const id = (card as { id?: string } | undefined)?.id;
      if (id) useKashStore.setState((s) => ({ ui: { ...s.ui, selectedCardId: id } }));
    },
  });
  wrap('updateCard', ([id, input], before) => api.updateCard(db, id, { name: input.name, last4: input.last4, limit: input.limit, closingDay: input.closingDay ?? 1, dueDay: input.dueDay ?? 10, gradientId: input.gradientId, color: input.color ?? null, householdId: householdOf(before, input.shared) }));
  wrap('removeCard', ([id]) => api.deleteCard(db, id));

  // contas
  wrap('addAccount', ([input], before) => api.createAccount(db, { name: input.name, kind: input.kind as AccountKind, institution: input.bank, balance: input.balance, color: input.color, householdId: householdOf(before, input.shared) }));
  wrap('updateAccount', ([id, input], before) => api.updateAccount(db, id, { name: input.name, kind: input.kind as AccountKind, institution: input.bank, balance: input.balance, color: input.color, householdId: householdOf(before, input.shared) }));
  wrap('removeAccount', ([id]) => api.deleteAccount(db, id));

  // contas fixas
  wrap('toggleBillPaid', ([id], before) => {
    const bill = before.bills.find((b) => b.id === id);
    // pessoal da outra pessoa (só leitura): o store já avisou, nada vai ao servidor
    if (!bill || !canEditItem(bill, before.userId)) return undefined;
    return bill.paid ? api.unpayBill(db, id) : api.payBill(db, id);
  }, { pendingKey: ([id]) => `bill:${id}` });
  wrap('addBill', ([input], before, after) => {
    const created = api.createBill(db, { name: input.name, amount: input.amount, dueDay: input.dueDay, category: input.category, source: input.sourceId ? { type: sourceTypeOf(before, input.sourceId), id: input.sourceId } : null, householdId: householdOf(before, input.shared) });
    // assinatura detectada com a cobrança deste mês já lançada: liga como pagamento (sem criar outro lançamento)
    const linked = input.linkTxId && after.bills.some((b) => b.paidTxId === input.linkTxId);
    return linked ? created.then((bill) => api.linkBillPayment(db, bill.id, input.linkTxId!)) : created;
  });
  wrap('updateBill', ([id, input], before) => api.updateBill(db, id, { name: input.name, amount: input.amount, dueDay: input.dueDay, category: input.category, source: input.sourceId ? { type: sourceTypeOf(before, input.sourceId), id: input.sourceId } : null, householdId: householdOf(before, input.shared) }));
  wrap('removeBill', ([id]) => api.deleteBill(db, id));

  // metas
  wrap('addGoal', ([input], before) => api.createGoal(db, { name: input.name, target: input.target, saved: input.saved, monthly: input.monthly, color: input.color, accountId: input.accountId, depositDay: input.depositDay ?? null, householdId: householdOf(before, input.shared) }));
  wrap('updateGoal', ([id, input], before) => api.updateGoal(db, id, { name: input.name, target: input.target, saved: input.saved, monthly: input.monthly, color: input.color, accountId: input.accountId, depositDay: input.depositDay ?? null, householdId: householdOf(before, input.shared) }));
  wrap('removeGoal', ([id]) => api.deleteGoal(db, id));

  // categorias (renomear/excluir em cascata acontece na RPC; o snapshot traz o resultado)
  wrap('addCategory', ([input]) => api.createCategory(db, input));
  wrap('updateCategory', ([id, input]) => api.updateCategory(db, id, input));
  wrap('removeCategory', ([id, moveTo]) => api.deleteCategory(db, id, moveTo));
  wrap('contributeToGoal', ([id, amount]) => api.recordGoalDeposit(db, { goalId: id, amount }));
  wrap('recordDeposit', ([input]) => api.recordGoalDeposit(db, { goalId: input.goalId, amount: input.amountCents / 100, accountId: input.accountId }));

  // faturas e virada de mês
  wrap('payInvoice', ([invoiceId, accountId]) => api.payInvoice(db, { invoiceId, accountId }));
  wrap('rolloverIfNeeded', () => api.ensureRollover(db), { replaceLocal: true });

  // perfil e preferências
  wrap('updateUser', ([input]) => api.updateUser(db, { name: input.name, phone: input.phone }));
  wrap('setMonthlyBudget', ([value]) => (value > 0 ? api.updateSettings(db, { monthlyBudget: value }) : undefined));
  wrap('setBudgets', (_args, before, after) => (after.settings !== before.settings ? api.updateSettings(db, { monthlyBudget: after.settings.monthlyBudget, cardBudget: after.settings.cardBudget }) : undefined));
  wrap('setTheme', ([theme]) => api.updateSettings(db, { theme }));
  wrap('toggleTheme', (_args, _before, after) => api.updateSettings(db, { theme: after.settings.theme }));
  wrap('toggleHideValues', (_args, _before, after) => api.updateSettings(db, { hideValues: after.settings.hideValues }));
  wrap('toggleBillReminder', (_args, _before, after) => api.updateSettings(db, { billReminder: after.settings.billReminder }));
  wrap('finishOnboarding', ([budget]) => api.updateSettings(db, { onboardingDone: true, ...(budget && budget > 0 ? { monthlyBudget: Math.round(budget * 100) / 100 } : {}) }));
  wrap('setChecklistHidden', ([hidden]) => api.updateSettings(db, { checklistHidden: hidden }));
  // quem me deve
  const debtRow = (input: { person: string; description: string; amountCents: number; kind: 'lent' | 'split'; date?: string; dueDate?: string | null }) => ({
    person: input.person,
    description: input.description,
    amount: input.amountCents / 100,
    kind: input.kind,
    date: input.date ?? today(),
    dueDate: input.dueDate ?? null,
  });
  wrap('addDebt', ([input]) => (input.person.trim() && input.amountCents > 0 ? api.createDebt(db, debtRow(input)) : undefined));
  wrap('updateDebt', ([id, input], before) => {
    const old = before.debts.find((d) => d.id === id);
    return old ? api.updateDebt(db, id, debtRow({ ...input, date: input.date ?? old.date, dueDate: input.dueDate === undefined ? old.dueDate : input.dueDate })) : undefined;
  });
  wrap('removeDebt', ([id]) => api.deleteDebt(db, id));
  wrap('settleDebt', ([id, accountId]) => api.settleDebt(db, id, accountId));
  wrap('unsettleDebt', ([id]) => api.unsettleDebt(db, id));
  // conta compartilhada: a visão escolhida fica salva (vale no próximo login e na web)
  wrap('setViewScope', ([scope], before) => (before.household ? api.updateHouseholdSettings(db, { viewScope: scope }) : undefined));
  wrap('setTravelMode', (_args, _before, after) => api.updateSettings(db, { travelTag: after.settings.travelTag ?? null, travelUntil: after.settings.travelUntil ?? null }));
  wrap('toggleEmailReminder', (_args, _before, after) => api.updateSettings(db, { emailReminder: after.settings.emailReminder }));
  // biometria é preferência do aparelho (não sincroniza)
}

/** Só para testes: desinstala (restaura as ações locais) para reinstalar com mocks novos. */
export function __resetRemoteActionsForTests() {
  useKashStore.setState({ ...originals });
  for (const key of Object.keys(originals)) delete (originals as Record<string, unknown>)[key];
  installed = false;
  lastDeleteGroup = null;
}
