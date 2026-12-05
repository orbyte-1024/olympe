import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["smoke.test.ts", "apps/**/*.test.ts", "packages/**/*.test.ts"],
    // The extension runs its own suite with a DOM environment.
    exclude: ["**/node_modules/**", "apps/extension/**"],
    passWithNoTests: true,
  },
});
