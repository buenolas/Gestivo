import { describe, expect, it } from "vitest";
import { DEFAULT_PRODUCTION_API_URL, productionApiOrigin } from "./production-api";

describe("URL de produção do Gestivo", () => {
  it("usa o domínio público documentado se Vercel não fornecer um override", () => {
    expect(productionApiOrigin({ VERCEL_ENV: "production" })).toBe(DEFAULT_PRODUCTION_API_URL);
  });
  it("normaliza barra final de um domínio explícito", () => {
    expect(productionApiOrigin({ VERCEL_ENV: "production", VITE_API_URL: " https://api.example.com/ " })).toBe("https://api.example.com");
  });
  it("não muda o comportamento local e de preview", () => {
    expect(productionApiOrigin({ VERCEL_ENV: "preview", VITE_API_URL: "http://localhost:8000" })).toBeUndefined();
    expect(productionApiOrigin({})).toBeUndefined();
  });
  it("não publica silenciosamente quando o ambiente de produção não está disponível", () => {
    expect(() => productionApiOrigin({ GESTIVO_EXPECT_PRODUCTION: "1" })).toThrow("VERCEL_ENV");
  });
  it.each(["http://api.example.com", "https://localhost", "https://127.0.0.1", "https://[::1]", "https://api.local", "https://api.example.com/api", "https://api.example.com/?x=y", "https://user:pass@api.example.com", "nao-e-url"])("rejeita configuração inválida sem divulgar o valor", (invalid) => {
    expect(() => productionApiOrigin({ VERCEL_ENV: "production", VITE_API_URL: invalid })).toThrow(/^VITE_API_URL must be a public HTTPS origin\.$/);
  });
});
