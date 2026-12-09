import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { Avatar, Card, Icon, IconButton, Pressable, ProgressBar, Screen, SectionHeader, Text, layout, radii, staticColors, useTheme, type IconName } from '@/design-system';
import { activeTravelTag, formatBRL, greetingFor, lastClosedMonth, overBudgetHint, tagSummary } from '@kash/domain';
import { now } from '@/lib/clock';
import { DATA_SOURCE } from '@/data/source';
import { useHomeSummary, useKashStore, useMoney, useMonthRecap, useNextDues, useRecentTxs } from '@/store';
import { ChecklistCard } from '@/features/onboarding/ChecklistCard';
import { AssistantFab } from '../assistant/AssistantFab';
import { ViewScopeChip } from '../household/ViewScopeChip';
import { DataGate } from '../navigation/DataGate';
import { TxRow } from '../transactions/TxRow';
import { HomeHeaderSkeleton, HomeSkeleton } from './HomeSkeleton';

/**
 * Tela 3 — Início. Um número em destaque (quanto ainda dá pra gastar no mês) e o essencial:
 * saldo numa linha, os 2 próximos vencimentos e os 3 últimos lançamentos. O detalhe (hoje, semana,
 * limite dividido, previsão) fica no Relatório; o saldo por conta, em Contas.
 */
