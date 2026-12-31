import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import { estBloque } from "@/lib/auth/blocage";
import { estPageAdmin, estProtegee, suiteSure } from "@/lib/auth/chemins";
import { schemaInscription, schemaProfil, valider } from "@/lib/validation/compte";

const formulaire = (champs: Record<string, string>) => {
  const f = new FormData();
  Object.entries(champs).forEach(([cle, valeur]) => f.set(cle, valeur));
  return f;
};
const inscription = {
  prenom: " Afi ",
  nom: "Koffi",
  email: " Afi@Exemple.TG ",
  motDePasse: "Memoire2026",
  confirmation: "Memoire2026",
  conditions: "on",
};

describe("Validation des formulaires (RG-01)", () => {
  it("nettoie les espaces et met l'adresse en minuscules", () => {
    const r = valider(schemaInscription, formulaire(inscription));
    expect(r.ok && [r.donnees.prenom, r.donnees.email]).toEqual(["Afi", "afi@exemple.tg"]);
  });

  it.each([
    ["court1", "8 caractères au minimum."],
    ["12345678", "Ajoute au moins une lettre."],
    ["motdepasse", "Ajoute au moins un chiffre."],
  ])("refuse le mot de passe « %s »", (motDePasse, message) => {
    const r = valider(schemaInscription, formulaire({ ...inscription, motDePasse, confirmation: motDePasse }));
    expect(!r.ok && r.etat.erreurs?.motDePasse).toBe(message);
  });

  it("signale la confirmation différente et les conditions non acceptées", () => {
    const sans = valider(schemaInscription, formulaire({ ...inscription, conditions: "" }));
    expect(!sans.ok && sans.etat.erreurs?.conditions).toMatch(/accepter les conditions/);
    const autre = valider(schemaInscription, formulaire({ ...inscription, confirmation: "Autre2026" }));
    expect(!autre.ok && autre.etat.erreurs?.confirmation).toMatch(/différents/);
  });

  it("ne renvoie jamais un mot de passe au navigateur", () => {
    const r = valider(schemaInscription, formulaire({ ...inscription, email: "invalide" }));
    expect(JSON.stringify(r)).not.toContain("Memoire2026");
  });

  it("enregistre un champ facultatif vide comme absent", () => {
    const r = valider(schemaProfil, formulaire({ prenom: "Afi", nom: "Koffi", etablissement: " ", filiere: "GL", ville: "" }));
    expect(r.ok && r.donnees).toMatchObject({ etablissement: null, filiere: "GL", ville: null });
  });
});

describe("Règles d'accès aux routes", () => {
  it("protège les pages étudiant et admin, sans se tromper sur les noms proches", () => {
    expect(["/profil", "/parametres", "/telechargements", "/themes/manioc", "/admin", "/admin/themes"].every(estProtegee)).toBe(true);
    expect(["/", "/domaines", "/connexion", "/profilage"].some(estProtegee)).toBe(false);
    expect([estPageAdmin("/admin/themes"), estPageAdmin("/administration")]).toEqual([true, false]);
  });

  it("n'accepte qu'une page interne après la connexion", () => {
    expect(suiteSure("/catalogue?domaine=ia")).toBe("/catalogue?domaine=ia");
    for (const piege of ["//pirate.com", "/\\pirate.com", "https://pirate.com", "/\t/pirate.com", "javascript:alert(1)", "", null]) {
      expect(suiteSure(piege), String(piege)).toBe("/tableau-de-bord");
    }
  });
});

describe("Blocage après 5 échecs (RG-17)", () => {
  const service = (resultat: object) => {
    const requete: Record<string, unknown> = {};
    for (const m of ["select", "eq", "gte", "order"]) requete[m] = () => requete;
    requete.limit = async () => resultat;
    return { from: () => requete } as unknown as SupabaseClient;
  };
  const avec = (...reussites: boolean[]) => service({ data: reussites.map((reussie) => ({ reussie })), error: null });

  it("bloque au 5e échec de suite, pas avant, et repart à zéro après une réussite", async () => {
    expect(await estBloque(avec(false, false, false, false), "a@b.tg")).toBe(false);
    expect(await estBloque(avec(false, false, false, false, false), "a@b.tg")).toBe(true);
    expect(await estBloque(avec(false, false, true, false, false), "a@b.tg")).toBe(false);
  });

  it("n'empêche pas de se connecter si le compteur est en panne", async () => {
    const journal = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await estBloque(service({ data: null, error: { message: "panne" } }), "a@b.tg")).toBe(false);
    expect(journal).toHaveBeenCalled();
    journal.mockRestore();
  });
});
