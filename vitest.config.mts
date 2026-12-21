import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests for pure logic in lib/ (no browser, network or database needed).
export default defineConfig({
  resolve: {
    // Same "@/..." import alias as tsconfig.json, so tests import files the way the app does.
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
