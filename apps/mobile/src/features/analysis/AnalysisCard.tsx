import type { FinanceAnalysis } from '@kash/supabase-client';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Badge, Button, Card, Icon, Text, useTheme, type IconName } from '@/design-system';
import { now } from '@/lib/clock';
import { useKashStore } from '@/store';
import { useFinanceAnalysis } from './useFinanceAnalysis';

const STATUS: Record<FinanceAnalysis['status'], { label: string; tone: 'pos' | 'neutral' | 'neg' }> = {
  good: { label: 'Indo bem', tone: 'pos' },
  attention: { label: 'Atenção', tone: 'neutral' },
  alert: { label: 'Alerta', tone: 'neg' },
};

const POINT: Record<FinanceAnalysis['points'][number]['kind'], { icon: IconName; label: string }> = {
  positive: { icon: 'thumbs-up', label: 'Indo bem' },
  attention: { icon: 'alert', label: 'Atenção' },
  tip: { icon: 'lightbulb', label: 'Dica' },
};

/** "hoje às 14:20" / "ontem às 9:05" / "em 12/11" */
export function generatedLabel(iso: string, today: Date): string {
  const d = new Date(iso);
  const time = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((startOf(today) - startOf(d)) / 86_400_000);
  if (days <= 0) return `hoje às ${time}`;
  if (days === 1) return `ontem às ${time}`;
  return `em ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Card da aba Análise: leitura do mês feita pela IA (status, resumo e de 3 a 5 pontos: o que vai bem,
 * onde prestar atenção e dicas). Só gera quando a pessoa pede; a última fica salva no aparelho.
 */
export function AnalysisCard() {
  const { colors } = useTheme();
  const hasTxs = useKashStore((s) => s.txs.length > 0);
  const { saved, consent, loaded, loading, error, generate } = useFinanceAnalysis();
  if (!loaded) return null;
  const a = saved?.analysis;

  return (
    <Card padding={18} style={{ marginTop: 6, gap: 12 }} testID="analysis-card">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name="sparkles" size={18} color={colors.accentText} />
        <Text variant="titleBold" style={{ flex: 1 }} accessibilityRole="header">
          Análise do Kash
        </Text>
        {a && !loading ? <Badge label={STATUS[a.status].label} tone={STATUS[a.status].tone} testID="analysis-status" /> : null}
      </View>

      {loading ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }} accessibilityLiveRegion="polite" testID="analysis-loading">
          <ActivityIndicator color={colors.accentText} />
          <Text variant="body" color="muted">
            Analisando seus números…
          </Text>
        </View>
      ) : a ? (
        <View style={{ gap: 12 }} testID="analysis-result">
          <View style={{ gap: 4 }}>
            <Text variant="titleLg" testID="analysis-title">
              {a.title}
            </Text>
            <Text variant="body" color="muted" testID="analysis-summary">
              {a.summary}
            </Text>
          </View>
          <View style={{ gap: 10 }}>
            {a.points.map((p, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }} accessible accessibilityLabel={`${POINT[p.kind].label}: ${p.text}`} testID={`analysis-point-${i}`}>
                <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: p.kind === 'attention' ? colors.negSoft : colors.posSoft }}>
                  <Icon name={POINT[p.kind].icon} size={15} color={p.kind === 'attention' ? colors.neg : colors.accentText} />
                </View>
                <Text variant="body" style={{ flex: 1 }}>
                  {p.text}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : (
        <View style={{ gap: 6 }} testID="analysis-empty">
          <Text variant="body" color="muted">
            {hasTxs ? 'Uma leitura do seu mês feita por IA: o que vai bem, onde prestar atenção e o que fazer até o mês virar.' : 'Lance alguns gastos e o Kash faz uma leitura do seu mês: o que vai bem, onde prestar atenção e o que fazer.'}
          </Text>
          {!consent ? (
            <Text variant="meta" color="muted" testID="analysis-consent">
              Para analisar, um resumo dos seus números (sem e-mail, sobrenome ou número de cartão) vai para a Anthropic, empresa do Claude, que não usa para treinar modelos.
            </Text>
          ) : null}
        </View>
      )}

      {error && !loading ? (
        <Text variant="chip" color="neg" accessibilityLiveRegion="polite" testID="analysis-error">
          {error}
        </Text>
      ) : null}

      {loading ? null : a ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text variant="micro" color="muted" style={{ flex: 1 }} testID="analysis-generated">
            Gerada {generatedLabel(saved.generatedAt, now())} · IA pode errar: confira os números abaixo.
          </Text>
          <Button label="Atualizar" variant="secondary" size="sm" onPress={() => void generate()} testID="analysis-refresh" accessibilityLabel="Atualizar a análise" />
        </View>
      ) : (
        <Button label={error ? 'Tentar de novo' : 'Gerar análise'} size="md" onPress={() => void generate()} disabled={!hasTxs} testID="analysis-generate" />
      )}
    </Card>
  );
}