export function HomeScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const money = useMoney();
  const user = useKashStore((s) => s.user);
  const hideValues = useKashStore((s) => s.settings.hideValues);
  const toggleHide = useKashStore((s) => s.toggleHideValues);
  const setAccountsSegment = useKashStore((s) => s.setAccountsSegment);
  const summary = useHomeSummary();
  const dues = useNextDues(2);
  const recent = useRecentTxs(3);
  // primeiros 7 dias do mês: a retrospectiva do mês que fechou
  const recapMonth = lastClosedMonth(now());
  const recap = useMonthRecap(recapMonth);
  const showRecap = !!recap && now().getDate() <= 7;
  // modo viagem ligado: faixa com o gasto da viagem até agora
  const travelTag = useKashStore((s) => activeTravelTag(s.settings, now()));
  const travelSpent = useKashStore((s) => (travelTag ? (tagSummary(s.txs, travelTag)?.spent ?? 0) : 0));
  // até o snapshot chegar, nada do conteúdo (nem o nome) aparece: só o esqueleto
  const loading = useKashStore((s) => s.ui.dataStatus === 'loading');
  const showFab = !loading && DATA_SOURCE === 'remote';

  const goToAccounts = (segment: 'bank' | 'bills') => {
    setAccountsSegment(segment);
    router.navigate('/accounts');
  };

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable onPress={() => router.push('/profile')} testID="home-avatar" accessibilityRole="button" accessibilityLabel="Abrir perfil" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar initial={user.name[0] ?? 'K'} />
          <View>
            <Text variant="meta" color="muted">
              {greetingFor(now())}
            </Text>
            <Text variant="titleLg">{user.name.split(' ')[0]}</Text>
          </View>
        </Pressable>
        <IconButton
          icon={hideValues ? 'eye-off' : 'eye'}
          onPress={toggleHide}
          accessibilityLabel={hideValues ? 'Mostrar valores' : 'Ocultar valores'}
          testID="home-toggle-hide"
          style={{ marginLeft: 'auto' }}
        />
    </View>
  );

  const { budget, spent, budgetStatus } = summary;
  const hasBudget = budget > 0;
  const over = hasBudget && budgetStatus.left < 0;
  // texto do card: tinta escura no verde e no vermelho do tema escuro (7,7:1); branco no vermelho do tema claro (5,1:1)
  const ink = over && !isDark ? staticColors.white : staticColors.ink;
  const track = over && !isDark ? staticColors.trackOnNegLight : staticColors.trackOnAccent;

  return (
    <View style={{ flex: 1 }}>
    <Screen testID="home-screen" header={loading ? <HomeHeaderSkeleton /> : header} contentStyle={showFab ? { paddingBottom: layout.screenPaddingBottom + 72 } : undefined}>
      <DataGate skeleton={<HomeSkeleton />}>
      <ChecklistCard />
      <ViewScopeChip />

      {/* Destaque: quanto ainda dá pra gastar no mês (o detalhe fica no Relatório).
          Passou do limite: o card fica vermelho, com aviso, quanto passou e quantos dias faltam pro mês virar. */}
      <Card
        variant="accent"
        radius="cardXl"
        padding={[22, 20]}
        onPress={() => router.push('/report')}
        style={[{ marginTop: 10, gap: 6 }, over ? { backgroundColor: isDark ? colors.neg : staticColors.negCardLight } : null]}
        testID="home-budget-card"
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {over ? (
            <View testID="home-over-icon">
              <Icon name="alert" size={15} color={ink} />
            </View>
          ) : null}
          <Text variant="metaMedium" color={ink} opacity={over ? 1 : 0.75} testID="home-left-label">
            {!hasBudget ? 'Gastos do mês' : over ? 'Você passou do limite do mês' : 'Pode gastar até o fim do mês'}
          </Text>
        </View>
        <Text variant="balance" color={ink} numberOfLines={1} adjustsFontSizeToFit testID="home-left">
          {money(hasBudget ? Math.abs(budgetStatus.left) : spent)}
          {over ? <Text variant="titleLg" color={ink}> acima</Text> : null}
        </Text>
        {over ? (
          <Text variant="chip" color={ink} testID="home-over-hint">
            {overBudgetHint(now())}
          </Text>
        ) : null}
        {hasBudget ? <ProgressBar pct={budgetStatus.pct} height={8} trackColor={track} fillColor={ink} style={{ marginTop: 8 }} /> : null}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, marginTop: 6 }}>
          <Text variant="chip" color={ink} style={{ flex: 1 }} numberOfLines={1} testID="home-month-spent">
            {hasBudget ? `Gastou ${money(spent)} de ${formatBRL(budget)}` : 'Sem limite mensal definido'}
          </Text>
          <Text variant="chip" color={ink} opacity={0.75}>
            relatório →
          </Text>
        </View>
      </Card>

      {/* Saldo: uma linha discreta; o detalhe por conta fica em Contas */}
      <Card padding={[2, 0]} style={{ marginTop: 12 }}>
        <HomeRow title="Saldo nas contas" value={money(summary.totalBalance)} valueTestID="home-balance" onPress={() => goToAccounts('bank')} testID="home-balance-row" />
      </Card>

      {/* Atalhos para as principais ferramentas */}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }} testID="home-shortcuts">
        <Shortcut label="Análise" icon="sparkles" hint="Seus números e a leitura da IA" accent onPress={() => router.push('/report')} testID="home-shortcut-analysis" />
        <Shortcut label="Lançamentos" icon="list" hint="Todos os gastos e entradas, com busca" onPress={() => router.push('/transactions')} testID="home-shortcut-transactions" />
        <Shortcut label="Metas" icon="target" hint="Quanto falta para cada meta" onPress={() => router.push('/goals')} testID="home-shortcut-goals" />
        <Shortcut label="Previsão" icon="calendar" hint="Contas fixas e parcelas dos próximos meses" onPress={() => router.push('/forecast')} testID="home-shortcut-forecast" />
      </View>

      {travelTag ? (
        <Pressable
          onPress={() => router.push({ pathname: '/tags/[tag]', params: { tag: travelTag } })}
          accessibilityRole="button"
          accessibilityLabel={`Modo viagem ${travelTag}, ${formatBRL(travelSpent)} até agora. Abrir`}
          testID="home-travel"
          style={{ marginTop: 12 }}
        >
          <Card padding={[12, 16]} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.accentText }}>
            <Icon name="target" size={18} color={colors.accentText} />
            <Text variant="bodySemibold" style={{ flex: 1 }} numberOfLines={1}>
              Modo viagem · {travelTag}
            </Text>
            <Text variant="value" testID="home-travel-spent">
              {money(travelSpent)}
            </Text>
          </Card>
        </Pressable>
      ) : null}

      {showRecap && recap ? (
        <Pressable
          onPress={() => router.push({ pathname: '/recap', params: { mes: recapMonth } })}
          accessibilityRole="button"
          accessibilityLabel={`Sua retrospectiva de ${recap.name} chegou. Abrir`}
          testID="home-recap"
          style={{ marginTop: 12 }}
        >
          <Card padding={16} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Icon name="sparkles" size={20} color={colors.accentText} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="titleBold">Sua retrospectiva de {recap.name} chegou</Text>
              <Text variant="meta" color="muted">
                Quanto entrou, saiu e onde você mais gastou. Dá pra compartilhar.
              </Text>
            </View>
            <Icon name="chevron-right" size={18} color={colors.muted} />
          </Card>
        </Pressable>
      ) : null}

      {/* Próximas contas: só as 2 mais urgentes (faturas e contas fixas juntas, por data) */}
      <SectionHeader title="Próximas contas" actionLabel="ver todas" onAction={() => goToAccounts('bills')} actionTestID="home-bills-see-all" />
      {dues.length > 0 ? (
        <Card padding={[2, 0]} style={{ marginTop: 12 }}>
          {dues.map((d, i) => (
            <HomeRow
              key={`${d.kind}-${d.id}`}
              icon={d.kind === 'invoice' ? 'card' : 'calendar'}
              title={d.title}
              subtitle={d.label}
              alert={d.overdue}
              value={money(d.amount)}
              divider={i < dues.length - 1}
              onPress={() => (d.kind === 'invoice' ? router.navigate('/cards') : goToAccounts('bills'))}
              testID={d.kind === 'invoice' ? `home-invoice-${d.id}` : `home-bill-${d.id}`}
            />
          ))}
        </Card>
      ) : (
        <Text variant="body" color="muted" style={{ marginTop: 12 }} testID="home-bills-empty">
          Tudo pago por aqui. 🎉
        </Text>
      )}

      {/* Últimos lançamentos */}
      <SectionHeader title="Últimos lançamentos" actionLabel="ver todos" onAction={() => router.push('/transactions')} actionTestID="home-txs-see-all" />
      <View style={{ marginTop: 6 }} testID="home-recent">
        {recent.map((t) => (
          <TxRow key={t.id} tx={t} testID={`tx-${t.id}`} />
        ))}
      </View>
      </DataGate>
    </Screen>
    {/* assistente (Claude): só com o servidor e os dados carregados */}
    {showFab ? <AssistantFab /> : null}
    </View>
  );
}

