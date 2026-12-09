import { fireEvent, screen } from '@testing-library/react-native';
import React from 'react';
import { ProfileScreen } from '@/features/profile/ProfileScreen';
import { useKashStore } from '@/store';
import { renderWithTheme } from '@/test/render';

jest.mock('@/services/telemetry', () => ({ track: jest.fn(), setTelemetryEnabled: jest.fn(), telemetryPreference: { get: jest.fn(async () => true) } }));
const mockRouter = { push: jest.fn(), navigate: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, usePathname: () => '/profile' }));

const logout = jest.fn(async () => {});

beforeEach(() => {
  useKashStore.getState().reset();
  useKashStore.setState({ auth: 'app', userId: 'u-1', logout });
  useKashStore.setState((s) => ({ settings: { ...s.settings, onboardingDone: true, checklistHidden: true } }));
  jest.clearAllMocks();
});

async function tapLogout() {
  await renderWithTheme(<ProfileScreen />);
  await fireEvent.press(screen.getByTestId('profile-logout'));
  expect(screen.getByTestId('logout-dialog-title')).toHaveTextContent('Sair da conta?');
}

describe('Sair da conta', () => {
  it('pede confirmação no diálogo e só sai ao tocar em Sair', async () => {
    await tapLogout();
    expect(logout).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('logout-dialog-confirm'));
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('Cancelar mantém a pessoa logada', async () => {
    await tapLogout();
    await fireEvent.press(screen.getByTestId('logout-dialog-cancel'));
    expect(logout).not.toHaveBeenCalled();
  });

  it('tocar fora do diálogo também cancela', async () => {
    await tapLogout();
    await fireEvent.press(screen.getByTestId('logout-dialog-overlay', { includeHiddenElements: true }));
    expect(logout).not.toHaveBeenCalled();
  });
});
