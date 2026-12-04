import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "../api";
import { TransactionsPage } from "./TransactionsPage";

vi.mock("../api", () => ({ apiFetch: vi.fn(), apiUrl: "http://localhost:8000", getToken: () => null }));

const entries = [
  { id: "manual", source: "manual", description: "Manual", type: "expense", status: "settled" },
  { id: "salary", source: "employee_salary", description: "Folha de teste", type: "expense", status: "pending" },
  { id: "import", source: "import", description: "Receita importada", type: "income", status: "pending" },
].map((entry) => ({ ...entry, amount: "100.00", competence_date: "2026-12-01" }));

function renderTransactions() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><TransactionsPage /></QueryClientProvider>);
}

afterEach(cleanup);

beforeEach(() => {
  window.location.hash = "#/transactions";
  vi.mocked(apiFetch).mockReset().mockImplementation(async (path) => {
    if (path === "/contacts" || path === "/financial-categories") return [] as never;
    const url = new URL(path, "http://localhost:8000");
    const params = url.searchParams;
    return entries.filter((entry) =>
      (!params.has("source") || params.get("source") === entry.source)
      && (!params.has("type") || params.get("type") === entry.type)
      && (!params.has("status") || params.get("status") === entry.status)
    ) as never;
  });
});

describe("Lançamentos unificados", () => {
  it("lista folha e importação junto com os lançamentos manuais", async () => {
    renderTransactions();
    expect(await screen.findByText("Folha de teste")).toBeInTheDocument();
    expect(screen.getByText("Receita importada")).toBeInTheDocument();
    expect(screen.getByText("Manual")).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith("/financial-transactions?ledger_only=true");
  });

  it("preserva tipo e status nas visões A pagar e A receber", async () => {
    renderTransactions();
    fireEvent.click(screen.getByRole("button", { name: "A pagar" }));
    expect(await screen.findByText("Folha de teste")).toBeInTheDocument();
    expect(screen.queryByText("Manual")).not.toBeInTheDocument();
    expect(screen.queryByText("Receita importada")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "A receber" }));
    expect(await screen.findByText("Receita importada")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Folha de teste")).not.toBeInTheDocument());
  });
});
