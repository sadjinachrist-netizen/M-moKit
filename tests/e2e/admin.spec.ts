import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

import { creerCompte, FAUX, seConnecter } from "./aides";

const PDF = { name: "cahier.pdf", mimeType: "application/pdf", buffer: Buffer.from(`%PDF-1.7\n${"x".repeat(3000)}\n%%EOF`) };
const sql = async (request: APIRequestContext, requete: string, valeurs: unknown[] = []) =>
  (await request.post(`${FAUX}/sql`, { data: { sql: requete, valeurs } })).json();
const fichiers = async (request: APIRequestContext, theme: string) => (await request.get(`${FAUX}/fichiers?theme=${theme}`)).json();

async function entrerAdmin(page: Page, request: APIRequestContext) {
  await seConnecter(page, await creerCompte(request, { profil: { role: "admin" } }));
}

async function creerBrouillon(page: Page, titre: string) {
  await page.goto("/admin/themes/nouveau");
  await page.getByLabel("Titre", { exact: true }).fill(titre);
  await page.getByLabel("Domaine", { exact: true }).selectOption("Génie logiciel");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/themes\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1, name: "Modifier le thème" })).toBeVisible();
  return page.url().split("/").at(-1)!;
}

test("un étudiant n'entre pas dans l'administration (T-10, RG-16)", async ({ page, request }) => {
  await seConnecter(page, await creerCompte(request));
  await expect(page.getByRole("link", { name: "Administration", exact: true })).toHaveCount(0);
  for (const adresse of ["/admin", "/admin/themes/nouveau", "/admin/domaines", "/admin/utilisateurs", "/admin/signalements"]) {
    await page.goto(adresse);
    await expect(page).toHaveURL("/tableau-de-bord");
  }
});

test("un thème, du brouillon à la publication, puis retiré (CU-15, CU-16)", async ({ page, request }) => {
  test.slow();
  await entrerAdmin(page, request);
  await page.getByRole("link", { name: "Administration", exact: true }).click();
  await expect(page).toHaveURL("/admin");
  await page.getByRole("navigation", { name: "Administration" }).getByRole("link", { name: "Thèmes" }).click();
  await expect(page).toHaveURL("/admin/themes");
  await page.getByRole("link", { name: "Nouveau thème" }).click();

  // Champs contrôlés avant l'enregistrement
  await page.getByLabel("Titre", { exact: true }).fill("Court");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByText("10 caractères au minimum.")).toBeVisible();
  await expect(page.getByText("Choisis un domaine.")).toBeVisible();

  const titre = `Tests automatisés d'une API ${Date.now()}`;
  await page.getByLabel("Titre", { exact: true }).fill(titre);
  await page.getByLabel("Domaine", { exact: true }).selectOption("Génie logiciel");
  await page.getByLabel("Niveau").selectOption("Intermédiaire");
  await page.getByLabel("Durée").selectOption("4 mois");
  await page.getByLabel("Tags").fill("Qualité, web,");
  await page.getByLabel("Tags").press("Tab");
  await page.getByLabel("Résumé").fill("Une chaîne de tests pour une API.");
  await page.getByLabel("Contexte").fill("Les API évoluent vite.");
  await page.getByLabel("Problématique").fill("Comment éviter les régressions ?");
  await page.getByLabel("Objectifs").fill("Écrire les tests\nAutomatiser leur exécution");
  for (const [i, nom] of ["Approche Pytest", "Approche Postman"].entries()) {
    await page.getByRole("button", { name: "Ajouter une approche" }).click();
    const bloc = page.getByRole("group", { name: `Approche ${"AB"[i]}` });
    await bloc.getByLabel("Titre de l’approche").fill(nom);
    await bloc.getByLabel("Technologies").fill("Python");
    await bloc.getByLabel("Technologies").press("Enter");
  }
  await page.getByRole("button", { name: "Monter l’approche B" }).click();
  await page.getByRole("button", { name: "Ajouter une source" }).click();
  await page.getByLabel("Titre de la source").fill("Documentation Pytest");
  await page.getByRole("textbox", { name: "Adresse", exact: true }).fill("http://docs.pytest.org");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByText("L’adresse doit commencer par https://")).toBeVisible();
  await page.getByRole("textbox", { name: "Adresse", exact: true }).fill("https://docs.pytest.org");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/themes\/[0-9a-f-]{36}$/);
  const id = page.url().split("/").at(-1)!;
  await page.reload(); // tout est bien relu depuis la base

  // Il manque un document : publication bloquée, puis possible
  const publier = page.getByRole("button", { name: "Publier", exact: true });
  await expect(page.getByText("Publication impossible tant que la fiche est incomplète.")).toBeVisible();
  await expect(publier).toBeDisabled();
  await page.getByLabel("Fichier : Cahier des charges modèle").setInputFiles(PDF);
  await expect(page.getByText("PDF, 3 Ko")).toBeVisible();
  await expect(page.getByText("La fiche est prête.")).toBeVisible();
  await publier.click();
  await expect(page.getByText("Thème publié : il est visible dans le catalogue.")).toBeVisible();

  // Vu par un étudiant
  const [{ slug }] = await sql(request, "select slug from public.themes where id = $1", [id]);
  await page.goto(`/themes/${slug}`);
  await expect(page.getByRole("heading", { level: 1, name: titre })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(["Approche Postman", "Approche Pytest"]);
  await expect(page.getByText("Tags : qualité · web")).toBeVisible();
  const recu = page.waitForEvent("download");
  await page.getByRole("link", { name: "Télécharger : Cahier des charges modèle" }).click();
  expect((await recu).suggestedFilename()).toBe(`cahier-des-charges-${slug}.pdf`);

  // Un thème publié reste complet ; il faut le dépublier pour le supprimer
  await page.goto(`/admin/themes/${id}`);
  await expect(page.getByRole("button", { name: "Supprimer le thème" })).toHaveCount(0);
  await page.getByRole("button", { name: "Supprimer : Cahier des charges modèle" }).click();
  await page.getByRole("button", { name: "Supprimer", exact: true }).click();
  await expect(page.getByText("Il manquerait : au moins 1 document")).toBeVisible();
  await page.getByRole("button", { name: "Dépublier" }).click();
  await expect(page.getByText("Thème dépublié : il n’est plus dans le catalogue.")).toBeVisible();
  await page.goto(`/themes/${slug}`);
  await expect(page.getByRole("heading", { name: "Ce sujet n’existe pas ou n’est plus publié" })).toBeVisible();
  await page.goto(`/admin/themes/${id}`);
  await page.getByRole("button", { name: "Supprimer le thème" }).click();
  await page.getByRole("button", { name: "Supprimer", exact: true }).click();
  await expect(page).toHaveURL("/admin/themes");
  expect(await sql(request, "select 1 from public.themes where id = $1", [id])).toEqual([]);
  expect(await fichiers(request, id)).toEqual([]);
});

