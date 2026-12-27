import { expect, test, type Page } from "@playwright/test";

import { creerCompte, FAUX, seConnecter } from "./aides";

const MANIOC = "Détection des maladies du manioc par vision IA";
const PHISHING = "Plateforme de sensibilisation au phishing pour une administration";
const TONTINES = "Application de suivi des tontines sur mobile";

const recherche = (page: Page) => page.getByRole("searchbox", { name: "Rechercher un thème" });
const cartes = (page: Page) => page.getByRole("region", { name: "Résultats" }).getByRole("listitem");
const total = (page: Page) => page.getByRole("region", { name: "Résultats" }).getByRole("status");

test.beforeEach(async ({ page, request }) => {
  await seConnecter(page, await creerCompte(request));
});

test("du tableau de bord au catalogue, puis d'une page à l'autre (CU-08)", async ({ page }) => {
  await expect(page.getByRole("complementary", { name: "Nouveaux thèmes" }).getByRole("link", { name: MANIOC })).toBeVisible();
  await page.getByRole("link", { name: "Catalogue", exact: true }).click();
  await expect(total(page)).toHaveText("16 thèmes correspondent");
  await expect(cartes(page)).toHaveCount(12);
  await page.getByRole("link", { name: "Suivant" }).click();
  await expect(page).toHaveURL("/catalogue?page=2");
  await expect(cartes(page)).toHaveCount(4);
  await expect(page.getByRole("link", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
  await page.goto("/catalogue?page=50"); // page qui n'existe plus
  await expect(cartes(page)).toHaveCount(12);
  await expect(page.getByText("Brouillon à ne pas montrer")).toHaveCount(0);
});

for (const [texte, attendu] of [
  ["DETECTION manioc", MANIOC], // sans accents
  ["tont", TONTINES], // début de mot
  ["gophish", PHISHING], // technologie d'une approche
  ["agriculture", MANIOC], // tag
]) {
  test(`recherche « ${texte} » (CU-09)`, async ({ page }) => {
    await page.goto("/catalogue");
    await recherche(page).fill(texte);
    await recherche(page).press("Enter");
    await expect(total(page)).toHaveText("1 thème correspond");
    await expect(cartes(page)).toHaveText([new RegExp(attendu)]);
    await expect(recherche(page)).toHaveValue(texte);
  });
}

test("filtres combinés, gardés dans l'adresse, puis retirés (CU-09)", async ({ page }) => {
  await page.goto("/catalogue");
  await page.getByRole("button", { name: "Débutant" }).click();
  await expect(total(page)).toHaveText("2 thèmes correspondent");
  await page.getByRole("checkbox", { name: /Cybersécurité/ }).check();
  await expect(total(page)).toHaveText("1 thème correspond");
  await expect(page).toHaveURL("/catalogue?domaine=cybersecurite&niveau=debutant");

  await page.reload(); // l'adresse suffit à retrouver la recherche
  await expect(page.getByRole("checkbox", { name: /Cybersécurité/ })).toBeChecked();
  await expect(page.getByRole("button", { name: "Débutant" }).first()).toHaveAttribute("aria-pressed", "true");
  await expect(cartes(page)).toHaveText([new RegExp(PHISHING)]);

  await page.getByRole("button", { name: "Retirer le filtre Cybersécurité" }).click();
  await expect(total(page)).toHaveText("2 thèmes correspondent");
  await page.goBack();
  await expect(total(page)).toHaveText("1 thème correspond");
  await page.getByRole("button", { name: "Réinitialiser" }).click();
  await expect(page).toHaveURL("/catalogue");
  await expect(total(page)).toHaveText("16 thèmes correspondent");
});

test("technologie, durée, et retrait de la recherche", async ({ page }) => {
  await page.goto("/catalogue?q=mobile");
  await expect(cartes(page)).toHaveCount(2);
  await page.getByRole("checkbox", { name: "1 à 3 mois" }).check();
  await expect(cartes(page)).toHaveText([new RegExp(TONTINES)]);
  await page.getByRole("button", { name: "Retirer le filtre « mobile »" }).click();
  await expect(recherche(page)).toHaveValue("");
  await expect(total(page)).toHaveText("2 thèmes correspondent");
  await page.getByLabel("Technologie", { exact: true }).fill("next");
  await page.getByLabel("Technologie", { exact: true }).press("Enter");
  await expect(page).toHaveURL("/catalogue?duree=1-3&techno=next");
});

test("aucun résultat, même avec des caractères spéciaux", async ({ page }) => {
  for (const q of ["blockchain", `l'x", (y) | & ! :* %`]) {
    await page.goto(`/catalogue?q=${encodeURIComponent(q)}`);
    await expect(page.getByRole("heading", { name: "Aucun thème trouvé" })).toBeVisible();
  }
});

test("tri par popularité", async ({ page, request }) => {
  const id = (await (await request.post(`${FAUX}/compte`, { data: { email: `fan-${Date.now()}@exemple.tg`, confirme: true } })).json()).id;
  await request.post(`${FAUX}/sql`, {
    data: { sql: "insert into public.favoris (utilisateur_id, theme_id) select $1, id from public.themes where slug = 'supervision-campus-7'", valeurs: [id] },
  });
  await page.goto("/catalogue");
  await page.getByLabel("Trier").selectOption("Plus populaires");
  await expect(cartes(page).first()).toContainText("Supervision du réseau du campus 7");
  await expect(cartes(page).first()).toContainText("1 intéressé");
});

test("fiche complète, vue comptée une seule fois par jour (CU-10)", async ({ page, request }) => {
  await page.goto("/catalogue?q=manioc");
  await page.getByRole("heading", { name: MANIOC }).click();
  await expect(page.getByRole("heading", { level: 1, name: MANIOC })).toBeVisible();
  await expect(page).toHaveTitle(/manioc/);
  await expect(page.getByRole("heading", { name: "Trois approches possibles" })).toBeVisible();
  await expect(page.getByText("Entraîner et comparer au moins deux modèles de classification", { exact: true })).toBeVisible();
  await expect(page.locator("#documents").getByRole("listitem")).toHaveText([/charges.*420 Ko/, /analyse.*1,1 Mo/, /conception.*860 Ko/, /stratégique.*310 Ko/]);
  await expect(page.getByRole("link", { name: /Documentation TensorFlow Lite/ })).toHaveAttribute("rel", "noopener noreferrer");

  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: MANIOC })).toBeVisible();
  const vues = async () => {
    const reponse = await request.post(`${FAUX}/sql`, {
      data: {
        sql: "select count(*)::int as n, count(distinct utilisateur_id)::int as etudiants from public.consultations c join public.themes t on t.id = c.theme_id where t.slug = $1",
        valeurs: ["detection-maladies-manioc-vision-ia"],
      },
    });
    return (await reponse.json())[0];
  };
  await expect.poll(async () => (await vues()).n).toBeGreaterThan(0);
  const { n, etudiants } = await vues();
  expect(n).toBe(etudiants);

  await page.getByRole("navigation", { name: "Fil d’Ariane" }).getByRole("link", { name: "Intelligence artificielle" }).click();
  await expect(page).toHaveURL("/catalogue?domaine=intelligence-artificielle");
});

test("un brouillon ou une adresse inconnue reste introuvable (T-05)", async ({ page }) => {
  for (const slug of ["brouillon-secret", "nimporte-quoi"]) {
    await page.goto(`/themes/${slug}`);
    await expect(page.getByRole("heading", { name: "Ce thème n’existe pas ou n’est plus publié" })).toBeVisible();
    await expect(page.getByText("Manioc secret")).toHaveCount(0);
  }
});

test("sur téléphone : filtres repliés, aucun débordement à 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/catalogue");
  await expect(cartes(page)).toHaveCount(12);
  await expect(page.getByRole("checkbox", { name: /Réseaux/ })).toBeHidden();
  await page.getByRole("button", { name: "Filtres" }).click();
  await page.getByRole("checkbox", { name: /Réseaux/ }).check();
  await expect(total(page)).toHaveText("13 thèmes correspondent");
  const largeur = () => page.evaluate(() => document.documentElement.scrollWidth);
  expect(await largeur()).toBeLessThanOrEqual(360);
  await page.goto("/themes/detection-maladies-manioc-vision-ia");
  await page.getByRole("link", { name: "Documents", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Documents modèles" })).toBeInViewport();
  expect(await largeur()).toBeLessThanOrEqual(360);
});
