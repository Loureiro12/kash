import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen } from '@testing-library/react-native';
import React from 'react';
import * as api from '@kash/supabase-client';
import { generatedLabel } from '@/features/analysis/AnalysisCard';
import { ReportScreen } from '@/features/report/ReportScreen';
import { setClock } from '@/lib/clock';
import { useKashStore } from '@/store';
import { renderWithTheme } from '@/test/render';

jest.mock('@/services/telemetry', () => ({ track: jest.fn() }));
const mockRouter = { push: jest.fn(), navigate: jest.fn(), replace: jest.fn(), back: jest.fn(), setParams: jest.fn() };
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, usePathname: () => '/analysis', useLocalSearchParams: () => mockParams }));

const mocked = api as jest.Mocked<typeof api>;
const ANALYSIS: api.FinanceAnalysis = {
  status: 'attention',
  title: 'Mês apertado no fim',
  summary: 'Você gastou R$ 600,00 de R$ 2.000,00.',
  points: [
    { kind: 'positive', text: 'Contas fixas em dia.' },
    { kind: 'attention', text: 'Mercado pesou 66% do mês.' },
    { kind: 'tip', text: 'Segure R$ 40 por dia até o dia 30.' },
  ],
};
const flush = () => act(async () => {});

beforeEach(async () => {
  jest.clearAllMocks();
  mockParams = {};
  await AsyncStorage.clear();
  setClock(new Date(2026, 10, 20, 12));
  useKashStore.getState().reset();
  const acc = useKashStore.getState().accounts[0]!.id;
  useKashStore.setState((s) => ({
    auth: 'app',
    userId: 'u-1',
    ui: { ...s.ui, dataStatus: 'ready' },
    settings: { ...s.settings, monthlyBudget: 2000, cardBudget: 0 },
    txs: [{ id: 'a', title: 'Mercado', category: 'Mercado', amount: -400, date: '2026-11-18', sourceId: acc }],
  }));
});
afterAll(() => setClock(null));

async function renderTab() {
  await renderWithTheme(<ReportScreen mode="tab" />);
  await flush();
}

describe('aba Análise', () => {
  it('título "Análise", card da IA no topo e os números abaixo; sem gerar sozinha', async () => {
    await renderTab();
    expect(screen.getByText('Análise')).toBeTruthy();
    expect(screen.getByTestId('analysis-empty')).toBeTruthy();
    expect(screen.getByTestId('analysis-consent')).toHaveTextContent(/Anthropic/);
    expect(screen.getByTestId('report-summary')).toBeTruthy();
    expect(screen.queryByTestId('report-back')).toBeNull();
    expect(mocked.analyzeFinances).not.toHaveBeenCalled();
  });

  it('"Gerar análise" manda o resumo, mostra status, resumo e pontos, salva o aceite e guarda no aparelho', async () => {
    mocked.analyzeFinances.mockResolvedValueOnce({ analysis: ANALYSIS, remaining: 5 });
    await renderTab();
    await fireEvent.press(screen.getByTestId('analysis-generate'));
    await flush();
    const [, input] = mocked.analyzeFinances.mock.calls[0]!;
    expect(input.context).toContain('Mercado');
    expect(screen.getByTestId('analysis-status')).toHaveTextContent('Atenção');
    expect(screen.getByTestId('analysis-title')).toHaveTextContent('Mês apertado no fim');
    expect(screen.getByTestId('analysis-point-2').props.accessibilityLabel).toBe('Dica: Segure R$ 40 por dia até o dia 30.');
    expect(screen.getByTestId('analysis-generated')).toHaveTextContent(/Gerada hoje às 12:00/);
    expect(await AsyncStorage.getItem('kash.assistant.consent')).toBe('1');
    expect(JSON.parse((await AsyncStorage.getItem('kash.analysis.u-1'))!).analysis.title).toBe('Mês apertado no fim');
  });

  it('abre com a última análise salva; "Atualizar" pede outra', async () => {
    await AsyncStorage.setItem('kash.assistant.consent', '1');
    await AsyncStorage.setItem('kash.analysis.u-1', JSON.stringify({ analysis: ANALYSIS, generatedAt: new Date(2026, 10, 19, 9, 5).toISOString() }));
    mocked.analyzeFinances.mockResolvedValueOnce({ analysis: { ...ANALYSIS, status: 'good', title: 'Tudo certo' }, remaining: 4 });
    await renderTab();
    expect(screen.getByTestId('analysis-generated')).toHaveTextContent(/ontem às 9:05/);
    await fireEvent.press(screen.getByTestId('analysis-refresh'));
    await flush();
    expect(screen.getByTestId('analysis-title')).toHaveTextContent('Tudo certo');
    expect(screen.getByTestId('analysis-status')).toHaveTextContent('Indo bem');
  });

  it('erro (ex.: limite do dia) aparece no card e dá pra tentar de novo', async () => {
    mocked.analyzeFinances.mockRejectedValueOnce(new api.KashApiError('conflict', 'Você já pediu as análises de hoje. Volte amanhã para uma nova!'));
    await renderTab();
    await fireEvent.press(screen.getByTestId('analysis-generate'));
    await flush();
    expect(screen.getByTestId('analysis-error')).toHaveTextContent(/Volte amanhã/);
    expect(screen.getByText('Tentar de novo')).toBeTruthy();
  });

  it('sem lançamentos, o botão fica desligado', async () => {
    useKashStore.setState({ txs: [] });
    await renderTab();
    expect(screen.getByTestId('analysis-generate')).toBeDisabled();
  });

  it('link com ?periodo=semana troca o período da aba', async () => {
    mockParams = { periodo: 'semana' };
    await renderTab();
    expect(screen.getByTestId('report-period-week')).toBeSelected();
  });

  it('data da análise: hoje, ontem ou o dia', () => {
    const today = new Date(2026, 10, 20, 12);
    expect(generatedLabel(new Date(2026, 10, 20, 8, 3).toISOString(), today)).toBe('hoje às 8:03');
    expect(generatedLabel(new Date(2026, 10, 12, 8).toISOString(), today)).toBe('em 12/11');
  });
});
