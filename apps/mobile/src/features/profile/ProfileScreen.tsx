import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Avatar, Button, Card, Icon, ListRow, Pressable, Screen, Switch, Text, useDialog, useTheme, type IconName } from '@/design-system';
import { activeTravelTag, formatBRL } from '@kash/domain';
import { useAlertPrefs, useToggleAlertPref, useToggleBillReminder } from '@/features/notifications';
import { APP_VERSION } from '@/lib/appVersion';
import { setTelemetryEnabled, telemetryPreference } from '@/services/telemetry';
import { now } from '@/lib/clock';
import { useKashStore } from '@/store';
import { useExportData } from './useExportData';

/**
 * Tela 9 — Perfil (aba da barra). Organizado por assunto: quem sou, atalhos (Metas e Conta do casal),
 * meu dinheiro, avisos, app e segurança, ajuda e, por último e separada, a zona de cuidado.
 */
export function ProfileScreen() {
  const router = useRouter();
  const user = useKashStore((s) => s.user);
  const settings = useKashStore((s) => s.settings);
  const categoryCount = useKashStore((s) => s.categories.length);
  const sharedLabel = useKashStore((s) => {
    const partner = s.household?.members.find((m) => m.userId !== s.userId);
    return partner ? `Dividindo com ${partner.name.split(/\s+/)[0]}` : s.household?.invite ? 'Convite enviado' : 'Convide seu par';
  });
  const goalsLabel = useKashStore((s) => {
    if (s.goals.length === 0) return 'Crie a primeira';
    const saved = s.goals.reduce((a, g) => a + g.saved, 0);
    return `${s.goals.length} ${s.goals.length === 1 ? 'meta' : 'metas'} · ${s.settings.hideValues ? 'R$ ••••' : formatBRL(saved)}`;
  });
  const travelLabel = useKashStore((s) => {
    const tag = activeTravelTag(s.settings, now());
    return tag ? `Modo viagem ligado: ${tag}` : null;
  });
  const toggleTheme = useKashStore((s) => s.toggleTheme);
  const toggleBillReminder = useToggleBillReminder();
  const toggleAlert = useToggleAlertPref();
  const alertPrefs = useAlertPrefs();
  useEffect(() => {
    void useAlertPrefs.getState().load();
  }, []);
  const toggleEmail = useKashStore((s) => s.toggleEmailReminder);
  const setChecklistHidden = useKashStore((s) => s.setChecklistHidden);
  const showToast = useKashStore((s) => s.showToast);
  const toggleEmailReminder = () => {
    const on = !settings.emailReminder;
    toggleEmail();
    showToast(on ? `Lembretes por e-mail ligados: chegam às 9h em ${user.email}` : 'Lembretes por e-mail desligados');
  };
  const logout = useKashStore((s) => s.logout);
  const dialog = useDialog();
  const confirmLogout = async () => {
    const ok = await dialog.confirm({
      title: 'Sair da conta?',
      message: 'Seus dados continuam salvos. Para voltar, é só entrar de novo com o mesmo e-mail.',
      icon: 'logout',
      tone: 'danger',
      confirmLabel: 'Sair',
      testID: 'logout-dialog',
    });
    if (ok) await logout();
  };
  const openSheet = useKashStore((s) => s.openSheet);
  const { exportData, exporting } = useExportData();
  // Analytics, Crashlytics e Performance: preferência do aparelho (ligada por padrão)
  const [shareUsage, setShareUsage] = useState(true);
  useEffect(() => {
    void telemetryPreference.get().then(setShareUsage);
  }, []);
  const toggleShareUsage = async (on: boolean) => {
    setShareUsage(on);
    await setTelemetryEnabled(on);
    showToast(on ? 'Dados de uso ligados. Obrigado por ajudar a melhorar o Kash!' : 'Dados de uso desligados neste aparelho');
  };

  return (
    <Screen testID="profile-screen" header={<Text variant="screenTitle">Perfil</Text>}>
      {/* quem sou: toque abre os dados pessoais */}
      <Pressable onPress={() => router.push('/profile/personal')} accessibilityRole="button" accessibilityLabel={`${user.name}, ${user.email}. Editar dados pessoais`} testID="profile-identity" style={{ marginTop: 6 }}>
        <Card padding={18} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Avatar initial={user.name[0] ?? 'K'} size={56} />
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text variant="titleLg">{user.name}</Text>
            <Text variant="meta" color="muted" numberOfLines={1}>
              {user.email}
            </Text>
          </View>
          <Button label="Editar" variant="secondary" size="xs" fullWidth={false} onPress={() => router.push('/profile/personal')} testID="profile-edit" />
        </Card>
      </Pressable>

      {/* atalhos grandes: o que mais se usa daqui */}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        <Shortcut icon="target" title="Metas" subtitle={goalsLabel} onPress={() => router.push('/goals')} testID="profile-goals" />
        <Shortcut icon="sparkles" title="Conta do casal" subtitle={sharedLabel} onPress={() => router.push('/profile/shared')} testID="profile-shared" />
      </View>

      <Eyebrow>Meu dinheiro</Eyebrow>
      <Group>
        <ListRow title="Limite mensal" value={`${formatBRL(settings.monthlyBudget)}${settings.cardBudget > 0 ? ' · dividido' : ''}`} onPress={() => router.push('/profile/budget')} testID="profile-budget" />
        <ListRow title="Categorias" value={`${categoryCount}`} onPress={() => router.push('/profile/categories')} testID="profile-categories" />
        <ListRow title="Tags e modo viagem" subtitle={travelLabel ?? 'Junte os gastos de uma viagem ou de um evento'} onPress={() => router.push('/tags')} testID="profile-tags" />
        <ListRow title="Importar fatura ou extrato" subtitle="PDF do cartão, OFX ou CSV do banco" onPress={() => router.push('/import')} testID="profile-import" />
        <ListRow title="Exportar meus dados" subtitle={exporting ? 'Preparando o arquivo…' : 'Arquivo com tudo que você lançou'} onPress={() => void exportData()} divider={false} testID="profile-export" />
      </Group>

      <Eyebrow>Avisos</Eyebrow>
      <Group>
        <ListRow
          title="Lembrete de contas"
          subtitle="Contas fixas e faturas, 2 dias antes de vencer"
          trailing={<Switch value={settings.billReminder} onValueChange={(v) => void toggleBillReminder(v)} testID="profile-reminder-switch" accessibilityLabel="Lembrete de contas" />}
          onPress={() => void toggleBillReminder()}
          testID="profile-reminder"
        />
        <ListRow
          title="Alertas de gastos"
          subtitle="80% do limite, ritmo do mês e categoria fora do normal"
          trailing={<Switch value={alertPrefs.spending} onValueChange={(v) => void toggleAlert('spending', v)} testID="profile-alerts-switch" accessibilityLabel="Alertas de gastos" />}
          onPress={() => void toggleAlert('spending', !alertPrefs.spending)}
          testID="profile-alerts"
        />
        <ListRow
          title="Resumos da semana e do mês"
          subtitle="Domingo às 19h e a retrospectiva no dia 1º"
          trailing={<Switch value={alertPrefs.weekly} onValueChange={(v) => void toggleAlert('weekly', v)} testID="profile-weekly-switch" accessibilityLabel="Resumos da semana e do mês" />}
          onPress={() => void toggleAlert('weekly', !alertPrefs.weekly)}
          testID="profile-weekly"
        />
        <ListRow
          title="Lembrete por e-mail"
          subtitle={settings.emailReminder ? `Às 9h em ${user.email}` : 'E-mail às 9h, 2 dias antes do vencimento'}
          trailing={<Switch value={settings.emailReminder} onValueChange={toggleEmailReminder} testID="profile-email-reminder-switch" accessibilityLabel="Lembrete por e-mail" />}
          onPress={toggleEmailReminder}
          divider={false}
          testID="profile-email-reminder"
        />
      </Group>

      <Eyebrow>App e segurança</Eyebrow>
      <Group>
        <ListRow title="Segurança" value="Senha, biometria" onPress={() => router.push('/profile/security')} testID="profile-security" />
        <ListRow title="Tema escuro" trailing={<Switch value={settings.theme === 'dark'} onValueChange={toggleTheme} testID="profile-theme-switch" accessibilityLabel="Tema escuro" />} onPress={toggleTheme} testID="profile-theme" />
        <ListRow title="Moeda" value="Real (R$)" onPress={() => router.push('/profile/currency')} testID="profile-currency" />
        <ListRow
          title="Compartilhar dados de uso"
          subtitle={shareUsage ? 'Uso, erros e desempenho, sem seus valores' : 'Desligado neste aparelho'}
          trailing={<Switch value={shareUsage} onValueChange={(v) => void toggleShareUsage(v)} testID="profile-telemetry-switch" accessibilityLabel="Compartilhar dados de uso" />}
          onPress={() => void toggleShareUsage(!shareUsage)}
          divider={false}
          testID="profile-telemetry"
        />
      </Group>

      <Eyebrow>Ajuda</Eyebrow>
      <Group>
        <ListRow title="Ajuda e suporte" subtitle="Perguntas frequentes, Siri, widget e contato" onPress={() => router.push('/profile/help')} testID="profile-help" />
        {settings.checklistHidden ? (
          <ListRow
            title="Primeiros passos"
            subtitle="Mostrar de novo o guia no Início"
            onPress={() => {
              setChecklistHidden(false);
              router.navigate('/');
            }}
            testID="profile-show-checklist"
          />
        ) : null}
        <ListRow title="Termos de uso" onPress={() => router.push('/terms')} testID="profile-terms" />
        <ListRow title="Política de privacidade" onPress={() => router.push('/privacy')} testID="profile-privacy" />
        <ListRow title="Versão" value={APP_VERSION} chevron={false} divider={false} testID="profile-version" />
      </Group>

      <View style={{ marginTop: 24 }}>
        <Button label="Sair da conta" variant="surface" size="md" onPress={() => void confirmLogout()} testID="profile-logout" />
      </View>

      {/* ações que apagam dados: separadas e explicadas */}
      <Eyebrow>Zona de cuidado</Eyebrow>
      <Card padding={16} style={{ gap: 10 }} testID="profile-danger">
        <Text variant="meta" color="muted">
          Zerar apaga seus lançamentos, contas, cartões e metas pessoais e recomeça do zero. Excluir apaga a conta para sempre.
        </Text>
        <Button label="Zerar meus dados" variant="surface" size="md" onPress={() => openSheet('resetData')} testID="profile-reset" />
        <Button label="Excluir conta" variant="dangerSoft" size="md" onPress={() => openSheet('deleteAccount')} testID="profile-delete" />
      </Card>
    </Screen>
  );
}

/** atalho grande (Metas, Conta do casal) */
function Shortcut({ icon, title, subtitle, onPress, testID }: { icon: IconName; title: string; subtitle: string; onPress: () => void; testID: string }) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, ${subtitle}`} testID={testID} style={{ flex: 1 }}>
      <Card padding={16} style={{ gap: 10, minHeight: 112 }}>
        <View style={{ width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.posSoft }}>
          <Icon name={icon} size={18} color={colors.accentText} />
        </View>
        <View style={{ gap: 2 }}>
          <Text variant="titleBold">{title}</Text>
          <Text variant="meta" color="muted" numberOfLines={2} testID={`${testID}-subtitle`}>
            {subtitle}
          </Text>
        </View>
      </Card>
    </Pressable>
  );
}

function Eyebrow({ children }: { children: string }) {
  return (
    <Text variant="eyebrow" color="muted" style={{ marginTop: 24, marginBottom: 10, marginLeft: 4 }}>
      {children}
    </Text>
  );
}

function Group({ children }: { children: React.ReactNode }) {
  return (
    <Card padding={0} style={{ overflow: 'hidden' }}>
      {children}
    </Card>
  );
}
