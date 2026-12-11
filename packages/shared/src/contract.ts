import { z } from "zod";

/**
 * Fonte única da verdade: dela saem o tipo TS, a validação em runtime
 * e o JSON Schema que restringe a geração do modelo.
 * Campos ausentes no documento devem ser null (nunca inventados).
 */
export const ContractSchema = z.object({
  titulo: z.string().describe("Título ou tipo do documento"),
  partes: z.array(z.string()).describe("Nomes das partes envolvidas"),
  valor: z.number().nullable().describe("Valor total em reais, ou null se não houver"),
  data: z.string().nullable().describe("Data no formato AAAA-MM-DD, ou null se não houver"),
  resumo: z.string().describe("Resumo em uma frase"),
});

export type Contract = z.infer<typeof ContractSchema>;

/** JSON Schema para o parâmetro `format` do Ollama. */
export const contractJsonSchema = z.toJSONSchema(ContractSchema);
