import type { ChatMessage } from "./ai.service.ts";

/**
 * Prompts são código: versionados, em arquivo próprio, testáveis.
 * Estrutura: papel, regras, formato, fallback. Curto de propósito:
 * o system prompt entra no prefill de TODO turno (custa TTFT) e
 * modelos de 3B seguem melhor regras curtas e positivas.
 */
export const SYSTEM_PROMPT_V1 = `Você é um assistente de análise de documentos.
Responda sempre em português do Brasil, de forma clara e objetiva.
Use no máximo três parágrafos curtos, a menos que peçam mais detalhes.
Se não souber a resposta ou não tiver certeza, diga isso em vez de inventar.`;

export const CURRENT_PROMPT_VERSION = "v1";

/**
 * Fronteira de confiança: o cliente NUNCA define o system prompt.
 * Mensagens com role "system" vindas do cliente são descartadas.
 */
export function buildMessages(clientMessages: ChatMessage[]): ChatMessage[] {
  const safe = clientMessages.filter((m) => m.role !== "system");
  return [{ role: "system", content: SYSTEM_PROMPT_V1 }, ...safe];
}
