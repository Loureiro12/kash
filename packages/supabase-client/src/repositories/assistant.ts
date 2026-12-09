import type { KashClient } from '../client';
import { KashApiError, toKashError } from '../errors';

export interface AssistantTurn {
  role: 'user' | 'assistant';
  content: string;
}

/** categorias de gasto e contas/cartões da pessoa: o assistente só propõe lançamentos entre elas */
export interface AssistantLedgerInput {
  categories: string[];
  sources: { id: string; name: string; type: 'card' | 'account' }[];
}

export interface AssistantReply {
  reply: string;
  /** lançamentos propostos (o app confere com `checkProposal` e a pessoa confirma) */
  proposals?: unknown[];
  /** perguntas que ainda restam hoje */
  remaining: number;
  /** o modelo recusou (a resposta é um texto padrão) */
  refused?: boolean;
  /** a resposta foi cortada pelo tamanho máximo */
  truncated?: boolean;
}

/** foto anexada à pergunta (base64 sem o prefixo data:) */
export interface AssistantImage {
  mediaType: 'image/jpeg' | 'image/png' | 'image/webp';
  data: string;
}

const ERRORS: Record<string, string> = {
  image_too_large: 'Essa foto ficou grande demais. Tente tirar de novo, mais de perto.',
  image_invalid: 'Não deu pra enviar essa foto. Tente outra.',
  daily_limit: 'Você já fez as perguntas de hoje ao assistente. Volte amanhã!',
  ai_not_configured: 'O assistente ainda não está disponível.',
  ai_failed: 'O assistente não respondeu agora. Tente de novo em instantes.',
  invalid_messages: 'Não deu pra enviar essa mensagem. Tente reescrever.',
  context_too_long: 'Seus dados ficaram grandes demais para o assistente. Tente de novo mais tarde.',
  unauthorized: 'Entre de novo na sua conta para usar o assistente.',
};

/**
 * Pergunta ao assistente financeiro (Edge Function `assistant`, Claude). `context` é o resumo dos
 * dados da pessoa (`buildAssistantContext` de @kash/domain); a conversa não é guardada no servidor.
 * `image` (opcional) é a foto de um comprovante/nota anexada à última mensagem: vai para o Claude e não é guardada.
 */
export async function askAssistant(db: KashClient, input: { messages: AssistantTurn[]; context: string; ledger?: AssistantLedgerInput; image?: AssistantImage }): Promise<AssistantReply> {
  try {
    const { data, error } = await db.functions.invoke('assistant', { body: input });
    if (error) {
      const res = await (error as { context?: Response }).context?.json?.().catch(() => null);
      const code = (res as { error?: string } | null)?.error ?? '';
      throw new KashApiError(code === 'daily_limit' ? 'conflict' : code === 'unauthorized' ? 'unauthorized' : 'unknown', ERRORS[code] ?? ERRORS.ai_failed!, error);
    }
    return data as AssistantReply;
  } catch (err) {
    throw toKashError(err);
  }
}

/** análise do mês feita pela IA (tela Análise); o servidor já confere o formato */
export interface FinanceAnalysis {
  status: 'good' | 'attention' | 'alert';
  title: string;
  summary: string;
  points: { kind: 'positive' | 'attention' | 'tip'; text: string }[];
}

const ANALYSIS_ERRORS: Record<string, string> = {
  ...ERRORS,
  daily_limit: 'Você já pediu as análises de hoje. Volte amanhã para uma nova!',
  ai_not_configured: 'A análise ainda não está disponível.',
  ai_failed: 'Não deu pra gerar a análise agora. Tente de novo em instantes.',
  invalid_context: 'Lance alguns gastos para o Kash ter o que analisar.',
};

/**
 * Pede a análise do mês (Edge Function `assistant`, modo `analysis`). `context` é o mesmo resumo do
 * assistente (`buildAssistantContext`); nada é guardado no servidor além da contagem de uso.
 */
export async function analyzeFinances(db: KashClient, input: { context: string }): Promise<{ analysis: FinanceAnalysis; remaining: number }> {
  try {
    const { data, error } = await db.functions.invoke('assistant', { body: { mode: 'analysis', context: input.context } });
    if (error) {
      const res = await (error as { context?: Response }).context?.json?.().catch(() => null);
      const code = (res as { error?: string } | null)?.error ?? '';
      throw new KashApiError(code === 'daily_limit' ? 'conflict' : code === 'unauthorized' ? 'unauthorized' : 'unknown', ANALYSIS_ERRORS[code] ?? ANALYSIS_ERRORS.ai_failed!, error);
    }
    return data as { analysis: FinanceAnalysis; remaining: number };
  } catch (err) {
    throw toKashError(err);
  }
}
