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

export const EXTRACTION_PROMPT_V1 = `Você extrai dados de contratos e documentos.
Responda somente com JSON no formato pedido.
Use apenas informações presentes no texto. Se um dado não estiver no texto, use null.
Valores monetários são números em reais (ex.: 1500.5). Datas no formato AAAA-MM-DD.
Nunca invente nem complete datas ou valores.

Exemplo, texto sem valor nem data:
"Termo de sigilo entre Carla Dias e Edu Paz."
{"titulo":"Termo de sigilo","partes":["Carla Dias","Edu Paz"],"valor":null,"data":null,"resumo":"Sigilo entre duas pessoas"}`;
