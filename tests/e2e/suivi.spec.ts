import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

import { creerCompte, FAUX, seConnecter } from "./aides";

const MANIOC = "11111111-1111-4111-8111-111111111111";
const sql = async (request: APIRequestContext, requete: string, valeurs: unknown[] = []) =>
  (await request.post(`${FAUX}/sql`, { data: { sql: requete, valeurs } })).json();

async function entrerAdmin(page: Page, request: APIRequestContext) {
  const email = await creerCompte(request, { profil: { role: "admin" } });
  await seConnecter(page, email);
  return email;
}

test("suspendre un étudiant le déconnecte, le réactiver le laisse revenir (CU-17, RG-14)", async ({ page, request, browser }) => {
  const etudiant = await creerCompte(request);
  const sienne = await (await browser.newContext()).newPage();
  await seConnecter(sienne, etudiant);

  const admin = await entrerAdmin(page, request);
  await page.goto("/admin/utilisateurs");
  const chercher = async (texte: string) => {
    await page.getByRole("searchbox", { name: "Nom ou e-mail" }).fill(texte);
    await page.getByRole("button", { name: "Chercher" }).click();
    await expect(page).toHaveURL(new RegExp(`q=${encodeURIComponent(texte)}`));
  };
  await chercher(etudiant);
  const ligne = page.getByRole("main").getByRole("listitem").filter({ hasText: etudiant });
  await expect(ligne).toContainText("Afi Koffi");
  await expect(ligne).toContainText("Inscrit aujourd’hui · 0 téléchargement");

  await ligne.getByRole("button", { name: `Suspendre ${etudiant}` }).click();
  await ligne.getByRole("button", { name: "Suspendre", exact: true }).click();
  await expect(ligne.getByText("Suspendu", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Suspendus (1)" })).toBeVisible();
  await sienne.goto("/catalogue");
  await expect(sienne).toHaveURL(/\/connexion\?erreur=suspendu/);

  await ligne.getByRole("button", { name: `Réactiver ${etudiant}` }).click();
  await expect(ligne.getByText("Actif", { exact: true })).toBeVisible();
  await seConnecter(sienne, etudiant);
  await sienne.context().close();

  // Un admin ne se suspend pas
  await chercher(admin);
  await expect(page.getByText("Administrateur", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Suspendre/ })).toHaveCount(0);
  await page.goto("/admin/utilisateurs?q=personne-de-ce-nom");
  await expect(page.getByText("Aucun compte ne correspond à « personne-de-ce-nom ».")).toBeVisible();
});

test("les comptes sont listés par 12, même si la page demandée n'existe pas", async ({ page, request }) => {
  await Promise.all(Array.from({ length: 13 }, () => creerCompte(request, { meta: { prenom: "Page", nom: "Deuxième" } })));
  await entrerAdmin(page, request);
  await page.goto("/admin/utilisateurs?q=page+deuxieme&page=40");
  await expect(page.getByRole("link", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(1);
  await page.getByRole("link", { name: "Précédent" }).click();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(12);
});

test("un signalement envoyé par un étudiant est traité, puis rouvert (CU-13, CU-19, RG-18)", async ({ page, request, browser }) => {
  const etudiante = await (await browser.newContext()).newPage();
  await seConnecter(etudiante, await creerCompte(request));
  await etudiante.goto("/themes/detection-maladies-manioc-vision-ia");
  const message = `Le lien vers la source ne marche plus (${Date.now()})`;
  await etudiante.getByText("Signaler une erreur sur cette fiche").click();
  await etudiante.getByLabel("Motif").selectOption("Un lien qui ne marche plus");
  await etudiante.getByLabel("Que se passe-t-il ?").fill(message);
  await etudiante.getByRole("button", { name: "Envoyer" }).click();
  await expect(etudiante.getByText("Merci, ton signalement est envoyé.")).toBeVisible();
  await etudiante.context().close();

  await entrerAdmin(page, request);
  await page.goto("/admin");
  await page.getByRole("link", { name: /signalements? à traiter$/ }).click();
  await expect(page).toHaveURL("/admin/signalements");
  const ligne = page.getByRole("main").getByRole("listitem").filter({ hasText: message });
  await expect(ligne.getByRole("heading", { name: "Un lien qui ne marche plus" })).toBeVisible();
  await expect(ligne).toContainText("Envoyé aujourd’hui par Afi Koffi");
  await expect(ligne.getByRole("link")).toHaveAttribute("href", `/admin/themes/${MANIOC}`);
  await ligne.getByRole("button", { name: /^Marquer comme traité/ }).click();
  await expect(page.getByText("Signalement marqué comme traité.")).toBeVisible();
  await expect(ligne).toHaveCount(0);

  await page.getByRole("link", { name: /^Traités/ }).click();
  await expect(ligne).toContainText("classé aujourd’hui");
  await ligne.getByRole("button", { name: /^Rouvrir/ }).click();
  await expect(page.getByText("Signalement rouvert.")).toBeVisible();
  expect(await sql(request, "select statut, traite_le from public.signalements where message = $1", [message])).toEqual([{ statut: "ouvert", traite_le: null }]);
});

test("les statistiques suivent la période choisie (CU-18)", async ({ page, request }) => {
  const email = await creerCompte(request);
  const [{ id }] = await sql(request, "select id from auth.users where email = $1", [email]);
  await sql(request, "insert into public.consultations (theme_id, utilisateur_id, jour, vue_le) values ($1, $2, current_date - 200, now() - interval '200 days')", [MANIOC, id]);
  await sql(request, "insert into public.consultations (theme_id, utilisateur_id) values ($1, $2)", [MANIOC, id]);

  await entrerAdmin(page, request);
  await page.goto("/admin?periode=12m");
  await expect(page.getByRole("link", { name: "12 mois" })).toHaveAttribute("aria-current", "page");
  await page.getByText("Voir les chiffres par mois").click();
  const chiffres = page.getByRole("table", { name: "Activité par mois" });
  await expect(chiffres.getByRole("row")).toHaveCount(13); // en-tête et 12 mois
  await expect(page.getByRole("table", { name: /^Thèmes les plus téléchargés/ }).getByRole("link", { name: /manioc/i })).toBeVisible();

  await page.getByRole("link", { name: "7 jours" }).click();
  await expect(page).toHaveURL("/admin?periode=7j");
  await expect(page.getByRole("region", { name: "Fiches vues" })).toContainText("que les 7 jours précédents");
  await expect(page.getByText("Voir les chiffres par jour")).toBeVisible();
});
