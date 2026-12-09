'use client';

import { buildAssistantContext } from '@kash/domain';
import { analyzeFinances, toKashError, type FinanceAnalysis, type KashSnapshot } from '@kash/supabase-client';
import { useCallback, useEffect, useState } from 'react';
import { track } from '@/lib/telemetry';
import { requireKashClient } from './client';

/** última análise gerada, guardada só neste navegador (gerar de novo custa uma chamada à IA) */
export interface SavedAnalysis {
  analysis: FinanceAnalysis;
  /** ISO da hora em que foi gerada */
  generatedAt: string;
}

export const analysisKey = (userId: string) => `kash-web-analysis.${userId}`;
/** aceite de envio do resumo à Anthropic (Claude), dado ao tocar em "Gerar análise" */
export const AI_CONSENT_KEY = 'kash-web-ai-consent';

/** lê a análise salva; descarta o que não tiver o formato esperado */
export function parseSavedAnalysis(raw: string | null): SavedAnalysis | null {
  try {
    const parsed = raw ? (JSON.parse(raw) as SavedAnalysis) : null;
    return parsed?.analysis?.title && Array.isArray(parsed.analysis.points) && typeof parsed.generatedAt === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // armazenamento bloqueado: só não fica para a próxima vez
  }
}

/**
 * Análise do mês feita pela IA (Edge Function `assistant`, modo `analysis`), a mesma do app. Não gera
 * sozinha: a pessoa clica em "Gerar análise", que também vale como o aceite de envio do resumo.
 */
export function useFinanceAnalysis(snap: KashSnapshot, now: Date) {
  const userId = snap.userId ?? 'anon';
  const [saved, setSaved] = useState<SavedAnalysis | null>(null);
  const [consent, setConsent] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // localStorage só existe no navegador: lê depois de montar
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setSaved(parseSavedAnalysis(read(analysisKey(userId))));
      setConsent(read(AI_CONSENT_KEY) === '1');
      setLoaded(true);
    });
    return () => cancelAnimationFrame(id);
  }, [userId]);

  const generate = useCallback(async () => {
    setLoading(true);
    setError(null);
    if (!consent) {
      setConsent(true);
      write(AI_CONSENT_KEY, '1');
    }
    try {
      const context = buildAssistantContext(snap, now);
      const { analysis } = await analyzeFinances(requireKashClient(), { context });
      const next = { analysis, generatedAt: new Date().toISOString() };
      setSaved(next);
      write(analysisKey(userId), JSON.stringify(next));
      track('analysis_generated', { status: analysis.status, refresh: !!saved });
    } catch (err) {
      setError(toKashError(err).message);
    } finally {
      setLoading(false);
    }
  }, [consent, now, saved, snap, userId]);

  return { saved, consent, loaded, loading, error, generate };
}
