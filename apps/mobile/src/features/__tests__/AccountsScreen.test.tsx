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
    expect(screen.getByTestId(`bill-${bill.id}-loading`)).toBeTruthy();
    expect(screen.getByTestId(`bill-${bill.id}`)).toBeDisabled();
    await fireEvent.press(screen.getByTestId(`bill-${bill.id}`));
    expect(mocked.payBill).toHaveBeenCalledTimes(1);

    resolve();
    await flush();
    expect(screen.queryByTestId(`bill-${bill.id}-loading`)).toBeNull();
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
    expect(screen.getByTestId(`bill-${bill.id}-loading`)).toBeTruthy();
    resolve();
    await flush();
    expect(screen.queryByTestId(`bill-${bill.id}-loading`)).toBeNull();
  });
});

describe('Contas › Fixas: editar e excluir', () => {
  it('lápis abre a edição da conta fixa, sem marcar como paga', async () => {
    const bill = useKashStore.getState().bills[0]!;
    await renderWithTheme(<AccountsScreen />);
    expect(screen.getByTestId(`bill-${bill.id}-edit`).props.accessibilityLabel).toBe(`Editar ${bill.name}`);
    await fireEvent.press(screen.getByTestId(`bill-${bill.id}-edit`));
    expect(useKashStore.getState().ui).toMatchObject({ sheet: 'addBill', editing: { kind: 'bill', id: bill.id } });
    expect(mocked.payBill).not.toHaveBeenCalled();
  });

  it('lixeira pede confirmação; cancelar mantém, excluir remove no servidor e avisa', async () => {
    const bill = useKashStore.getState().bills[0]!;
    await renderWithTheme(<AccountsScreen />);
    await fireEvent.press(screen.getByTestId(`bill-${bill.id}-delete`));
    expect(screen.getByTestId('bill-delete-dialog-title')).toHaveTextContent(`Excluir “${bill.name}”?`);
    await fireEvent.press(screen.getByTestId('bill-delete-dialog-cancel'));
    await flush();
    expect(useKashStore.getState().bills.some((b) => b.id === bill.id)).toBe(true);

    await fireEvent.press(screen.getByTestId(`bill-${bill.id}-delete`));
    await fireEvent.press(screen.getByTestId('bill-delete-dialog-confirm'));
    await flush();
    expect(useKashStore.getState().bills.some((b) => b.id === bill.id)).toBe(false);
    expect(mocked.deleteBill).toHaveBeenCalledWith(expect.anything(), bill.id);
    expect(useKashStore.getState().ui.toast).toBe(`Conta fixa “${bill.name}” excluída`);
    expect(screen.queryByTestId(`bill-${bill.id}`)).toBeNull();
  });

  it('conta pessoal da outra pessoa do casal: sem editar nem excluir', async () => {
    const bill = useKashStore.getState().bills[0]!;
    useKashStore.setState((s) => ({ bills: s.bills.map((b) => (b.id === bill.id ? { ...b, ownerId: 'u-2', householdId: null } : b)) }));
    await renderWithTheme(<AccountsScreen />);
    expect(screen.queryByTestId(`bill-${bill.id}-edit`)).toBeNull();
    expect(screen.queryByTestId(`bill-${bill.id}-delete`)).toBeNull();
  });
});
