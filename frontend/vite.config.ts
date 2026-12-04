import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { productionApiOrigin } from "./production-api";

export default defineConfig(({ command }) => {
  const apiOrigin = command === "build" ? productionApiOrigin(process.env) : undefined;
  return {
    ...(apiOrigin ? { define: { "import.meta.env.VITE_API_URL": JSON.stringify(apiOrigin) } } : {}),
    plugins: [react()],
    envDir: path.resolve(__dirname, ".."),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    test: {
      environment: "jsdom",
      setupFiles: "./src/test/setup.ts",
    },
    server: {
      port: 5173,
    },
  };
});
