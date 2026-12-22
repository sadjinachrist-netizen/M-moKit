import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    // Chaque test de base de données démarre un PostgreSQL embarqué (PGlite) et rejoue les migrations.
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
