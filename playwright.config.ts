import { defineConfig, devices } from "@playwright/test";

const SITE = "http://localhost:3100";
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
    { command: "node tests/e2e/faux-supabase.mjs", url: `${FAUX_SUPABASE}/_test/existe`, reuseExistingServer: false },
    {
      command: "npx next dev --port 3100",
      url: `${SITE}/mentions-legales`,
      reuseExistingServer: false,
      timeout: 90_000,
      env: {
        NEXT_PUBLIC_SUPABASE_URL: FAUX_SUPABASE,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "cle-publique-de-test",
        SUPABASE_SECRET_KEY: "cle-secrete-de-test",
        NEXT_PUBLIC_SITE_URL: SITE,
        NEXT_PUBLIC_CONNEXION_GOOGLE: "false",
      },
    },
  ],
});
