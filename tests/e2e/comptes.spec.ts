import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

import { creerCompte, FAUX, MOT_DE_PASSE, nouvelEmail, remplirConnexion, seConnecter } from "./aides";

const lienRecu = async (request: APIRequestContext, email: string) =>
  (await (await request.get(`${FAUX}/courrier`, { params: { email } })).json()).lien as string;

const alerte = (page: Page) => page.getByRole("main").getByRole("alert");

test("inscription : erreurs, e-mail de confirmation, puis compte ouvert (CU-01, T-01)", async ({ page, request }) => {
  const email = nouvelEmail();
  await page.goto("/inscription");
  await page.getByLabel("Prénom").fill("Afi");
  await page.getByLabel("Nom", { exact: true }).fill("Koffi");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill("abc123");
  await page.getByLabel("Confirme le mot de passe").fill("autre");
  await page.getByRole("button", { name: "Créer mon compte" }).click();

  await expect(page.getByText("8 caractères au minimum.", { exact: true })).toBeVisible();
  await expect(page.getByText("Tu dois accepter les conditions")).toBeVisible();
  await expect(page.getByLabel("Prénom")).toHaveValue("Afi"); // la saisie n'est pas perdue
  await expect(page.getByLabel("Mot de passe", { exact: true })).toHaveValue("");

  await page.getByLabel("Mot de passe", { exact: true }).fill(MOT_DE_PASSE);
  await page.getByLabel("Confirme le mot de passe").fill(MOT_DE_PASSE);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page.getByRole("heading", { name: "Vérifie ta boîte mail" })).toBeVisible();

  await page.goto(await lienRecu(request, email));
  await expect(page).toHaveURL(/\/tableau-de-bord$/);
  await expect(page.getByRole("heading", { name: /^Bonjour Afi/ })).toBeVisible();
});

test("inscription avec une adresse déjà utilisée (T-02)", async ({ page, request }) => {
  const email = await creerCompte(request);
  await page.goto("/inscription");
  await page.getByLabel("Prénom").fill("Komi");
  await page.getByLabel("Nom", { exact: true }).fill("Mensah");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(MOT_DE_PASSE);
  await page.getByLabel("Confirme le mot de passe").fill(MOT_DE_PASSE);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(alerte(page)).toContainText("Un compte existe déjà avec cette adresse.");
  await expect(alerte(page).getByRole("link", { name: "réinitialiser le mot de passe" })).toBeVisible();
});

test("adresse non confirmée : accès refusé, lien renvoyé (T-03)", async ({ page, request }) => {
  const email = await creerCompte(request, { confirme: false });
  await page.goto("/connexion");
  await remplirConnexion(page, email);
  await expect(alerte(page)).toContainText("Confirme d'abord ton adresse");
  await page.getByRole("button", { name: "Renvoyer le lien" }).click();
  await expect(page.getByText("Lien renvoyé.")).toBeVisible();
  await page.goto(await lienRecu(request, email));
  await expect(page).toHaveURL(/\/tableau-de-bord$/);
});

test("5 échecs bloquent le compte, même avec le bon mot de passe (T-04)", async ({ page, request }) => {
  const email = await creerCompte(request);
  await page.goto("/connexion");
  for (let i = 0; i < 5; i++) {
    const reponse = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/connexion"));
    await remplirConnexion(page, email, `mauvais-${i}`);
    await reponse;
    await expect(page.getByLabel("Mot de passe", { exact: true })).toHaveValue(""); // formulaire réinitialisé
    await expect(alerte(page)).toContainText("E-mail ou mot de passe incorrect.");
  }
  await remplirConnexion(page, email);
  await expect(alerte(page)).toContainText("Trop d'essais.");
  await expect(page).toHaveURL(/\/connexion$/);
});

