import { fireEvent, screen } from '@testing-library/react-native';
import React from 'react';
import { FloatingTabBar } from '@/features/navigation/FloatingTabBar';
import { ProfileScreen } from '@/features/profile/ProfileScreen';
import { useKashStore } from '@/store';
import { renderWithTheme } from '@/test/render';

const mockRouter = { push: jest.fn(), navigate: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) };
let mockPath = '/';
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, usePathname: () => mockPath, useLocalSearchParams: () => ({}) }));

beforeEach(() => {
  mockPath = '/';
  useKashStore.getState().reset();
  useKashStore.setState((s) => ({ user: { ...s.user, name: 'lara Mendes' }, ui: { ...s.ui, dataStatus: 'ready' } }));
  jest.clearAllMocks();
});

describe('barra de baixo', () => {
  it('Início, Cartões, +, Contas e Perfil (com a inicial); Metas saiu da barra', async () => {
    await renderWithTheme(<FloatingTabBar />);
    for (const id of ['tab-home', 'tab-cards', 'tab-add', 'tab-accounts', 'tab-profile']) expect(screen.getByTestId(id)).toBeOnTheScreen();
    expect(screen.queryByTestId('tab-goals')).toBeNull();
    expect(screen.getByTestId('tab-profile-avatar')).toHaveTextContent('L');
    await fireEvent.press(screen.getByTestId('tab-profile'));
    expect(mockRouter.navigate).toHaveBeenCalledWith('/profile');
  });

  it('aba Análise entre Início e Cartões: abre a tela e fica ativa nela', async () => {
    mockPath = '/analysis';
    await renderWithTheme(<FloatingTabBar />);
    expect(screen.getByTestId('tab-analysis')).toBeSelected();
    expect(screen.getByTestId('tab-analysis').props.accessibilityLabel).toBe('Análise');
    await fireEvent.press(screen.getByTestId('tab-analysis'));
    expect(mockRouter.navigate).toHaveBeenCalledWith('/analysis');
  });

  it('Perfil fica ativo também nas páginas internas dele', async () => {
    mockPath = '/profile/shared';
    await renderWithTheme(<FloatingTabBar />);
    expect(screen.getByTestId('tab-profile')).toBeSelected();
    expect(screen.getByTestId('tab-home')).not.toBeSelected();
  });
});

describe('Perfil organizado', () => {
  it('atalhos para Metas e Conta do casal, seções por assunto e a zona de cuidado no fim', async () => {
    await renderWithTheme(<ProfileScreen />);
    expect(screen.getByTestId('profile-goals-subtitle')).toHaveTextContent(/metas · R\$/);
    expect(screen.getByTestId('profile-shared-subtitle')).toHaveTextContent('Convide seu par');
    for (const t of ['Meu dinheiro', 'Avisos', 'App e segurança', 'Ajuda', 'Zona de cuidado']) expect(screen.getByText(t)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('profile-goals'));
    expect(mockRouter.push).toHaveBeenCalledWith('/goals');
    await fireEvent.press(screen.getByTestId('profile-tags'));
    expect(mockRouter.push).toHaveBeenCalledWith('/tags');
    expect(screen.getByTestId('profile-danger')).toHaveTextContent(/Zerar meus dados.*Excluir conta/);
  });
});
