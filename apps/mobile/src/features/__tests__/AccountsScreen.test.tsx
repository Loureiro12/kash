import { act, fireEvent, screen } from '@testing-library/react-native';
import React from 'react';
import * as api from '@kash/supabase-client';
import { __resetRemoteActionsForTests, installRemoteActions } from '@/data/remoteActions';
import { AccountsScreen } from '@/features/accounts/AccountsScreen';
import { setClock } from '@/lib/clock';
import { useKashStore } from '@/store';
import { renderWithTheme } from '@/test/render';

jest.mock('@/data/source', () => ({ DATA_SOURCE: 'remote' }));
const mocked = api as jest.Mocked<typeof api>;
const flush = () => act(async () => {});

beforeEach(() => {
  setClock(new Date(2026, 10, 25, 10));
  __resetRemoteActionsForTests();
  useKashStore.getState().reset();
  useKashStore.setState((s) => ({ auth: 'app', userId: 'u-1', ui: { ...s.ui, accountsSegment: 'bills', dataStatus: 'ready' } }));
  jest.clearAllMocks();
  installRemoteActions();
});
afterAll(() => setClock(null));

describe('Contas › Fixas: marcar como paga', () => {
  it('mostra o carregando até o servidor responder e bloqueia um segundo toque', async () => {
    const bill = useKashStore.getState().bills.find((b) => !b.paid)!;
    let resolve!: () => void;
    mocked.payBill.mockReturnValueOnce(new Promise<void>((r) => (resolve = r)) as never);
    await renderWithTheme(<AccountsScreen />);

    await fireEvent.press(screen.getByTestId(`bill-${bill.id}`));
    expect(screen.getByTestId(`bill-${bill.id}-check-loading`)).toBeTruthy();
    expect(screen.getByTestId(`bill-${bill.id}`)).toBeDisabled();
    await fireEvent.press(screen.getByTestId(`bill-${bill.id}`));
    expect(mocked.payBill).toHaveBeenCalledTimes(1);

    resolve();
    await flush();
    expect(screen.queryByTestId(`bill-${bill.id}-check-loading`)).toBeNull();
    expect(screen.getByTestId(`bill-${bill.id}`)).not.toBeDisabled();
    expect(screen.getByTestId(`bill-${bill.id}-status`)).toHaveTextContent(/^Paga/);
  });

  it('desmarcar também carrega até a resposta', async () => {
    const bill = useKashStore.getState().bills.find((b) => !b.paid)!;
    useKashStore.setState((s) => ({ bills: s.bills.map((b) => (b.id === bill.id ? { ...b, paid: true } : b)) }));
    let resolve!: () => void;
    mocked.unpayBill.mockReturnValueOnce(new Promise<void>((r) => (resolve = r)) as never);
    await renderWithTheme(<AccountsScreen />);

    await fireEvent.press(screen.getByTestId(`bill-${bill.id}`));
    expect(screen.getByTestId(`bill-${bill.id}-check-loading`)).toBeTruthy();
    resolve();
    await flush();
    expect(screen.queryByTestId(`bill-${bill.id}-check-loading`)).toBeNull();
  });
});
