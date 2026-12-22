import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    // Chaque test de base de données démarre un PostgreSQL embarqué (PGlite) et rejoue les migrations.
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