test("une page protégée renvoie à la connexion, puis à la page demandée", async ({ page, request }) => {
  const email = await creerCompte(request);
  await page.goto("/profil");
  await expect(page).toHaveURL(/\/connexion\?suite=%2Fprofil$/);
  await remplirConnexion(page, email);
  await expect(page).toHaveURL(/\/profil$/);
});

test("la connexion ne redirige jamais vers un autre site", async ({ page, request }) => {
  const email = await creerCompte(request);
  await page.goto("/connexion?suite=//exemple.com/piege");
  await remplirConnexion(page, email);
  await expect(page).toHaveURL("http://localhost:3100/tableau-de-bord");
});

test("un étudiant ne peut pas ouvrir l'administration (T-10), la session est illisible en JavaScript", async ({ page, context, request }) => {
  await seConnecter(page, await creerCompte(request));
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/tableau-de-bord$/);
  await page.goto("/connexion");
  await expect(page).toHaveURL(/\/tableau-de-bord$/);
  const session = (await context.cookies()).filter((c) => c.name.startsWith("memokit-session"));
  expect(session.length).toBeGreaterThan(0);
  expect(session.every((c) => c.httpOnly)).toBe(true);
});

test("un compte suspendu est déconnecté à la requête suivante (T-13)", async ({ page, request }) => {
  const email = await creerCompte(request);
  await seConnecter(page, email);
  await request.post(`${FAUX}/profil`, { data: { email, profil: { statut: "suspendu" } } });
  // Un préchargement en arrière-plan ne doit pas fermer la session avant que l'étudiant ait vu l'explication.
  await page.evaluate(async () => (await fetch("/catalogue")).text());
  await page.getByRole("link", { name: "Favoris", exact: true }).click();
  await expect(page).toHaveURL(/\/connexion\?erreur=suspendu$/);
  await expect(alerte(page)).toContainText("Ce compte est suspendu.");
  await remplirConnexion(page, email);
  await expect(alerte(page)).toContainText("Ce compte est suspendu.");
  await page.goto("/tableau-de-bord");
  await expect(page).toHaveURL(/\/connexion\?suite=/);
});

test("mot de passe oublié : lien, nouveau mot de passe, reconnexion (CU-04)", async ({ page, request }) => {
  const email = await creerCompte(request);
  await page.goto("/nouveau-mot-de-passe");
  await expect(page).toHaveURL(/\/mot-de-passe-oublie\?erreur=lien$/);
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByRole("button", { name: "Recevoir le lien" }).click();
  await expect(page.getByRole("heading", { name: "Vérifie ta boîte mail" })).toBeVisible();

  const lien = await lienRecu(request, email);
  await page.goto(lien);
  await expect(page).toHaveURL(/\/nouveau-mot-de-passe$/);
  await page.getByLabel("Nouveau mot de passe").fill("Nouveau2027");
  await page.getByLabel("Confirme le mot de passe").fill("Nouveau2027");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page).toHaveURL(/\/tableau-de-bord$/);

  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/connexion$/);
  await remplirConnexion(page, email, "Nouveau2027");
  await expect(page).toHaveURL(/\/tableau-de-bord$/);

  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/connexion$/);
  await page.goto(lien); // un lien ne sert qu'une fois
  await expect(page).toHaveURL(/\/mot-de-passe-oublie\?erreur=lien$/);
});

