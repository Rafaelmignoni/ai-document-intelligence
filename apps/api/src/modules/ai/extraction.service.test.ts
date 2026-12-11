import { describe, it, expect } from "vitest";
import { extractContract } from "./extraction.service.ts";
import type { AiService } from "./ai.service.ts";

const valid = JSON.stringify({
  titulo: "Aluguel", partes: ["Ana", "Bruno"], valor: 1500, data: "2024-03-01", resumo: "Locação",
});

function aiReturning(...outputs: string[]) {
  const calls: { role: string; content: string }[][] = [];
  const ai: AiService = {
    checkHealth: async () => ({ status: "up", version: "t" }),
    chatStream: async function* () {},
    generateJson: async (messages) => {
      calls.push(structuredClone(messages));
      return outputs[Math.min(calls.length - 1, outputs.length - 1)];
    },
  };
  return { ai, calls };
}

describe("extractContract", () => {
  it("retorna os dados na primeira tentativa quando válido", async () => {
    const { ai } = aiReturning(valid);
    const r = await extractContract(ai, "texto");
    expect(r).toMatchObject({ ok: true, attempts: 1 });
  });

  it("se corrige no retry quando o JSON vem inválido", async () => {
    const { ai, calls } = aiReturning("Claro! Aqui está: {", valid);
    const r = await extractContract(ai, "texto");
    expect(r).toMatchObject({ ok: true, attempts: 2 });
    // o erro foi devolvido ao modelo como feedback
    expect(calls[1].at(-1)?.content).toContain("inválida");
  });

  it("devolve o erro do Zod ao modelo quando o tipo está errado", async () => {
    const wrong = JSON.stringify({ titulo: "x", partes: [], valor: "R$ 10", data: null, resumo: "y" });
    const { ai, calls } = aiReturning(wrong, valid);
    await extractContract(ai, "texto");
    expect(calls[1].at(-1)?.content).toContain("valor");
  });

  it("falha explicitamente após esgotar as tentativas", async () => {
    const { ai, calls } = aiReturning("lixo");
    const r = await extractContract(ai, "texto");
    expect(r).toMatchObject({ ok: false, attempts: 3 });
    expect(calls).toHaveLength(3);
  });
});