test("PDF : faux fichier et fichier trop lourd refusés, remplacement propre (T-09, RG-10, RG-11)", async ({ page, request }) => {
  await entrerAdmin(page, request);
  const id = await creerBrouillon(page, "Thème pour les documents");
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.getByText(/^Pour publier, il manque : titre et résumé ;/)).toBeVisible();
  const champ = page.getByLabel("Fichier : Cahier d'analyse");
  await champ.setInputFiles({ ...PDF, buffer: Buffer.from("PK un docx renommé en pdf") });
  await expect(page.getByText("Ce fichier n’est pas un PDF.")).toBeVisible();
  await champ.setInputFiles({ ...PDF, buffer: Buffer.concat([PDF.buffer, Buffer.alloc(5 * 1024 * 1024)]) });
  await expect(page.getByText("Ce PDF dépasse 5 Mo.")).toBeVisible();
  expect(await fichiers(request, id)).toEqual([]);

  await champ.setInputFiles(PDF);
  await expect(page.getByText("PDF, 3 Ko")).toBeVisible();
  const [premier] = await fichiers(request, id);
  await expect(page.getByRole("button", { name: "Remplacer : Cahier d'analyse" })).toBeVisible();
  await champ.setInputFiles({ ...PDF, buffer: Buffer.concat([PDF.buffer, Buffer.alloc(4096)]) });
  await expect(page.getByText("PDF, 7 Ko")).toBeVisible();
  await expect.poll(async () => (await fichiers(request, id)).length).toBe(1); // l'ancien est effacé
  expect((await fichiers(request, id))[0]).not.toBe(premier);
  expect(await sql(request, "select chemin from public.documents where theme_id = $1", [id])).toEqual([{ chemin: (await fichiers(request, id))[0] }]);
});

