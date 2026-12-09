import { fireEvent, screen, within } from '@testing-library/react-native';
import React from 'react';
import { HomeScreen } from '@/features/home/HomeScreen';
import { ReportScreen } from '@/features/report/ReportScreen';
import { setClock } from '@/lib/clock';
import { useKashStore } from '@/store';
import { renderWithTheme } from '@/test/render';

const mockPush = jest.fn();
const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, navigate: mockNavigate, replace: jest.fn(), back: jest.fn(), setParams: jest.fn() }),
  usePathname: () => '/',
  useLocalSearchParams: () => ({}),
}));

beforeEach(() => {
  jest.clearAllMocks();
  setClock(new Date(2026, 10, 20, 12)); // 20/11/2026
  useKashStore.getState().reset();
  const acc = useKashStore.getState().accounts[0]!.id;
  useKashStore.setState((s) => ({
    auth: 'app',
    userId: 'u-1',
    settings: { ...s.settings, monthlyBudget: 2000, cardBudget: 0, hideValues: false, onboardingDone: true, checklistHidden: true },
    txs: [
      { id: 'a', title: 'iFood', category: 'Comida', amount: -60, date: '2026-11-20', sourceId: acc },
      { id: 'b', title: 'Uber', category: 'Transporte', amount: -40, date: '2026-11-19', sourceId: acc },
      { id: 'c', title: 'Mercado', category: 'Mercado', amount: -400, date: '2026-11-18', sourceId: acc },
      { id: 'd', title: 'Cinema', category: 'Lazer', amount: -100, date: '2026-11-10', sourceId: acc },
    ],
    bills: [
      { id: 'b1', name: 'Aluguel', amount: 1500, dueDay: 25, paid: false, category: 'Casa' },
      { id: 'b2', name: 'Internet', amount: 120, dueDay: 22, paid: false, category: 'Casa' },
      { id: 'b3', name: 'Academia', amount: 99, dueDay: 5, paid: true, category: 'Saúde' },
    ],
    invoices: [],
    ui: { ...s.ui, dataStatus: 'ready' },
  }));
});
afterAll(() => setClock(null));

describe('Início simplificado', () => {
  it('atalhos embaixo do saldo: Análise, Lançamentos, Metas e Previsão', async () => {
    await renderWithTheme(<HomeScreen />);
    const routes: Record<string, string> = { analysis: '/report', transactions: '/transactions', goals: '/goals', forecast: '/forecast' };
    for (const [id, route] of Object.entries(routes)) {
      await fireEvent.press(screen.getByTestId(`home-shortcut-${id}`));
      expect(mockPush).toHaveBeenLastCalledWith(route);
    }
    expect(screen.getByTestId('home-shortcut-analysis').props.accessibilityLabel).toBe('Análise');
    expect(screen.getByTestId('home-shortcut-analysis').props.accessibilityHint).toBe('Seus números e a leitura da IA');
  });

  it('destaca quanto ainda dá pra gastar no mês, com o gasto e o limite numa linha', async () => {
    await renderWithTheme(<HomeScreen />);
    expect(screen.getByTestId('home-left')).toHaveTextContent('R$ 1.400,00');
    expect(screen.getByTestId('home-month-spent')).toHaveTextContent('Gastou R$ 600,00 de R$ 2.000,00');
    await fireEvent.press(screen.getByTestId('home-budget-card'));
    expect(mockPush).toHaveBeenCalledWith('/report');
  });

  it('passou do limite: card de alerta com quanto passou e quantos dias faltam pro mês virar', async () => {
    useKashStore.setState((s) => ({ settings: { ...s.settings, monthlyBudget: 500 } }));
    await renderWithTheme(<HomeScreen />);
    expect(screen.getByTestId('home-over-icon')).toBeOnTheScreen();
    expect(screen.getByTestId('home-left-label')).toHaveTextContent('Você passou do limite do mês');
    expect(screen.getByTestId('home-left')).toHaveTextContent('R$ 100,00 acima');
    // 20/11: faltam 10 dias
    expect(screen.getByTestId('home-over-hint')).toHaveTextContent('Faltam 10 dias pro mês virar: segure o que não for essencial.');
    expect(screen.getByTestId('home-month-spent')).toHaveTextContent('Gastou R$ 600,00 de R$ 500,00');
  });

  it('dentro do limite: nada de alerta', async () => {
    await renderWithTheme(<HomeScreen />);
    expect(screen.queryByTestId('home-over-icon')).toBeNull();
    expect(screen.queryByTestId('home-over-hint')).toBeNull();
  });

  it('sem limite: mostra só o gasto do mês', async () => {
    useKashStore.setState((s) => ({ settings: { ...s.settings, monthlyBudget: 0 } }));
    await renderWithTheme(<HomeScreen />);
    expect(screen.getByTestId('home-left')).toHaveTextContent('R$ 600,00');
    expect(screen.getByTestId('home-month-spent')).toHaveTextContent('Sem limite mensal definido');
  });

  it('saldo numa linha que abre Contas › Bancárias', async () => {
    await renderWithTheme(<HomeScreen />);
    await fireEvent.press(screen.getByTestId('home-balance-row'));
    expect(useKashStore.getState().ui.accountsSegment).toBe('bank');
    expect(mockNavigate).toHaveBeenCalledWith('/accounts');
  });

  it('próximas contas: só as 2 mais urgentes, sem as pagas; toque abre Contas › Fixas', async () => {
    await renderWithTheme(<HomeScreen />);
    expect(screen.getByTestId('home-bill-b2')).toBeOnTheScreen();
    expect(screen.getByTestId('home-bill-b1')).toBeOnTheScreen();
    expect(screen.queryByTestId('home-bill-b3')).toBeNull();
    await fireEvent.press(screen.getByTestId('home-bill-b2'));
    expect(useKashStore.getState().ui.accountsSegment).toBe('bills');
  });

  it('mostra só os 3 últimos lançamentos e não mostra mais hoje/semana, atalhos nem previsão', async () => {
    await renderWithTheme(<HomeScreen />);
    expect(within(screen.getByTestId('home-recent')).getAllByTestId(/^tx-/)).toHaveLength(3);
    for (const id of ['home-report-day', 'home-report-week', 'action-add-expense', 'action-bills', 'action-goals', 'home-forecast-card', 'home-income', 'home-spent']) {
      expect(screen.queryByTestId(id)).toBeNull();
    }
  });
});

describe('Relatório recebe o que saiu do Início', () => {
  it('previsão de gastos abre pela lista', async () => {
    await renderWithTheme(<ReportScreen />);
    await fireEvent.press(screen.getByTestId('report-forecast'));
    expect(mockPush).toHaveBeenCalledWith('/forecast');
  });

  it('limite dividido (cartão × restante) aparece no mês atual', async () => {
    useKashStore.setState((s) => ({ settings: { ...s.settings, monthlyBudget: 2000, cardBudget: 1500 } }));
    await renderWithTheme(<ReportScreen />);
    expect(screen.getByTestId('report-budget-card-part')).toHaveProp('accessibilityLabel', expect.stringContaining('Cartão: R$ 0,00 de R$ 1.500,00'));
    expect(screen.getByTestId('report-budget-rest-part')).toHaveProp('accessibilityLabel', expect.stringContaining('Restante: R$ 600,00 de R$ 500,00'));
  });
});
