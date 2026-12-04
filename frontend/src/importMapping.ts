import type { ImportBatch } from "./types";

const aliases = {
  date_column: ["data", "competencia", "data de competencia"],
  description_column: ["descricao", "historico"],
  type_column: ["tipo", "tipo de lancamento"],
  amount_column: ["valor", "valor unico"],
  income_amount_column: ["valor entrada", "valor de entrada", "entrada", "receita"],
  expense_amount_column: ["valor saida", "valor de saida", "saida", "despesa"],
  due_date_column: ["vencimento", "data de vencimento"],
  payment_method_column: ["forma de pagamento", "metodo de pagamento"],
  notes_column: ["observacoes", "observacao", "notas"],
};

function headerKey(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[_-]+/g, " ").trim().replace(/\s+/g, " ");
}

export function importMapping(batch: ImportBatch, preferredMode?: "single" | "split"): Record<string, string> {
  if (batch.mapping) {
    return Object.fromEntries(Object.entries(batch.mapping).filter((entry): entry is [string, string] => Boolean(entry[1])));
  }
  const mapping: Record<string, string> = {};
  for (const [field, names] of Object.entries(aliases)) {
    const matches = batch.headers.filter((header) => names.includes(headerKey(header)));
    if (matches.length === 1) mapping[field] = matches[0];
  }
  if (preferredMode === "single" || (!preferredMode && mapping.amount_column && mapping.type_column)) {
    delete mapping.income_amount_column;
    delete mapping.expense_amount_column;
  } else if (preferredMode === "split" || (mapping.income_amount_column && mapping.expense_amount_column)) {
    delete mapping.amount_column;
    delete mapping.type_column;
  }
  return mapping;
}
