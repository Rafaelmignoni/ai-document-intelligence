import { describe, it, expect } from "vitest";
import { ContractSchema, contractJsonSchema } from "./contract.ts";

describe("ContractSchema", () => {
  it("aceita um contrato válido com campos null", () => {
    const r = ContractSchema.safeParse({
      titulo: "Aluguel", partes: ["A", "B"], valor: null, data: null, resumo: "x",
    });
    expect(r.success).toBe(true);
  });

  it("rejeita valor como texto (o erro clássico do LLM)", () => {
    const r = ContractSchema.safeParse({
      titulo: "Aluguel", partes: [], valor: "R$ 1.000", data: null, resumo: "x",
    });
    expect(r.success).toBe(false);
  });

  it("gera JSON Schema com as propriedades esperadas", () => {
    expect(Object.keys((contractJsonSchema as any).properties)).toEqual(
      ["titulo", "partes", "valor", "data", "resumo"],
    );
  });
});
