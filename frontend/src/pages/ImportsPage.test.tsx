import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "../api";
import { importMapping } from "../importMapping";
import type { ImportBatch } from "../types";
import { ImportsPage } from "./ImportsPage";

vi.mock("../api", () => ({ apiFetch: vi.fn(), apiUrl: "http://localhost:8000", getToken: () => null }));

const base: ImportBatch = {
  id: "batch-1", filename: "dezembro.csv", file_type: "csv", status: "uploaded",
  headers: ["Data", "Descrição", "Tipo", "Valor", "Vencimento"], preview_rows: [],
  mapping: null, validation_errors: [], duplicate_warnings: [], summary: null,
};

const now = "2026-12-04T20:00:00Z";

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><ImportsPage /></QueryClientProvider>);
}

beforeAll(() => {
  // jsdom doesn't implement the native modal methods.
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true; } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false; } },
  });
});
afterAll(() => {
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});
afterEach(cleanup);
beforeEach(() => { vi.mocked(apiFetch).mockReset(); });

function showHistory() {
  const trigger = screen.getByRole("button", { name: "Ver histórico" });
  fireEvent.click(trigger);
  return screen.getByRole("dialog", { name: "Histórico de importações" });
}

describe("Importação de planilhas", () => {
  it("mostra exemplos e abre uma importação confirmada só para consulta", async () => {
    vi.mocked(apiFetch).mockImplementation(async (path) => {
      if (path.endsWith("?page=1")) return { items: [{ ...base, status: "confirmed", created_at: now, confirmed_at: now, valid_rows: 2 }], has_more: false } as never;
      return { ...base, status: "confirmed" } as never;
    });
    renderPage();
    expect(screen.getByRole("heading", { name: "Como importar sua planilha" })).toBeInTheDocument();
    const guide = screen.getByRole("list", { name: "Etapas da importação" });
    expect(within(guide).getAllByRole("heading").map((heading) => heading.textContent?.slice(1))).toEqual(["Envie sua planilha", "Associe as colunas", "Valide e confirme"]);
    expect(screen.getByRole("button", { name: "Enviar e revisar" })).toBeDisabled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(apiFetch).not.toHaveBeenCalled();
    const history = showHistory();
    expect(await within(history).findByText("Confirmado")).toBeInTheDocument();
    fireEvent.click(within(history).getByRole("button", { name: "Ver detalhes de dezembro.csv" }));
    expect(await screen.findByRole("link", { name: "Ver lançamentos" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "dezembro.csv" })).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Confirmar importação" })).not.toBeInTheDocument();
  });

  it("retoma lote validado e exige validar novamente se o mapeamento mudar", async () => {
    vi.mocked(apiFetch).mockImplementation(async (path) => {
      if (path.endsWith("?page=1")) return { items: [{ ...base, status: "validated", created_at: now, confirmed_at: null, valid_rows: 2 }], has_more: false } as never;
      return { ...base, status: "validated", mapping: { date_column: "Data", description_column: "Descrição", type_column: "Tipo", amount_column: "Valor" } } as never;
    });
    renderPage();
    showHistory();
    fireEvent.click(await screen.findByRole("button", { name: "Retomar dezembro.csv" }));
    const button = await screen.findByRole("button", { name: "Confirmar importação" });
    expect(button).toBeEnabled();
    fireEvent.change(screen.getByLabelText("Vencimento"), { target: { value: "Vencimento" } });
    expect(button).toBeDisabled();
  });

  it("consulta a próxima página e volta sem perder o histórico", async () => {
    vi.mocked(apiFetch).mockImplementation(async (path) => ({
      items: [{ ...base, filename: path.endsWith("?page=2") ? "novembro.csv" : "dezembro.csv", created_at: now, confirmed_at: null, valid_rows: null }],
      has_more: !path.endsWith("?page=2"),
    }) as never);
    renderPage();
    showHistory();
    expect(await screen.findByText("dezembro.csv")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Próxima" }));
    expect(await screen.findByText("novembro.csv")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Próxima" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Anterior" }));
    expect(await screen.findByText("dezembro.csv")).toBeInTheDocument();
  });

  it("fecha a janela e volta o foco ao botão sem mostrar o histórico na página", async () => {
    vi.mocked(apiFetch).mockResolvedValue({ items: [], has_more: false });
    renderPage();
    const history = showHistory();
    expect(await within(history).findByText("Nenhuma importação nesta página.")).toBeInTheDocument();
    fireEvent.click(within(history).getByRole("button", { name: "Fechar histórico" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ver histórico" })).toHaveFocus();
  });

  it("não perde ajustes de colunas ao navegar pelo histórico sem confirmar", async () => {
    const other = { ...base, id: "batch-2", filename: "novembro.csv" };
    vi.mocked(apiFetch).mockImplementation(async (path) => {
      if (path.endsWith("?page=1")) return { items: [base, other].map((item) => ({ ...item, created_at: now, confirmed_at: null, valid_rows: null })), has_more: false } as never;
      return (path.endsWith("/batch-2") ? other : base) as never;
    });
    renderPage();
    showHistory();
    fireEvent.click(await screen.findByRole("button", { name: "Retomar dezembro.csv" }));
    fireEvent.change(await screen.findByLabelText("Vencimento"), { target: { value: "" } });
    showHistory();
    fireEvent.click(await screen.findByRole("button", { name: "Retomar novembro.csv" }));
    expect(screen.getByRole("group", { name: "Alterações não salvas" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar troca" }));
    expect(apiFetch).not.toHaveBeenCalledWith("/imports/financial-transactions/batch-2");
    fireEvent.click(screen.getByRole("button", { name: "Retomar dezembro.csv" }));
    expect(screen.getByLabelText("Vencimento")).toHaveValue("");
  });

  it("sugere cabeçalhos conhecidos sem misturar os dois formatos", () => {
    expect(importMapping({ ...base, headers: ["DATA", "Descrição", "valor_entrada", "Valor saída", "Tipo"] })).toEqual({
      date_column: "DATA", description_column: "Descrição", income_amount_column: "valor_entrada", expense_amount_column: "Valor saída",
    });
    expect(importMapping({ ...base, headers: [...base.headers, "Valor entrada", "Valor saída"] }).income_amount_column).toBeUndefined();
    expect(importMapping({ ...base, headers: ["Descrição", "Histórico"] }).description_column).toBeUndefined();
  });

  it("mapeia os nomes de uma planilha existente e mostra exemplos reais antes de validar", async () => {
    const existing: ImportBatch = {
      ...base,
      filename: "controle-financeiro.csv",
      headers: ["Data do movimento", "Histórico", "Entrou ou saiu", "Total"],
      preview_rows: [{ "Data do movimento": "04/12/2026", "Histórico": "Venda balcão", "Entrou ou saiu": "Receita", "Total": "150,00" }],
    };
    vi.mocked(apiFetch).mockResolvedValue(existing);
    renderPage();
    const file = new File([""], existing.filename, { type: "text/csv" });
    fireEvent.change(screen.getByLabelText("Selecionar arquivo"), { target: { files: [file] } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar e revisar" }));
    const description = await screen.findByRole("combobox", { name: "Descrição" });
    expect(description).toHaveValue("Histórico");
    expect(description).toHaveAccessibleDescription("Exemplo do arquivo: Venda balcão");
    const validate = screen.getByRole("button", { name: "Validar planilha" });
    expect(validate).toBeDisabled();
    fireEvent.change(screen.getByRole("combobox", { name: "Data" }), { target: { value: "Data do movimento" } });
    fireEvent.change(screen.getByRole("combobox", { name: "Tipo" }), { target: { value: "Entrou ou saiu" } });
    fireEvent.change(screen.getByRole("combobox", { name: "Valor" }), { target: { value: "Total" } });
    fireEvent.click(validate);
    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("/imports/financial-transactions/batch-1/validate", {
      method: "POST",
      body: JSON.stringify({
        date_column: "Data do movimento", description_column: "Histórico", type_column: "Entrou ou saiu", amount_column: "Total",
        income_amount_column: null, expense_amount_column: null, due_date_column: null, payment_method_column: null, notes_column: null,
      }),
    }));
  });
});
