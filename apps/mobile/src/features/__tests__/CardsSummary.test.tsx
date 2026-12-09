import { fireEvent, screen } from '@testing-library/react-native';
import React from 'react';
import type { Card } from '@kash/domain';
import { CardsScreen } from '@/features/cards/CardsScreen';
import { setClock } from '@/lib/clock';
import { useKashStore } from '@/store';
import { renderWithTheme } from '@/test/render';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), navigate: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  usePathname: () => '/cards',
}));

const card = (id: string, name: string, limit: number, gradientId: Card['gradientId'] = 'green'): Card => ({ id, name, last4: '1234', limit, closingDay: 28, dueDay: 5, gradientId }) as Card;

beforeEach(() => {
  setClock(new Date(2026, 11, 9, 12));
  useKashStore.getState().reset();
  useKashStore.setState((s) => ({
    auth: 'app',
    userId: 'u-1',
    cards: [card('c1', 'Inter', 3000), card('c2', 'Nubank', 2000, 'purple')],
    txs: [
      { id: 'a', title: 'Mercado', category: 'Mercado', amount: -600, date: '2026-12-03', sourceId: 'c1' },
      { id: 'b', title: 'iFood', category: 'Comida', amount: -400, date: '2026-12-04', sourceId: 'c2' },
      { id: 'c', title: 'Antigo', category: 'Outros', amount: -900, date: '2026-11-15', sourceId: 'c1' },
    ],
    plans: [],
    bills: [],
    invoices: [],
    settings: { ...s.settings, hideValues: false },
    ui: { ...s.ui, dataStatus: 'ready', selectedCardId: 'c1' },
  }));
});
afterAll(() => setClock(null));

describe('Cartões: todos os cartões juntos', () => {
  it('mostra o total do mês, a parte de cada cartão e o limite somado', async () => {
    await renderWithTheme(<CardsScreen />);
    expect(screen.getByTestId('cards-summary')).toHaveTextContent(/Todos os cartões · dezembro/);
    expect(screen.getByTestId('cards-summary-total')).toHaveTextContent('R$ 1.000,00');
    expect(screen.getByTestId('cards-summary-bar')).toBeOnTheScreen();
    expect(screen.getByTestId('cards-summary-c1')).toHaveProp('accessibilityLabel', 'Inter: R$ 600,00, 60% do total. Ver este cartão');
    expect(screen.getByTestId('cards-summary-c2')).toHaveProp('accessibilityLabel', 'Nubank: R$ 400,00, 40% do total. Ver este cartão');
    expect(screen.getByTestId('cards-summary-limit')).toHaveTextContent('20% do limite somado');
  });

  it('tocar num cartão da lista seleciona ele embaixo', async () => {
    await renderWithTheme(<CardsScreen />);
    await fireEvent.press(screen.getByTestId('cards-summary-c2'));
    expect(useKashStore.getState().ui.selectedCardId).toBe('c2');
  });

  it('sem gastos no mês: total zero e aviso no lugar da barra', async () => {
    useKashStore.setState({ txs: [] });
    await renderWithTheme(<CardsScreen />);
    expect(screen.getByTestId('cards-summary-total')).toHaveTextContent('R$ 0,00');
    expect(screen.getByTestId('cards-summary-empty')).toHaveTextContent('Nenhum gasto no cartão em dezembro ainda.');
    expect(screen.queryByTestId('cards-summary-bar')).toBeNull();
  });

  it('com um cartão só, o resumo não aparece (seria repetido)', async () => {
    useKashStore.setState((s) => ({ cards: [s.cards[0]!] }));
    await renderWithTheme(<CardsScreen />);
    expect(screen.queryByTestId('cards-summary')).toBeNull();
  });
});
