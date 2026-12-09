'use client';

import { analysisGeneratedLabel } from '@kash/domain';
import type { FinanceAnalysis } from '@kash/supabase-client';
import { Badge, Button, Card } from '@/components/app/ui';
import { useNow } from '@/features/app/hooks';
import { useFinanceAnalysis } from '@/kash/analysis';
import { useKash } from '@/kash/data';
import a from './analysis.module.css';

const STATUS: Record<FinanceAnalysis['status'], { label: string; tone: 'pos' | 'neutral' | 'neg' }> = {
  good: { label: 'Indo bem', tone: 'pos' },
  attention: { label: 'Atenção', tone: 'neutral' },
  alert: { label: 'Alerta', tone: 'neg' },
};
const POINT: Record<FinanceAnalysis['points'][number]['kind'], string> = { positive: 'Indo bem', attention: 'Atenção', tip: 'Dica' };

/**
 * Análise do mês pela IA (mesma do app): status, título, resumo e de 3 a 5 pontos. Só gera quando a
 * pessoa pede; a última fica salva neste navegador, com "Atualizar".
 */
export function AnalysisCard() {
  const snap = useKash();
  const now = useNow();
  const { saved, consent, loaded, loading, error, generate } = useFinanceAnalysis(snap, now);
  const hasTxs = snap.txs.length > 0;
  const r = saved?.analysis;

  return (
    <Card className={a.card} testID="analysis-card" aria-labelledby="analysis-heading" aria-busy={loading}>
      <div className={a.head}>
        <span className={a.spark} aria-hidden="true">
          ✦
        </span>
        <h2 className={a.heading} id="analysis-heading">
          Análise do Kash
        </h2>
        {r && !loading ? (
          <Badge tone={STATUS[r.status].tone} testID="analysis-status">
            {STATUS[r.status].label}
          </Badge>
        ) : null}
      </div>

      <div aria-live="polite">
        {!loaded ? null : loading ? (
          <p className={a.muted} data-testid="analysis-loading">
            <span className={a.spinner} aria-hidden="true" /> Analisando seus números…
          </p>
        ) : r ? (
          <div className={a.result} data-testid="analysis-result">
            <p className={a.title} data-testid="analysis-title">
              {r.title}
            </p>
            <p className={a.muted} data-testid="analysis-summary">
              {r.summary}
            </p>
            <ul className={a.points}>
              {r.points.map((p, i) => (
                <li key={i} className={a.point} data-kind={p.kind} data-testid={`analysis-point-${i}`}>
                  <span className={a.pointIcon} aria-hidden="true">
                    {p.kind === 'positive' ? '✓' : p.kind === 'attention' ? '!' : '→'}
                  </span>
                  <span>
                    <span className="sr-only">{POINT[p.kind]}: </span>
                    {p.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className={a.empty} data-testid="analysis-empty">
            <p className={a.muted}>{hasTxs ? 'Uma leitura do seu mês feita por IA: o que vai bem, onde prestar atenção e o que fazer até o mês virar.' : 'Lance alguns gastos e o Kash faz uma leitura do seu mês: o que vai bem, onde prestar atenção e o que fazer.'}</p>
            {!consent ? (
              <p className={a.small} data-testid="analysis-consent">
                Para analisar, um resumo dos seus números (sem e-mail, sobrenome ou número de cartão) vai para a Anthropic, empresa do Claude, que não usa para treinar modelos.
              </p>
            ) : null}
          </div>
        )}
        {error && !loading ? (
          <p className={a.error} role="alert" data-testid="analysis-error">
            {error}
          </p>
        ) : null}
      </div>

      {!loaded || loading ? null : r ? (
        <div className={a.foot}>
          <p className={a.small} data-testid="analysis-generated">
            Gerada {analysisGeneratedLabel(saved.generatedAt, now)} · IA pode errar: confira os números abaixo.
          </p>
          <Button variant="secondary" size="sm" onClick={() => void generate()} testID="analysis-refresh" aria-label="Atualizar a análise">
            Atualizar
          </Button>
        </div>
      ) : (
        <Button size="md" onClick={() => void generate()} disabled={!hasTxs} testID="analysis-generate">
          {error ? 'Tentar de novo' : 'Gerar análise'}
        </Button>
      )}
    </Card>
  );
}
