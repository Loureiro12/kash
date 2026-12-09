import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import {
  Button,
  Card,
  CreditCardFace,
  EmptyState,
  Pressable,
  ProgressBar,
  Screen,
  ScreenTitle,
  SectionHeader,
  Text,
  cardAppearance,
  motion,
  radii,
  useTheme,
} from '@/design-system';
import { formatBRL, monthKey, monthKeyName, type Card as CardModel, type CardsSummary } from '@kash/domain';
import { now } from '@/lib/clock';
import { useCardsOverview, useKashStore, useMoney } from '@/store';
import { DataGate } from '../navigation/DataGate';
import { TxRow } from '../transactions/TxRow';

/** Aparência do cartão (cor personalizada ou gradiente pronto). */
export const gradientFor = (card: CardModel) => cardAppearance(card);

/** Tela 4 — Cartões. */
export function CardsScreen() {
  const { colors } = useTheme();
  const money = useMoney();
  const { list, selected, selectedTxs, selectedPlans, selectedBills, selectedInvoices, summary } = useCardsOverview();
  const openPayInvoice = useKashStore((s) => s.openPayInvoice);
  const openInvoice = selectedInvoices.find((i) => !i.paid);
  const lastPaid = selectedInvoices.find((i) => i.paid);
  const selectCard = useKashStore((s) => s.selectCard);
  const openSheet = useKashStore((s) => s.openSheet);
  const openEdit = useKashStore((s) => s.openEdit);
  const router = useRouter();

  return (
    <Screen testID="cards-screen" header={<ScreenTitle title="Cartões" subtitle="Toque num cartão pra ver a fatura." testID="cards-title" />}>
      <DataGate>
      {list.length === 0 ? (
        <EmptyState icon="card" title="Nenhum cartão ainda" description="Cadastre um cartão pra acompanhar a fatura, o limite e as parcelas." actionLabel="Adicionar cartão" onAction={() => openSheet('addCard')} testID="cards-empty-state" />
      ) : (
      <>
      {/* todos os cartões juntos: com 2 ou mais, o total do mês e a parte de cada um, de relance */}
      {list.length >= 2 ? <AllCardsSummary summary={summary} cards={list.map((c) => c.card)} selectedId={selected?.card.id ?? null} onSelect={selectCard} money={money} /> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: list.length >= 2 ? 16 : 6, marginRight: -20, marginLeft: -5 }} contentContainerStyle={{ gap: 12, paddingRight: 20, paddingLeft: 5, paddingVertical: 5 }}>
        {list.map(({ card, usage, dates }) => (
          <SelectableCard key={card.id} selected={selected?.card.id === card.id} onPress={() => selectCard(card.id)} testID={`card-${card.id}`}>
            <CreditCardFace
              name={card.name}
              gradient={gradientFor(card).colors}
              ink={gradientFor(card).ink}
              caption="Fatura atual"
              amount={money(usage.used)}
              last4={card.last4}
              footerRight={`fecha ${dates.closes}`}
            />
          </SelectableCard>
        ))}
        <Pressable
          onPress={() => openSheet('addCard')}
          testID="card-add"
          accessibilityRole="button"
          style={{ width: 120, height: 176, borderRadius: radii.creditCard, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line, alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          <Text variant="heroTitle" color="muted" style={{ fontFamily: 'Sora_500Medium', fontSize: 24 }}>
            +
          </Text>
          <Text variant="chip" color="muted">
            Novo cartão
          </Text>
        </Pressable>
      </ScrollView>
      </>
      )}
      {list.length > 0 ? (
        <Button
          label="Importar fatura"
          variant="soft"
          size="md"
          style={{ marginTop: 14 }}
          onPress={() => router.push({ pathname: '/import', params: { type: 'card', ...(selected ? { id: selected.card.id } : {}) } })}
          testID="cards-import"
        />
      ) : null}

      {selected ? (
        <>
          <Card padding={[18, 20]} style={{ marginTop: 18, gap: 12 }} testID="cards-limit">
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text variant="titleBold">Limite usado</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text variant="meta" color="muted" testID="cards-limit-pct">
                  {selected.usage.pct}%
                </Text>
                <Pressable onPress={() => openEdit({ kind: 'card', id: selected.card.id })} testID="card-edit" accessibilityRole="button" accessibilityLabel="Editar cartão" hitSlop={8}>
                  <Text variant="chip" color="accentText">
                    Editar
                  </Text>
                </Pressable>
              </View>
            </View>
            <ProgressBar pct={selected.usage.pct} height={10} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text variant="meta" color="muted">
                Disponível{' '}
                <Text variant="value" testID="cards-available">
                  {money(selected.usage.available)}
                </Text>
              </Text>
              <Text variant="meta" color="muted">
                Limite {formatBRL(selected.card.limit)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <Card variant="surface2" radius="input" padding={12} style={{ flex: 1, gap: 2 }}>
                <Text variant="micro" color="muted">
                  Fechamento
                </Text>
                <Text variant="value">{selected.dates.closes}</Text>
              </Card>
              <Card variant="surface2" radius="input" padding={12} style={{ flex: 1, gap: 2 }}>
                <Text variant="micro" color="muted">
                  Vencimento
                </Text>
                <Text variant="value">{selected.dates.due}</Text>
              </Card>
            </View>
          </Card>

          {openInvoice ? (
            <Card variant="accent" padding={[16, 18]} style={{ marginTop: 12, gap: 10 }} testID="cards-invoice-open">
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Text variant="titleBold" color="#0B0C0E">
                  Fatura de {openInvoice.monthName} fechada
                </Text>
                <Text variant="chip" color="#0B0C0E" opacity={0.75}>
                  vence {openInvoice.dueLabel}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text variant="amountCard" color="#0B0C0E" testID="cards-invoice-total">
                  {money(openInvoice.total)}
                </Text>
                <Button label="Pagar fatura" variant="inverse" size="sm" fullWidth={false} onPress={() => openPayInvoice(openInvoice.id)} testID="cards-invoice-pay" />
              </View>
            </Card>
          ) : lastPaid ? (
            <Text variant="meta" color="muted" style={{ marginTop: 12, marginLeft: 4 }} testID="cards-invoice-paid">
              Fatura de {lastPaid.monthName} paga{lastPaid.paidAt ? ` em ${lastPaid.paidAt.slice(8, 10)}/${lastPaid.paidAt.slice(5, 7)}` : ''} · {money(lastPaid.total)}
            </Text>
          ) : null}

          {selectedPlans.length > 0 ? (
            <>
              <SectionHeader title="Parcelas em aberto" />
              <View style={{ gap: 10, marginTop: 12 }}>
                {selectedPlans.map((p) => (
                  <Card key={p.id} radius="card" padding={[14, 16]} style={{ gap: 8 }} testID={`plan-${p.id}`}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
                      <Text variant="title" numberOfLines={1} style={{ flex: 1 }}>
                        {p.title}
                      </Text>
                      <Text variant="bodyBold">{formatBRL(p.perInstallment)}/mês</Text>
                    </View>
                    <ProgressBar pct={p.pct} height={6} />
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text variant="micro" color="muted" testID={`plan-${p.id}-progress`}>
                        parcela {p.current} de {p.installments}
                      </Text>
                      <Text variant="micro" color="muted">
                        {p.installments - p.current === 1 ? 'falta 1' : `faltam ${p.installments - p.current}`} · {formatBRL(p.remaining)} até {p.endsIn}
                      </Text>
                    </View>
                  </Card>
                ))}
              </View>
            </>
          ) : null}

          {selectedBills.length > 0 ? (
            <>
              <SectionHeader title="Cobranças recorrentes" />
              <Card radius="card" padding={0} style={{ marginTop: 12, overflow: 'hidden' }} testID="cards-bills">
                {selectedBills.map((b, i) => (
                  <View
                    key={b.id}
                    testID={`card-bill-${b.id}`}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: i < selectedBills.length - 1 ? 1 : 0, borderBottomColor: colors.line }}
                  >
                    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <Text variant="title" numberOfLines={1}>
                        {b.name}
                      </Text>
                      <Text variant="meta" color="muted">
                        {b.paid ? 'Já na fatura deste mês' : `Todo dia ${b.dueDay}`}
                      </Text>
                    </View>
                    <Text variant="value">{formatBRL(b.amount)}</Text>
                  </View>
                ))}
              </Card>
            </>
          ) : null}

          <SectionHeader title="Lançamentos da fatura" />
          <View style={{ marginTop: 6 }} testID="cards-txs">
            {selectedTxs.length === 0 ? (
              <Text variant="body" color="muted" align="center" style={{ paddingVertical: 28 }} testID="cards-empty">
                Nenhum gasto nesse cartão ainda.
              </Text>
            ) : (
              selectedTxs.map((t) => <TxRow key={t.id} tx={t} testID={`card-tx-${t.id}`} />)
            )}
          </View>
        </>
      ) : null}
      </DataGate>
    </Screen>
  );
}

