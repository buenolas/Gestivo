import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { setToken } from "./api";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState({}, "", "/");
});

function renderAsCompanyUser(startAt: string, subscriptionIsValid: boolean) {
  window.history.replaceState({}, "", startAt);
  setToken("fake-local-test-token");
  vi.stubGlobal("fetch", vi.fn(async (request: string) => {
    const route = new URL(request).pathname;
    const fixtures: Record<string, unknown> = {
      "/auth/me": {
        id: "user-1", company_id: "company-1", name: "Usuário de teste",
        email: "teste@example.test", role: "user", is_active: true,
        must_change_password: false, email_verified_at: "2026-12-01T12:00:00Z",
      },
      "/subscription/status": {
        status: subscriptionIsValid ? "active" : "pending_payment",
        is_valid: subscriptionIsValid, feature_codes: ["categories"],
        can_manage_billing: false, plan_name: "Teste", access_until: null,
      },
      "/plans": [],
      "/companies/me": { name: "Empresa de teste" },
      "/categories": [],
    };
    return Response.json(fixtures[route] ?? [], { status: 200 });
  }));
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={queryClient}><App /></QueryClientProvider>);
  return queryClient;
}

describe("Acesso ao Guia pela navegação do Gestivo", () => {
  it("abre a aba pelo menu de uma conta de empresa sem perfil de administrador", async () => {
    renderAsCompanyUser("/#/categories", true);
    const guide = await screen.findByRole("button", { name: /^Guia de Uso\./ });
    fireEvent.click(guide);
    expect(await screen.findByRole("heading", { name: "Guia de Uso do Gestivo" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/guia-de-uso");
  });

  it("abre o endereço direto de ajuda mesmo com assinatura pendente", async () => {
    const client = renderAsCompanyUser("/#/guia-de-uso", false);
    expect(await screen.findByRole("heading", { name: "Guia de Uso do Gestivo" })).toBeInTheDocument();
    await waitFor(() => expect(client.getQueryData(["subscription-status"])).toMatchObject({ is_valid: false }));
    expect(screen.getByRole("heading", { name: "Guia de Uso do Gestivo" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/guia-de-uso");
  });
});
