import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

import { creerCompte, FAUX, seConnecter } from "./aides";

const MANIOC = "Détection des maladies du manioc par vision IA";
const TONTINES = "Application de suivi des tontines sur mobile";
const FICHE = "/themes/detection-maladies-manioc-vision-ia";

const sql = async (request: APIRequestContext, requete: string, valeurs: unknown[] = []) =>
  (await request.post(`${FAUX}/sql`, { data: { sql: requete, valeurs } })).json();

const MOI = "(select id from auth.users where email = $1)";
const nbTelechargements = async (request: APIRequestContext, email: string) =>
  (await sql(request, `select count(*)::int as n from public.telechargements where utilisateur_id = ${MOI}`, [email]))[0].n;
const compteur = (page: Page, nom: string) => page.locator("dl > div").filter({ hasText: nom }).locator("dd").first();
const telecharger = (page: Page, titre: string) => page.getByRole("link", { name: `Télécharger : ${titre}` });

let email: string;
test.beforeEach(async ({ page, request }) => {
  email = await creerCompte(request);
  await seConnecter(page, email);
});

test("téléchargement : fichier reçu, compté une fois, retrouvé sur le tableau de bord (CU-12, CU-07)", async ({ page, request }) => {
  await expect(page.getByText("Les documents que tu télécharges apparaîtront ici.")).toBeVisible();
  await page.goto(FICHE);
  const attente = page.waitForEvent("download");
  await telecharger(page, "Cahier d'analyse").dblclick(); // un double clic ne compte qu'une fois
  const fichier = await attente;
  expect(fichier.suggestedFilename()).toBe("cahier-analyse-detection-maladies-manioc-vision-ia.pdf");
  await expect(page).toHaveURL(FICHE);
  expect(await nbTelechargements(request, email)).toBe(1);

  await page.getByRole("link", { name: "Tableau de bord" }).click();
  await expect(compteur(page, "aujourd’hui")).toHaveText("1 sur 20");
  const ligne = page.getByRole("listitem").filter({ hasText: "Cahier d'analyse" });
  await expect(ligne).toContainText("Aujourd’hui");
  await expect(ligne).toContainText(MANIOC);

  const encore = page.waitForEvent("download");
  await ligne.getByRole("link", { name: /Retélécharger/ }).click();
  await encore;
  await expect(compteur(page, "aujourd’hui")).toHaveText("2 sur 20"); // mis à jour sans recharger
  await expect(ligne).toHaveCount(1);
});

