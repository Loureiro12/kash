import { Sora_400Regular, Sora_500Medium, Sora_600SemiBold, Sora_700Bold, Sora_800ExtraBold, useFonts } from '@expo-google-fonts/sora';
import { Stack, usePathname, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { QUERY_CACHE_BUSTER, queryClient, queryPersister } from '@/data/queryClient';
import { installRemoteActions } from '@/data/remoteActions';
import { installTelemetryEvents } from '@/data/telemetryEvents';
import { darkColors, DialogProvider, ThemeProvider, useTheme } from '@/design-system';
import { useAuthLinks } from '@/features/auth/useAuthLinks';
import { AppLock } from '@/features/security/AppLock';
import { useAutoLock } from '@/features/security/useBiometrics';
import { ToastHost } from '@/features/navigation/SheetsHost';
import { AnimatedSplash } from '@/features/splash/AnimatedSplash';
import { identify, initTelemetry, reportError, trackScreen } from '@/services/telemetry';
import { useKashStore } from '@/store';

void SplashScreen.preventAutoHideAsync();
installRemoteActions();
installTelemetryEvents();
void initTelemetry();

/**
 * Erro ao desenhar uma tela: vai para o Crashlytics e a pessoa pode tentar de novo. Fica fora do
 * ThemeProvider (o erro pode ter vindo dele), por isso usa os tokens do tema escuro direto.
 * (Erros fora da renderização e crashes nativos o Crashlytics já captura sozinho.)
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    reportError(error, 'ErrorBoundary');
  }, [error]);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16, backgroundColor: darkColors.bg }} testID="error-boundary">
      <Text style={{ color: darkColors.text, fontSize: 20, fontWeight: '700', textAlign: 'center' }}>Algo deu errado nesta tela.</Text>
      <Text style={{ color: darkColors.muted, fontSize: 14, textAlign: 'center' }}>Já registramos o problema. Tente de novo; seus dados estão salvos.</Text>
      <Pressable onPress={() => void retry()} accessibilityRole="button" testID="error-boundary-retry" style={{ paddingHorizontal: 20, paddingVertical: 12, borderRadius: 14, backgroundColor: darkColors.accent }}>
        <Text style={{ color: darkColors.onAccent, fontWeight: '700' }}>Tentar de novo</Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Sora_400Regular, Sora_500Medium, Sora_600SemiBold, Sora_700Bold, Sora_800ExtraBold });
  const theme = useKashStore((s) => s.settings.theme);
  // A splash nativa (logo estático) dá lugar à animada assim que as fontes carregam.
  const [splashDone, setSplashDone] = useState(false);
  const authReady = useKashStore((s) => s.auth !== 'booting');
  const finishSplash = useCallback(() => setSplashDone(true), []);

  useEffect(() => {
    if (fontsLoaded) void SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PersistQueryClientProvider client={queryClient} persistOptions={{ persister: queryPersister, buster: QUERY_CACHE_BUSTER }}>
        <ThemeProvider mode={theme}>
          <DialogProvider>
            <RootNavigator />
            <AppLock ready={splashDone && authReady} />
            {!splashDone || !authReady ? <AnimatedSplash onFinish={finishSplash} holdUntil={authReady} /> : null}
          </DialogProvider>
        </ThemeProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator() {
  const { colors, isDark } = useTheme();
  const auth = useKashStore((s) => s.auth);
  const rolloverIfNeeded = useKashStore((s) => s.rolloverIfNeeded);
  const bootstrapAuth = useKashStore((s) => s.bootstrapAuth);

  // Sessão guardada decide a primeira tela (a splash animada cobre a leitura).
  useEffect(() => {
    void bootstrapAuth();
  }, [bootstrapAuth]);
  useAuthLinks();
  useAutoLock();
  useTelemetryTracking();

  // Virada de mês: ao abrir e sempre que o app volta pro primeiro plano.
  useEffect(() => {
    rolloverIfNeeded();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') rolloverIfNeeded();
    });
    return () => sub.remove();
  }, [rolloverIfNeeded]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.bg);
  }, [colors.bg]);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Protected guard={auth !== 'app' && auth !== 'booting'}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={auth === 'app'}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
      </Stack>
      <ToastHost />
    </>
  );
}

/** Telas vistas (rota do Expo Router) e a pessoa logada pelo id interno, no Analytics e no Crashlytics. */
function useTelemetryTracking() {
  const pathname = usePathname();
  const userId = useKashStore((s) => s.userId);
  useEffect(() => {
    if (pathname) trackScreen(pathname);
  }, [pathname]);
  useEffect(() => {
    identify(userId);
  }, [userId]);
}
