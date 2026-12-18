// @ts-check
// Configuration des tests du monorepo (ADR-0014).
// Chaque package est un projet Vitest distinct ; la couverture est mesurée globalement.

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: ["packages/*"],
    coverage: {
      provider: "v8",
      include: ["packages/*/src/**/*.ts"],
      exclude: ["**/*.test.ts"],
      reporter: ["text", "html", "lcov"],
      thresholds: {
        // Le cœur métier : chaque ligne et chaque branche doit être couverte
        "packages/game/src/**": {
          lines: 100,
          branches: 100,
          functions: 100,
          statements: 100,
        },
      },
    },
  },
});