test("profil : modification puis suppression du compte (CU-05, RG-15)", async ({ page, request }) => {
  const email = await creerCompte(request);
  await seConnecter(page, email);
  await page.getByRole("link", { name: "Mon profil", exact: true }).click();
  const ecole = page.getByRole("combobox", { name: "Établissement" });
  // Le message « Profil enregistré. » de la fois d'avant reste à l'écran : la preuve se lit dans la base.
  const enregistrer = async (attendu: string) => {
    await page.getByRole("button", { name: "Enregistrer" }).click();
    const requete = "select p.etablissement from public.profils p join auth.users u on u.id = p.id where u.email = $1";
    const lire = async () => (await (await request.post(`${FAUX}/sql`, { data: { sql: requete, valeurs: [email] } })).json())[0].etablissement;
    await expect.poll(lire).toBe(attendu);
    await expect(page.getByText("Profil enregistré.")).toBeVisible();
  };

  // Choisie dans la liste, à partir de quelques lettres.
  await ecole.pressSequentially("esgis");
  await page.getByRole("option", { name: /ESGIS/ }).click();
  await expect(ecole).toHaveValue("École Supérieure de Gestion, d’Informatique et des Sciences (ESGIS)");
  await enregistrer("École Supérieure de Gestion, d’Informatique et des Sciences (ESGIS)");
  await page.reload();
  await expect(ecole).toHaveValue(/ESGIS/);

  // Un sigle reconnu devient le nom officiel.
  await ecole.fill("ul");
  await expect(page.getByRole("option")).toHaveText(["Université de Lomé (UL)"]);
  await ecole.press("Tab");
  await enregistrer("Université de Lomé (UL)");
  await expect(ecole).toHaveValue("Université de Lomé (UL)");

  // Absente de la liste : le nom écrit est gardé.
  await ecole.fill("Institut Polytechnique DEFITECH");
  await expect(page.getByText("Cette école n’est pas dans la liste.")).toBeVisible();
  await ecole.press("Tab");
  await enregistrer("Institut Polytechnique DEFITECH");
  await page.reload();
  await expect(ecole).toHaveValue("Institut Polytechnique DEFITECH");

  await page.getByText("Supprimer mon compte").click();
  await page.getByRole("button", { name: "Supprimer définitivement" }).click();
  await expect(page.getByText("Écris SUPPRIMER pour confirmer.")).toBeVisible();
  await page.getByLabel("Écris SUPPRIMER pour confirmer").fill("supprimer");
  await page.getByRole("button", { name: "Supprimer définitivement" }).click();
  await expect(page.getByText("Ton compte a été supprimé.")).toBeVisible();
  expect(await (await request.get(`${FAUX}/existe`, { params: { email } })).json()).toBe(false);
});

test("un admin ne peut pas supprimer son compte depuis le site", async ({ page, request }) => {
  const email = await creerCompte(request, { profil: { role: "admin" } });
  await seConnecter(page, email);
  await page.goto("/profil");
  await expect(page.getByLabel("Prénom")).toHaveValue("Afi");
  await expect(page.getByText("Supprimer mon compte")).toHaveCount(0);
});

test("aucun débordement sur un petit téléphone (360 px)", async ({ page, request }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const largeur = () => page.evaluate(() => document.documentElement.scrollWidth);
  for (const chemin of ["/connexion", "/inscription", "/mot-de-passe-oublie", "/mentions-legales"]) {
    await page.goto(chemin);
    expect(await largeur(), chemin).toBeLessThanOrEqual(360);
  }
  await seConnecter(page, await creerCompte(request));
  expect(await largeur(), "tableau de bord").toBeLessThanOrEqual(360);
  await page.goto("/profil");
  await expect(page.getByLabel("Prénom")).toBeVisible();
  expect(await largeur(), "profil").toBeLessThanOrEqual(360);
});

for (const chemin of ["/connexion?suite=/profil", "/mot-de-passe-oublie?erreur=lien"]) {
  test(`le formulaire n'est pas remplacé pendant le chargement : ${chemin}`, async ({ page }) => {
    // Sinon, sur une connexion lente, ce que l'étudiant a déjà tapé disparaît.
    await page.addInitScript(() => {
      const vus = new Set<Element>();
      Object.assign(window, { champsVus: vus });
      const noter = () => document.querySelectorAll('input[name="email"]').forEach((champ) => vus.add(champ));
      new MutationObserver(noter).observe(document, { childList: true, subtree: true });
    });
    await page.goto(chemin, { waitUntil: "networkidle" });
    await expect(page.getByLabel("Adresse e-mail")).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { champsVus: Set<Element> }).champsVus.size)).toBe(1);
  });
}
