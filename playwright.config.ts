import { defineConfig, devices } from "@playwright/test";

const SITE = "http://localhost:3100";
const PORT_SITE = new URL(SITE).port;
const FAUX_SUPABASE = "http://localhost:54329";

// Tests de parcours contre un faux Supabase local : jamais contre la vraie base.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  expect: { timeout: 15_000 },
  use: { baseURL: SITE, channel: "chrome", locale: "fr-FR", trace: "retain-on-failure" },
  projects: [{ name: "ordinateur", use: { viewport: devices["Desktop Chrome"].viewport } }],
  webServer: [
    { command: "node --experimental-strip-types --no-warnings tests/e2e/faux-supabase.mjs", url: `${FAUX_SUPABASE}/_test/existe`, reuseExistingServer: false },
    {
      // Version de production, compilée à part : plus rapide à parcourir et fidèle à la mise en ligne.
      command: `npx next build && npx next start --port ${PORT_SITE}`,
      url: `${SITE}/mentions-legales`,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        DOSSIER_BUILD: ".next-e2e",
        NEXT_PUBLIC_SUPABASE_URL: FAUX_SUPABASE,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "cle-publique-de-test",
        SUPABASE_SECRET_KEY: "cle-secrete-de-test",
        NEXT_PUBLIC_SITE_URL: SITE,
        NEXT_PUBLIC_CONNEXION_GOOGLE: "false",
      },
    },
  ],
});
