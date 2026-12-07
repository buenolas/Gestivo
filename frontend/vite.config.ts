import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { existsSync, readdirSync } from "node:fs";
import guideVideoManifest from "./guide-videos.manifest.json";
import { productionApiOrigin } from "./production-api";

function validateGuideVideoAssets() {
  const lessons: number[] = guideVideoManifest.availableLessons;
  if (new Set(lessons).size !== lessons.length || lessons.some((lesson) => !Number.isInteger(lesson) || lesson < 1 || lesson > 11)) {
    throw new Error("The usage guide manifest must contain unique lesson numbers from 1 to 11.");
  }
  const expected = new Set(lessons.map((lesson) => String(lesson).padStart(2, "0") + ".mp4"));
  const directory = path.resolve(__dirname, "public/guide-videos");
  const files = existsSync(directory) ? readdirSync(directory, { withFileTypes: true }) : [];
  for (const file of files) {
    if (!file.isFile() || !expected.delete(file.name)) {
      throw new Error("Unlisted usage guide asset in public/guide-videos: " + file.name);
    }
  }
  if (expected.size) {
    throw new Error("Missing usage guide static assets: " + [...expected].join(", "));
  }
}

export default defineConfig(({ command }) => {
  if (command === "build") validateGuideVideoAssets();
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