test("un PDF annoncé mais jamais envoyé est signalé", async ({ page, request }) => {
  const [{ id, chemin }] = await sql(request, "select t.id, d.chemin from public.documents d join public.themes t on t.id = d.theme_id where t.slug = 'supervision-campus-11'");
  await request.post(`${FAUX}/pdf-absent`, { data: { chemin } });
  await entrerAdmin(page, request);
  await page.goto(`/admin/themes/${id}`);
  await expect(page.getByText("Annoncé, mais le fichier n’a jamais été envoyé")).toBeVisible();
});

test("liste des thèmes : 12 par page, filtrée par statut", async ({ page, request }) => {
  await entrerAdmin(page, request);
  await page.goto("/admin/themes?statut=publie");
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(12);
  await page.getByRole("link", { name: "Page 2" }).click();
  await expect(page).toHaveURL("/admin/themes?statut=publie&page=2");
  await expect(page.getByRole("link", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: /^Brouillons/ }).click();
  await expect(page).toHaveURL("/admin/themes?statut=brouillon");
  await expect(page.getByRole("main").getByRole("listitem").filter({ hasText: "Publié" })).toHaveCount(0);
});

test("après un enregistrement, « Nouveau thème » repart d'une fiche vide", async ({ page, request }) => {
  await entrerAdmin(page, request);
  await creerBrouillon(page, "Un premier brouillon");
  await page.getByRole("navigation", { name: "Fil d’Ariane" }).getByRole("link", { name: "Thèmes" }).click();
  await page.getByRole("link", { name: "Nouveau thème" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nouveau thème" })).toBeVisible();
  await expect(page.getByLabel("Titre", { exact: true }).filter({ visible: true })).toHaveValue("");
});

test("quitter sans enregistrer demande confirmation", async ({ page, request }) => {
  await entrerAdmin(page, request);
  await page.goto("/admin/themes/nouveau");
  await page.getByLabel("Titre", { exact: true }).fill("Un texte à ne pas perdre");
  page.once("dialog", (dialogue) => dialogue.dismiss());
  await page.getByRole("link", { name: "Domaines" }).click();
  await expect(page.getByLabel("Titre", { exact: true })).toHaveValue("Un texte à ne pas perdre");
  await expect(page).toHaveURL("/admin/themes/nouveau");
  page.once("dialog", (dialogue) => dialogue.accept());
  await page.getByRole("link", { name: "Domaines" }).click();
  await expect(page).toHaveURL("/admin/domaines");
});

test("domaines : ajout, doublon, modification, suppression protégée (CU-14, RG-13)", async ({ page, request }) => {
  await entrerAdmin(page, request);
  await page.goto("/admin/domaines");
  const ajout = page.getByRole("region", { name: "Nouveau domaine" });
  const nom = `Systèmes embarqués ${Date.now()}`;
  await ajout.getByLabel("Nom").fill("Réseaux");
  await ajout.getByRole("button", { name: "Ajouter le domaine" }).click();
  await expect(page.getByText("Un domaine porte déjà ce nom.")).toBeVisible();
  await ajout.getByLabel("Nom").fill(nom);
  await ajout.getByRole("button", { name: "Ajouter le domaine" }).click();
  const ligne = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: nom }) });
  await expect(ligne).toContainText("0 thème");
  expect((await sql(request, "select slug from public.domaines where nom = $1", [nom]))[0].slug).toMatch(/^systemes-embarques-\d+$/);

  await ligne.getByText("Modifier").click();
  await ligne.getByLabel("Description").fill("Objets connectés, capteurs.");
  await ligne.getByRole("button", { name: "Enregistrer" }).click();
  await expect(ligne).toContainText("0 thème · Objets connectés, capteurs.");
  await expect(page.getByRole("button", { name: "Supprimer Réseaux" })).toHaveCount(0); // il contient des thèmes
  await ligne.getByRole("button", { name: `Supprimer ${nom}` }).click();
  await ligne.getByRole("button", { name: "Supprimer", exact: true }).click();
  await expect(ligne).toHaveCount(0);
});

test("l'administration tient sur un petit téléphone (360 px)", async ({ page, request }) => {
  await entrerAdmin(page, request);
  await page.setViewportSize({ width: 360, height: 740 });
  for (const adresse of ["/tableau-de-bord", "/admin", "/admin/utilisateurs", "/admin/signalements", "/admin/domaines", "/admin/themes", "/admin/themes/11111111-1111-4111-8111-111111111111"]) {
    await page.goto(adresse);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  }
});