/** Wrapper com outline 2px accent (offset 3) e scale .96→1 em 200ms. */
function SelectableCard({ selected, onPress, testID, children }: { selected: boolean; onPress: () => void; testID: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  const scale = useSharedValue(selected ? 1 : motion.cardInactiveScale);
  useEffect(() => {
    scale.value = withTiming(selected ? 1 : motion.cardInactiveScale, { duration: motion.duration.fast });
  }, [selected, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable onPress={onPress} testID={testID} haptic="selection" pressedOpacity={0.9} accessibilityRole="button" accessibilityState={{ selected }}>
      <Animated.View style={[{ padding: 3, borderRadius: radii.creditCard + 3, borderWidth: 2, borderColor: selected ? colors.accent : 'transparent', margin: -5 }, style]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

/**
 * Resumo de todos os cartões: quanto saiu no mês somando todos, uma barra dividida na cor de cada
 * cartão, a lista (valor e %, toque seleciona o cartão) e o limite usado somado.
 */
function AllCardsSummary({ summary, cards, selectedId, onSelect, money }: { summary: CardsSummary; cards: CardModel[]; selectedId: string | null; onSelect: (id: string) => void; money: (v: number) => string }) {
  const { colors } = useTheme();
  const colorOf = (id: string) => {
    const card = cards.find((c) => c.id === id);
    return card ? gradientFor(card).colors[0] : colors.muted;
  };
  const month = monthKeyName(monthKey(now()));
  const spent = summary.parts.filter((p) => p.amount > 0);
  return (
    <Card padding={[18, 20]} style={{ marginTop: 6, gap: 12 }} testID="cards-summary">
      <View style={{ gap: 2 }}>
        <Text variant="metaMedium" color="muted">
          Todos os cartões · {month}
        </Text>
        <Text variant="amountLarge" testID="cards-summary-total">
          {money(summary.total)}
        </Text>
      </View>

      {spent.length > 0 ? (
        <View style={{ flexDirection: 'row', height: 10, borderRadius: 99, overflow: 'hidden', gap: 2, backgroundColor: colors.surface2 }} testID="cards-summary-bar">
          {spent.map((p) => (
            <View key={p.cardId} style={{ flex: p.amount, backgroundColor: colorOf(p.cardId) }} />
          ))}
        </View>
      ) : (
        <Text variant="meta" color="muted" testID="cards-summary-empty">
          Nenhum gasto no cartão em {month} ainda.
        </Text>
      )}

      <View>
        {summary.parts.map((p, i) => (
          <Pressable
            key={p.cardId}
            onPress={() => onSelect(p.cardId)}
            testID={`cards-summary-${p.cardId}`}
            accessibilityRole="button"
            accessibilityState={{ selected: p.cardId === selectedId }}
            accessibilityLabel={`${p.name}: ${money(p.amount)}${p.amount > 0 ? `, ${p.pct}% do total` : ''}. Ver este cartão`}
            pressedOpacity={0.6}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.line }}
          >
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colorOf(p.cardId), borderWidth: 1, borderColor: colors.line }} />
            <Text variant={p.cardId === selectedId ? 'titleBold' : 'title'} numberOfLines={1} style={{ flex: 1 }}>
              {p.name}
            </Text>
            {p.amount > 0 ? (
              <Text variant="meta" color="muted">
                {p.pct}%
              </Text>
            ) : null}
            <Text variant="value" style={{ minWidth: 92, textAlign: 'right' }}>
              {money(p.amount)}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={{ gap: 6 }}>
        <ProgressBar pct={Math.min(100, summary.limitPct)} height={6} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <Text variant="meta" color="muted" testID="cards-summary-limit">
            {summary.limitPct}% do limite somado
          </Text>
          <Text variant="meta" color="muted">
            Disponível <Text variant="value">{money(summary.available)}</Text>
          </Text>
        </View>
      </View>
    </Card>
  );
}
