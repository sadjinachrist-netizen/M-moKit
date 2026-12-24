import { expect, type APIRequestContext, type Page } from "@playwright/test";

export const FAUX = "http://localhost:54329/_test";
export const MOT_DE_PASSE = "Memoire2026";

let numero = 0;
export const nouvelEmail = () => `etudiant-${Date.now()}-${process.pid}-${numero++}@exemple.tg`;

export async function creerCompte(request: APIRequestContext, options: Record<string, unknown> = {}) {
  const email = nouvelEmail();
  await request.post(`${FAUX}/compte`, {
    data: { email, motDePasse: MOT_DE_PASSE, confirme: true, meta: { prenom: "Afi", nom: "Koffi" }, ...options },
  });
  return email;
}

export async function remplirConnexion(page: Page, email: string, motDePasse = MOT_DE_PASSE) {
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(motDePasse);
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
}

export async function seConnecter(page: Page, email: string) {
  await page.goto("/connexion");
  await remplirConnexion(page, email);
  await expect(page).toHaveURL(/\/tableau-de-bord$/);
}
