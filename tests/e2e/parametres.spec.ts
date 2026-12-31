import { expect, test, type Page } from "@playwright/test";

import { creerCompte, seConnecter } from "./aides";

const fond = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const CLAIR = "rgb(255, 255, 255)";
const SOMBRE = "rgb(23, 20, 17)";

test.beforeEach(async ({ page, request }) => {
  await seConnecter(page, await creerCompte(request));
  await page.getByRole("complementary", { name: "Menu" }).getByRole("link", { name: "Paramètres" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Paramètres" })).toBeVisible();
});

test("mode sombre : tout de suite, gardé au rechargement, puis retiré", async ({ page }) => {
  await expect(page.getByRole("radio", { name: "Clair" })).toBeChecked();
  expect(await fond(page)).toBe(CLAIR);
  await page.getByRole("radio", { name: "Sombre" }).check();
  await expect.poll(() => fond(page)).toBe(SOMBRE);
  await page.goto("/catalogue");
  expect(await fond(page)).toBe(SOMBRE);
  await page.goto("/parametres");
  await expect(page.getByRole("radio", { name: "Sombre" })).toBeChecked();
  await page.getByRole("radio", { name: "Clair" }).check();
  await expect.poll(() => fond(page)).toBe(CLAIR);
});

test("comme mon appareil : suit le réglage du téléphone, même en cours de route", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.getByRole("radio", { name: "Comme mon appareil" }).check();
  expect(await fond(page)).toBe(CLAIR);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(() => fond(page)).toBe(SOMBRE);
});

test("menu réduit : la case et la flèche du menu restent d'accord", async ({ page }) => {
  const largeur = async () => (await page.getByRole("complementary", { name: "Menu" }).boundingBox())?.width;
  const reduit = page.getByRole("checkbox", { name: /Menu réduit/ });
  await reduit.check();
  await expect.poll(largeur).toBe(72);
  await page.getByRole("button", { name: "Réduire ou agrandir le menu" }).click();
  await expect(reduit).not.toBeChecked();
  await expect.poll(largeur).toBe(268);
});

test("le mot de passe se change depuis les paramètres", async ({ page }) => {
  await page.getByRole("link", { name: /Changer mon mot de passe/ }).click();
  await expect(page).toHaveURL(/\/nouveau-mot-de-passe$/);
  await expect(page.getByRole("heading", { level: 1, name: "Nouveau mot de passe" })).toBeVisible();
});
