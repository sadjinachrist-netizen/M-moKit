import { expect, test } from "@playwright/test";

import { creerCompte, seConnecter } from "./aides";

test.beforeEach(async ({ page, request }) => {
  await seConnecter(page, await creerCompte(request));
});

test("un domaine du menu ouvre ses sujets", async ({ page }) => {
  await page.getByRole("list", { name: "Domaines" }).getByRole("link", { name: "Réseaux" }).click();
  await expect(page).toHaveURL("/catalogue?domaine=reseaux");
  await expect(page.getByRole("heading", { level: 1, name: "Réseaux" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Résultats" }).getByRole("status")).toHaveText("13 sujets");
});

test("menu replié : gardé au rechargement, les domaines passent dans la page", async ({ page }) => {
  const menu = page.getByRole("complementary", { name: "Menu" });
  await page.goto("/catalogue");
  await expect(page.getByRole("group", { name: "Filtres" }).getByRole("button", { name: "Réseaux" })).toBeHidden();
  await page.getByRole("button", { name: "Réduire ou agrandir le menu" }).click();
  await page.reload();
  await expect.poll(async () => (await menu.boundingBox())?.width).toBe(72);
  await expect(menu.getByRole("link", { name: "Favoris" })).toBeVisible(); // le nom reste lu par un lecteur d'écran
  await page.getByRole("group", { name: "Filtres" }).getByRole("button", { name: "Réseaux" }).click();
  await expect(page).toHaveURL("/catalogue?domaine=reseaux");
});

test("sur téléphone, le menu s'ouvre et se ferme comme un tiroir", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const favoris = page.getByRole("link", { name: "Favoris", exact: true });
  const ouvrir = page.getByRole("button", { name: "Ouvrir le menu" });
  await expect(favoris).toBeHidden();
  await ouvrir.click();
  await expect(favoris).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(favoris).toBeHidden();
  await expect(ouvrir).toBeFocused();
  await ouvrir.click();
  await favoris.click();
  await expect(page).toHaveURL("/favoris");
  await expect(favoris).toBeHidden();
});

test("sur un portable de 768 px de haut, tout le menu tient sans défiler", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 620 });
  const menu = page.getByRole("complementary", { name: "Menu" });
  await expect(menu.getByRole("list", { name: "Domaines" }).getByRole("listitem")).toHaveCount(6);
  expect(await menu.evaluate((m) => m.scrollHeight - m.clientHeight)).toBe(0);
});