/** Linha do Início (saldo, próximas contas): ícone opcional, título, sub (vermelho se `alert`), valor em destaque e chevron. */
function HomeRow({ icon, title, subtitle, alert, value, divider, onPress, testID, valueTestID }: { icon?: IconName; title: string; subtitle?: string; alert?: boolean; value: string; divider?: boolean; onPress: () => void; testID: string; valueTestID?: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      pressedOpacity={0.6}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: divider ? 1 : 0, borderBottomColor: colors.line }}
    >
      {icon ? (
        <View style={{ width: 34, height: 34, borderRadius: radii.icon, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={16} color={colors.text} />
        </View>
      ) : null}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text variant="title" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="meta" color={alert ? 'neg' : 'muted'} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Text variant="value" testID={valueTestID}>
        {value}
      </Text>
      <Icon name="chevron-right" size={16} color={colors.muted} strokeWidth={2} />
    </Pressable>
  );
}

/** Atalho do Início: ícone num quadrado e o nome embaixo (4 lado a lado). */
function Shortcut({ label, icon, hint, accent, onPress, testID }: { label: string; icon: IconName; hint: string; accent?: boolean; onPress: () => void; testID: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      haptic="selection"
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      style={{ flex: 1, alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 4, borderRadius: radii.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}
    >
      <View style={{ width: 38, height: 38, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', backgroundColor: accent ? colors.posSoft : colors.surface2 }}>
        <Icon name={icon} size={19} color={accent ? colors.accentText : colors.text} />
      </View>
      <Text variant="microSemibold" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
        {label}
      </Text>
    </Pressable>
  );
}
