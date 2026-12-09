import AsyncStorage from '@react-native-async-storage/async-storage';
import { analyzeFinances, toKashError, type FinanceAnalysis } from '@kash/supabase-client';
import { useCallback, useEffect, useState } from 'react';
import { now } from '@/lib/clock';
import { supabase } from '@/services/supabase';
import { track } from '@/services/telemetry';
import { useKashStore } from '@/store';
import { assistantConsent } from '../assistant/chatStorage';
import { currentContext } from '../assistant/useAssistantChat';

/** última análise gerada, guardada só neste aparelho (gerar de novo custa uma chamada à IA) */
export interface SavedAnalysis {
  analysis: FinanceAnalysis;
  /** ISO da hora em que foi gerada */
  generatedAt: string;
}

const key = (userId: string) => `kash.analysis.${userId}`;

export async function loadAnalysis(userId: string): Promise<SavedAnalysis | null> {
  try {
    const raw = await AsyncStorage.getItem(key(userId));
    const parsed = raw ? (JSON.parse(raw) as SavedAnalysis) : null;
    return parsed?.analysis?.title && Array.isArray(parsed.analysis.points) && typeof parsed.generatedAt === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

async function saveAnalysis(userId: string, saved: SavedAnalysis): Promise<void> {
  try {
    await AsyncStorage.setItem(key(userId), JSON.stringify(saved));
  } catch {
    // sem armazenamento: a análise só não fica para a próxima vez
  }
}

/**
 * Análise do mês feita pela IA (tela Análise). Não gera sozinha: a pessoa toca em "Gerar análise"
 * (que também vale como o aceite de envio do resumo à Anthropic, o mesmo do assistente). A última
 * fica salva no aparelho; "Atualizar" pede outra.
 */
export function useFinanceAnalysis() {
  const userId = useKashStore((s) => s.userId) ?? 'anon';
  const [saved, setSaved] = useState<SavedAnalysis | null>(null);
  const [consent, setConsent] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void Promise.all([loadAnalysis(userId), assistantConsent.get()]).then(([a, c]) => {
      if (!alive) return;
      setSaved(a);
      setConsent(c);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [userId]);

  const generate = useCallback(async () => {
    setLoading(true);
    setError(null);
    if (!consent) {
      setConsent(true);
      void assistantConsent.set(true);
    }
    try {
      const { analysis } = await analyzeFinances(supabase, { context: currentContext() });
      const next = { analysis, generatedAt: now().toISOString() };
      setSaved(next);
      void saveAnalysis(userId, next);
      track('analysis_generated', { status: analysis.status, refresh: !!saved });
    } catch (err) {
      setError(toKashError(err).message);
    } finally {
      setLoading(false);
    }
  }, [consent, saved, userId]);

  return { saved, consent, loaded, loading, error, generate };
}
