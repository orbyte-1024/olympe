import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Test runner configuration for the web app.
 *
 * `pnpm test` at the repository root only picks up `*.test.ts` files with the
 * node environment, so component tests (`.test.tsx`) run here instead, through
 * `pnpm --filter web test` and the CI `turbo test` task. Tests that must also
 * run under the root config stay DOM free.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  test: {
    include: ["**/*.test.ts", "**/*.test.tsx"],
    exclude: ["node_modules/**", ".next/**", "dist/**"],
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
  },
});
