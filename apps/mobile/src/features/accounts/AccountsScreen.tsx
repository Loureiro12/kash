import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Button, Card, CheckCircle, DashedButton, EmptyState, IconButton, Pressable, Screen, SegmentedControl, Text, TileIcon, radii, useDialog, useTheme } from '@/design-system';
import { DataGate } from '../navigation/DataGate';
import { canEditItem, formatBRL, totalBalance } from '@kash/domain';
import { useBillsSummary, useBillsView, useKashStore, useMoney, usePending } from '@/store';
import type { AccountsSegment } from '@/store';
import { RecurringSuggestions } from './RecurringSuggestions';
import { DebtsList } from '../debts/DebtsList';

/** Tela 5 — Contas (segmentado Bancárias | Fixas). */
export function AccountsScreen() {
  const segment = useKashStore((s) => s.ui.accountsSegment);
  const setSegment = useKashStore((s) => s.setAccountsSegment);
  // aberto por notificação (ex.: assinatura que ficou mais cara): /accounts?segmento=fixas
  const { segmento } = useLocalSearchParams<{ segmento?: string }>();
  useEffect(() => {
    if (segmento === 'fixas') setSegment('bills');
    else if (segmento === 'receber') setSegment('debts');
    else if (segmento === 'bancarias') setSegment('bank');
  }, [segmento, setSegment]);
  return (
    <Screen testID="accounts-screen" header={<Text variant="screenTitle">Contas</Text>}>
      <View style={{ marginTop: 4 }}>
        <SegmentedControl<AccountsSegment>
          value={segment}
          onChange={setSegment}
          options={[
            { value: 'bank', label: 'Bancárias', testID: 'seg-bank' },
            { value: 'bills', label: 'Fixas', testID: 'seg-bills' },
            { value: 'debts', label: 'A receber', testID: 'seg-debts' },
          ]}
        />
      </View>
      <DataGate>{segment === 'bank' ? <BankAccounts /> : segment === 'bills' ? <FixedBills /> : <DebtsList />}</DataGate>
    </Screen>
  );
}

function BankAccounts() {
  const money = useMoney();
  const accounts = useKashStore((s) => s.accounts);
  const openSheet = useKashStore((s) => s.openSheet);
  const openEdit = useKashStore((s) => s.openEdit);
  const openTransfer = useKashStore((s) => s.openTransfer);
  const router = useRouter();
  if (accounts.length === 0) {
    return (
      <View testID="accounts-bank">
        <EmptyState icon="wallet" title="Nenhuma conta ainda" description="Adicione sua conta corrente, poupança ou carteira pra ver o saldo total." actionLabel="Adicionar conta" onAction={() => openSheet('addAccount')} testID="accounts-empty-state" />
      </View>
    );
  }
  return (
    <View testID="accounts-bank">
      <Card padding={20} style={{ marginTop: 18, gap: 4 }}>
        <Text variant="meta" color="muted">
          Em todas as contas
        </Text>
        <Text variant="amountLarge" testID="accounts-total">
          {money(totalBalance(accounts))}
        </Text>
      </Card>
      {/* adicionar fica no alto, antes da lista (não some lá embaixo quando há muitas contas) */}
      <DashedButton label="+ Adicionar conta" onPress={() => openSheet('addAccount')} testID="accounts-add" style={{ marginTop: 14 }} />
      <View style={{ gap: 10, marginTop: 14 }}>
        {accounts.map((a) => (
          <Pressable
            key={a.id}
            onPress={() => openEdit({ kind: 'account', id: a.id })}
            testID={`account-${a.id}`}
            pressedOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`${a.name}, ${a.kind}, ${money(a.balance)}`}
            accessibilityHint="Abre a conta para editar"
          >
            <Card radius="card" padding={16} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <TileIcon initial={a.name[0] ?? '?'} color={a.color} mode="solid" size={42} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="title">{a.name}</Text>
                <Text variant="meta" color="muted">
                  {a.kind}
                </Text>
              </View>
              <Text variant="valueLg">{money(a.balance)}</Text>
            </Card>
          </Pressable>
        ))}
        {accounts.length >= 2 ? <Button label="⇄ Transferir entre contas" variant="soft" size="md" onPress={() => openTransfer()} testID="accounts-transfer" /> : null}
        {accounts.length > 0 ? <Button label="Importar extrato (OFX/CSV)" variant="secondary" size="md" onPress={() => router.push({ pathname: '/import', params: { type: 'account' } })} testID="accounts-import" /> : null}
      </View>
    </View>
  );
}

