import { isIP } from "node:net";

// Public, stable API alias documented in the deployment runbook.
export const DEFAULT_PRODUCTION_API_URL = "https://gestao-financeira-api-six.vercel.app";

export function productionApiOrigin(env: Record<string, string | undefined>): string | undefined {
  if (env.VERCEL_ENV !== "production") {
    if (env.GESTIVO_EXPECT_PRODUCTION === "1") {
      throw new Error("The frontend production pipeline requires VERCEL_ENV=production.");
    }
    return undefined;
  }
  const value = env.VITE_API_URL?.trim() || DEFAULT_PRODUCTION_API_URL;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("VITE_API_URL must be a public HTTPS origin.");
  }
  const host = url.hostname.replace(/^\[|\]$|\.$/g, "");
  if (url.protocol !== "https:" || !host.includes(".") || isIP(host) ||
      /\.(localhost|local|internal|test)$/.test(host) ||
      url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("VITE_API_URL must be a public HTTPS origin.");
  }
  return url.origin;
}