test("le lien signé dure 5 minutes et n'est donné qu'à un étudiant connecté (RG-09)", async ({ page, request }) => {
  const [{ id }] = await sql(request, "select d.id from public.documents d join public.themes t on t.id = d.theme_id where t.slug = 'supervision-campus-1'");
  const adresse = `/api/documents/${id}/telecharger`;
  const reponse = await page.request.get(adresse, { maxRedirects: 0 });
  expect(reponse.status()).toBe(303);
  expect(reponse.headers().location).toContain("token=duree-300");
  expect(reponse.headers()["cache-control"]).toContain("no-store");

  const depuisAilleurs = await page.request.get(adresse, { maxRedirects: 0, headers: { "sec-fetch-site": "cross-site" } });
  expect(depuisAilleurs.headers().location).toMatch(/\/themes\/supervision-campus-1#documents$/);
  expect(await nbTelechargements(request, email)).toBe(1);

  const visiteur = await request.get(adresse, { maxRedirects: 0 });
  expect(visiteur.headers().location).toMatch(/\/connexion/);
});

test("21e téléchargement refusé, avec l'heure de remise à zéro (T-07, RG-08)", async ({ page, request }) => {
  await sql(
    request,
    `insert into public.telechargements (utilisateur_id, document_id, telecharge_le)
     select ${MOI}, (select id from public.documents limit 1), now() - (interval '1 day' * (n > 20)::int)
     from generate_series(1, 25) n`,
    [email],
  );
  await page.reload();
  await expect(compteur(page, "aujourd’hui")).toHaveText("20 sur 20");
  await expect(compteur(page, "en tout")).toHaveText("25");
  await page.goto(FICHE);
  await telecharger(page, "Cahier d'analyse").click();
  const message = page.getByText("Tu as atteint tes 20 téléchargements du jour. Le compteur repart à minuit, heure de Lomé.");
  await expect(message).toBeInViewport();
  expect(await nbTelechargements(request, email)).toBe(25);
});

test("un PDF absent ou un document retiré est expliqué, sans être décompté", async ({ page, request }) => {
  const [{ id, chemin }] = await sql(request, "select d.id, d.chemin from public.documents d join public.themes t on t.id = d.theme_id where t.slug = 'supervision-campus-13'");
  await request.post(`${FAUX}/pdf-absent`, { data: { chemin } });
  await page.goto("/themes/supervision-campus-13");
  await telecharger(page, "Cahier des charges modèle").click();
  await expect(page.getByText("Ce document n’est pas disponible pour le moment.")).toBeVisible();

  const [brouillon] = await sql(
    request,
    `insert into public.documents (theme_id, type, titre, chemin, taille_ko)
     select id, 'cahier_analyse', 'Secret', 'secret.pdf', 10 from public.themes where slug = 'brouillon-secret' returning id`,
  );
  for (const inconnu of [brouillon.id, "pas-un-identifiant", id.replace(/^./, (c: string) => (c === "a" ? "b" : "a"))]) {
    await page.goto(`/api/documents/${inconnu}/telecharger`);
    await expect(page).toHaveURL("/tableau-de-bord?telechargement=retire");
    await expect(page.getByText("Ce document n’existe pas ou n’est plus publié.")).toBeVisible();
  }
  expect(await nbTelechargements(request, email)).toBe(0);
});

test("favoris : ajout sur la fiche, liste, retrait, thème dépublié masqué (CU-11, RG-12)", async ({ page, request }) => {
  await page.goto("/favoris");
  await expect(page.getByRole("heading", { name: "Aucun favori pour l’instant" })).toBeVisible();

  await page.goto("/themes/supervision-campus-12");
  await page.getByRole("button", { name: "Ajouter aux favoris" }).click();
  await expect(page.getByRole("button", { name: "Retirer des favoris" })).toBeVisible();
  await expect(page.getByText("1 étudiant s’intéresse à ce thème")).toBeVisible();

  await page.goto("/catalogue?q=tontines");
  await page.getByRole("button", { name: `Ajouter aux favoris : ${TONTINES}` }).click();
  await expect(page.getByRole("button", { name: `Retirer des favoris : ${TONTINES}` })).toBeVisible();
  await expect(page).toHaveURL("/catalogue?q=tontines"); // le cœur n'ouvre pas la fiche

  await page.getByRole("link", { name: "Favoris", exact: true }).click();
  const titres = page.getByRole("main").getByRole("heading", { level: 3 });
  await expect(titres).toHaveText([TONTINES, "Supervision du réseau du campus 12"]); // le plus récent d'abord
  await page.getByRole("link", { name: "Tableau de bord" }).click();
  await expect(compteur(page, "favoris")).toHaveText("2");

  await sql(request, "update public.themes set statut = 'brouillon' where slug = 'supervision-campus-12'");
  try {
    await page.goto("/favoris");
    await expect(titres).toHaveText([TONTINES]);
  } finally {
    await sql(request, "update public.themes set statut = 'publie' where slug = 'supervision-campus-12'");
  }
  await page.reload();
  await expect(titres).toHaveCount(2);
  await page.getByRole("button", { name: /Retirer des favoris : Supervision/ }).click();
  await expect(titres).toHaveText([TONTINES]);
  await page.reload();
  await expect(titres).toHaveText([TONTINES]);
});

test("signalement : message exigé, puis enregistré comme ouvert (CU-13, RG-18)", async ({ page, request }) => {
  await page.goto(FICHE);
  await page.getByText("Signaler une erreur sur cette fiche").click();
  await page.getByLabel("Motif").selectOption("Un lien qui ne marche plus");
  await page.getByLabel("Que se passe-t-il ?").fill("cassé");
  await page.getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByText("Décris le problème en quelques mots")).toBeVisible();
  await expect(page.getByLabel("Que se passe-t-il ?")).toHaveValue("cassé");
  await expect(page.getByLabel("Motif")).toHaveValue("lien_casse");

  await page.getByLabel("Que se passe-t-il ?").fill("Le lien Kaggle affiche une page d'erreur.");
  await page.getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByText("Merci, ton signalement est envoyé.")).toBeVisible();
  expect(await sql(request, `select motif, statut, message from public.signalements where utilisateur_id = ${MOI}`, [email])).toEqual([
    { motif: "lien_casse", statut: "ouvert", message: "Le lien Kaggle affiche une page d'erreur." },
  ]);
});

test("recherche depuis le tableau de bord, et rien ne déborde à 360 px", async ({ page, request }) => {
  await sql(request, `insert into public.favoris (utilisateur_id, theme_id) select ${MOI}, id from public.themes where statut = 'publie' limit 3`, [email]);
  await sql(request, `insert into public.telechargements (utilisateur_id, document_id) select ${MOI}, id from public.documents limit 3`, [email]);
  await page.setViewportSize({ width: 360, height: 740 });
  for (const adresse of ["/favoris", FICHE, "/tableau-de-bord"]) {
    await page.goto(adresse);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  }
  await page.getByRole("searchbox", { name: "Rechercher un thème" }).fill("tontines");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/catalogue?q=tontines");
  await expect(page.getByRole("heading", { name: TONTINES })).toBeVisible();
});