function FixedBills() {
  const bills = useBillsView();
  const openSheet = useKashStore((s) => s.openSheet);
  const summary = useBillsSummary();
  if (bills.length === 0) {
    return (
      <View testID="accounts-bills">
        <RecurringSuggestions />
        <EmptyState icon="calendar" title="Nenhuma conta fixa" description="Aluguel, internet, streaming: cadastre o que vence todo mês e nunca mais esqueça." actionLabel="Nova conta fixa" onAction={() => openSheet('addBill')} testID="bills-empty-state" />
      </View>
    );
  }
  return (
    <View testID="accounts-bills">
      <RecurringSuggestions />
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
        <Card radius="card" padding={16} style={{ flex: 1, gap: 4 }}>
          <Text variant="micro" color="muted">
            A pagar
          </Text>
          <Text variant="amountMedium" color="neg" testID="bills-pending">
            {formatBRL(summary.pendingTotal)}
          </Text>
        </Card>
        <Card radius="card" padding={16} style={{ flex: 1, gap: 4 }}>
          <Text variant="micro" color="muted">
            Pagas
          </Text>
          <Text variant="amountMedium" color="accentText" testID="bills-paid-count">
            {summary.paidCount}/{summary.count}
          </Text>
        </Card>
      </View>
      <DashedButton label="+ Nova conta fixa" onPress={() => openSheet('addBill')} testID="bills-add" style={{ marginTop: 14 }} />
      <Text variant="meta" color="muted" style={{ marginTop: 16 }}>
        Toque pra marcar como paga · segure pra editar
      </Text>
      <View style={{ gap: 10, marginTop: 10 }}>
        {bills.map((view) => (
          <BillRow key={view.bill.id} view={view} />
        ))}
      </View>
    </View>
  );
}

type BillView = ReturnType<typeof useBillsView>[number];

/** Conta fixa: toque marca/desmarca como paga; até o servidor confirmar, o círculo carrega e o toque fica bloqueado. */
function BillRow({ view: { bill: b, sourceName } }: { view: BillView }) {
  const toggle = useKashStore((s) => s.toggleBillPaid);
  const openEdit = useKashStore((s) => s.openEdit);
  const removeBill = useKashStore((s) => s.removeBill);
  const showToast = useKashStore((s) => s.showToast);
  // conta pessoal da outra pessoa do casal: só ela altera (sem editar/excluir aqui)
  const editable = useKashStore((s) => canEditItem(b, s.userId));
  const busy = usePending(`bill:${b.id}`);
  const dialog = useDialog();
  const { colors } = useTheme();

  const confirmDelete = async () => {
    const ok = await dialog.confirm({
      title: `Excluir “${b.name}”?`,
      message: 'Ela some das próximas contas e da previsão. Pagamentos já registrados continuam nos lançamentos.',
      icon: 'trash',
      tone: 'danger',
      confirmLabel: 'Excluir',
      testID: 'bill-delete-dialog',
    });
    if (!ok) return;
    removeBill(b.id);
    showToast(`Conta fixa “${b.name}” excluída`);
  };
  return (
    <Pressable
      onPress={() => toggle(b.id)}
      disabled={busy}
      onLongPress={() => openEdit({ kind: 'bill', id: b.id })}
      testID={`bill-${b.id}`}
      haptic="light"
      pressedOpacity={0.8}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: b.paid, busy }}
      accessibilityLabel={`${b.name}, ${b.paid ? 'paga' : `vence dia ${b.dueDay}`}${sourceName ? `, cobrada em ${sourceName}` : ''}`}
      accessibilityHint={editable ? 'Toque marca como paga; toque longo edita' : 'Toque marca como paga'}
    >
      <Card radius="card" padding={[14, 16]} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, opacity: busy ? 1 : b.paid ? 0.55 : 1 }}>
        <CheckCircle checked={b.paid} testID={`bill-${b.id}-check`} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text variant="title" numberOfLines={1} style={b.paid ? { textDecorationLine: 'line-through' } : null}>
            {b.name}
          </Text>
          <Text variant="meta" color="muted" numberOfLines={1} testID={`bill-${b.id}-status`}>
            {b.paid ? 'Paga' : `Vence dia ${b.dueDay}`}
            {sourceName ? ` · ${sourceName}` : ''}
          </Text>
        </View>
        <Text variant="valueLg">{formatBRL(b.amount)}</Text>
        {editable ? (
          <View style={{ flexDirection: 'row', gap: 6, marginLeft: -4 }}>
            <IconButton icon="edit" size={32} subtle onPress={() => openEdit({ kind: 'bill', id: b.id })} accessibilityLabel={`Editar ${b.name}`} testID={`bill-${b.id}-edit`} />
            <IconButton icon="trash" size={32} subtle onPress={() => void confirmDelete()} accessibilityLabel={`Excluir ${b.name}`} testID={`bill-${b.id}-delete`} />
          </View>
        ) : null}
        {/* esperando o servidor: conteúdo esmaecido e o carregando no meio do card (o toque fica bloqueado) */}
        {busy ? (
          <View style={[StyleSheet.absoluteFill, styles.busy, { backgroundColor: colors.overlay }]} testID={`bill-${b.id}-loading`}>
            <ActivityIndicator color={colors.text} />
          </View>
        ) : null}
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  busy: { alignItems: 'center', justifyContent: 'center', borderRadius: radii.card },
});
