import type { Contract } from "@aidoc/shared";

/**
 * Checagem de ancoragem (grounding): o que o modelo extraiu precisa ter
 * base no texto original. Determinístico: o modelo não consegue burlar.
 * Política conservadora: na dúvida, vira null (melhor sem dado que dado falso).
 */

const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");

/** A data só vale se ano, mês e dia aparecem no texto (em número ou por extenso). */
export function isDateGrounded(iso: string, text: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return false;
  const [, y, mo, d] = m;
  const t = norm(text);
  const num = (n: string) => new RegExp(`(?<!\\d)0?${Number(n)}(?!\\d)`);

  const yearOk = t.includes(y);
  const dayOk = num(d).test(t);
  const monthOk = t.includes(norm(MESES[Number(mo) - 1] ?? "?")) || num(mo).test(t);
  return yearOk && dayOk && monthOk;
}

/** O valor só vale se algum número do texto (formato pt-BR) é igual a ele. */
export function isValueGrounded(value: number, text: string): boolean {
  const found = text.match(/\d[\d.,]*/g) ?? [];
  return found.some((raw0) => {
    // A regex captura pontuação da frase colada no número ("1.500,00,"): remove.
    const raw = raw0.replace(/[.,]+$/, "");
    const n = Number(raw.replace(/\.(?=\d{3}\b)/g, "").replace(",", "."));
    return Number.isFinite(n) && Math.abs(n - value) < 0.005;
  });
}

export function isNameGrounded(name: string, text: string): boolean {
  return norm(text).includes(norm(name).trim());
}

export type GroundingResult = { data: Contract; removed: string[] };

export function groundContract(data: Contract, text: string): GroundingResult {
  const removed: string[] = [];
  let { valor, data: dataDoc } = data;

  if (valor !== null && !isValueGrounded(valor, text)) {
    removed.push("valor");
    valor = null;
  }
  if (dataDoc !== null && !isDateGrounded(dataDoc, text)) {
    removed.push("data");
    dataDoc = null;
  }
  const partes = data.partes.filter((p) => isNameGrounded(p, text));
  if (partes.length !== data.partes.length) removed.push("partes");

  return { data: { ...data, valor, data: dataDoc, partes }, removed };
}
