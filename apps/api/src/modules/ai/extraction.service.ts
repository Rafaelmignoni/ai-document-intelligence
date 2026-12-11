import { ContractSchema, contractJsonSchema, type Contract } from "@aidoc/shared";
import type { AiService, ChatMessage } from "./ai.service.ts";
import { EXTRACTION_PROMPT_V1 } from "./prompts.ts";
import { groundContract } from "./grounding.ts";

export type ExtractionResult =
  | { ok: true; data: Contract; attempts: number; removed: string[] }
  | { ok: false; error: string; attempts: number };

const MAX_ATTEMPTS = 3; // 1 tentativa + 2 retries: cada retry custa latência e tokens

/**
 * A saída do LLM é entrada NÃO confiável: parse + validação Zod a cada tentativa.
 * Se falhar, devolvemos o erro ao modelo para ele se corrigir.
 */
export async function extractContract(
  ai: AiService,
  text: string,
): Promise<ExtractionResult> {
  const messages: ChatMessage[] = [
    { role: "system", content: EXTRACTION_PROMPT_V1 },
    { role: "user", content: text },
  ];
  let lastError = "";

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const raw = await ai.generateJson(messages, contractJsonSchema);

    let problem: string | null = null;
    try {
      const parsed = ContractSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        // Zod valida a FORMA; o grounding valida se o CONTEÚDO tem base no texto.
        const { data, removed } = groundContract(parsed.data, text);
        return { ok: true, data, attempts: attempt, removed };
      }
      problem = parsed.error.issues
        .map((i) => `${i.path.join(".") || "(raiz)"}: ${i.message}`)
        .join("; ");
    } catch {
      problem = "a resposta não é JSON válido";
    }

    lastError = problem;
    messages.push(
      { role: "assistant", content: raw },
      { role: "user", content: `Sua resposta é inválida (${problem}). Corrija e responda só com o JSON.` },
    );
  }

  // Falha explícita: nunca passar adiante um objeto "quase certo".
  return { ok: false, error: lastError, attempts: MAX_ATTEMPTS };
}
