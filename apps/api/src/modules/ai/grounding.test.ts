import { describe, it, expect } from "vitest";
import { groundContract, isDateGrounded, isValueGrounded } from "./grounding.ts";

describe("isDateGrounded", () => {
  const t = "início em 01 de março de 2024";
  it("aceita data por extenso", () => expect(isDateGrounded("2024-03-01", t)).toBe(true));
  it("aceita data numérica", () => expect(isDateGrounded("2024-03-01", "em 01/03/2024")).toBe(true));
  it("rejeita data inventada", () => expect(isDateGrounded("2023-05-10", t)).toBe(false));
  it("rejeita quando o texto não tem data", () =>
    expect(isDateGrounded("2024-03-01", "Termo entre Ana e Bruno")).toBe(false));
});

describe("isValueGrounded", () => {
  it("lê formato pt-BR", () => expect(isValueGrounded(1500, "R$ 1.500,00")).toBe(true));
  it("ignora pontuação da frase colada no número", () => {
    const t = "valor mensal de R$ 1.500,00, com início em 01 de março de 2024.";
    expect(isValueGrounded(1500, t)).toBe(true);
    expect(isDateGrounded("2024-03-01", t)).toBe(true);
  });
  it("rejeita valor ausente do texto", () => expect(isValueGrounded(9999, "R$ 1.500,00")).toBe(false));
});

describe("groundContract", () => {
  it("anula data, valor e parte sem base no texto, e informa o que removeu", () => {
    const r = groundContract(
      { titulo: "T", partes: ["Ana Souza", "Fulano Inventado"], valor: 500, data: "2023-05-10", resumo: "r" },
      "Termo entre Ana Souza e Bruno Lima.",
    );
    expect(r.data).toMatchObject({ valor: null, data: null, partes: ["Ana Souza"] });
    expect(r.removed).toEqual(["valor", "data", "partes"]);
  });
});
