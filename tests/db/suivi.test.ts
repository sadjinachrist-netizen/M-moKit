import type { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { commeUtilisateur, creerAdmin, creerBase, creerUtilisateur, THEMES } from "./base";

let db: PGlite;
let admin: string;
let afi: string;

beforeEach(async () => {
  db = await creerBase();
  admin = await creerAdmin(db);
  afi = await creerUtilisateur(db, "afi@exemple.tg", { meta: { prenom: "Afi", nom: "Kofféh" } });
});
afterEach(() => db.close());

const rpc = <T>(uid: string | null, appel: string, valeurs: unknown[] = []) =>
  commeUtilisateur(db, uid, uid ? "authenticated" : "anon", async (tx) => (await tx.query<{ r: T }>(`select public.${appel} as r`, valeurs)).rows[0].r);

describe("Utilisateurs (CU-17)", () => {
  type Page = { etats: Record<string, number>; lignes: { id: string; email: string; etat: string; nb_telechargements: number }[] };
  const lister = (recherche = "", etat: string | null = null, page = 1) =>
    rpc<Page>(admin, "lister_utilisateurs($1, $2, $3, 2)", [recherche, etat, page]);

  it("cherche sans accents dans le nom et l'e-mail, filtre par état et découpe en pages", async () => {
    await creerUtilisateur(db, "komi@exemple.tg", { verifie: false });
    await db.query("insert into public.telechargements (utilisateur_id) values ($1), ($1)", [afi]);

    for (const recherche of ["koffeh", "AFI KOF", "kofféh afi", "afi@"]) {
      expect((await lister(recherche)).lignes).toMatchObject([{ id: afi, email: "afi@exemple.tg", etat: "actif", nb_telechargements: 2 }]);
    }
    expect((await lister("%")).lignes).toEqual([]); // pas un caractère spécial
    const tous = await lister();
    expect(tous.etats).toEqual({ actif: 2, non_verifie: 1 });
    expect(tous.lignes).toHaveLength(2);
    expect((await lister("", null, 2)).lignes).toHaveLength(1);
    expect((await lister("", "non_verifie")).lignes).toMatchObject([{ email: "komi@exemple.tg" }]);
  });

  it("suspend puis réactive un étudiant, mais aucun admin (RG-14, RG-16)", async () => {
    const statuer = (acteur: string, cible: string, statut: string) => rpc(acteur, "changer_statut_compte($1, $2)", [cible, statut]);
    const themesVus = () =>
      commeUtilisateur(db, afi, "authenticated", async (tx) => (await tx.query("select 1 from public.themes")).rows.length);

    await statuer(admin, afi, "suspendu");
    expect(await themesVus()).toBe(0);
    expect((await lister("", "suspendu")).lignes).toMatchObject([{ id: afi }]);
    await statuer(admin, afi, "actif");
    expect(await themesVus()).toBe(3);

    await expect(statuer(admin, admin, "suspendu")).rejects.toThrow(/COMPTE_PROTEGE/);
    await expect(statuer(admin, await creerAdmin(db, "autre@memokit.tg"), "suspendu")).rejects.toThrow(/COMPTE_PROTEGE/);
    await expect(statuer(admin, THEMES.manioc, "suspendu")).rejects.toThrow(/COMPTE_PROTEGE/);
  });
});

describe("Statistiques (CU-18)", () => {
  type Stats = {
    etudiants: number;
    signalements_ouverts: number;
    avant: Record<string, number>;
    serie: { debut: string; vues: number; telechargements: number; inscriptions: number }[];
    themes: { id: string; vues: number; telechargements: number; favoris: number }[];
  };
  const lire = (debut: string, pas: string) => rpc<Stats>(admin, "statistiques($1, $2)", [debut, pas]);
  const jour = (recul: number) => new Date(Date.now() - recul * 86_400_000).toISOString().slice(0, 10);
  const vue = (utilisateur: string | null, theme: string, recul: number) =>
    db.query("insert into public.consultations (theme_id, utilisateur_id, jour, vue_le) values ($1, $2, $3, $4)", [
      theme,
      utilisateur,
      jour(recul),
      `${jour(recul)}T00:00:00Z`,
    ]);

  it("compte par jour, compare à la période précédente et classe les thèmes, sans l'activité des admins", async () => {
    await vue(afi, THEMES.manioc, 0);
    await vue(afi, THEMES.phishing, 6); // premier jour de la période
    await vue(null, THEMES.phishing, 3); // compte supprimé (RG-15)
    await vue(afi, THEMES.phishing, 7); // dernier jour de la période précédente
    await vue(afi, THEMES.phishing, 13); // premier jour de la période précédente
    await vue(afi, THEMES.phishing, 14); // avant
    await vue(admin, THEMES.tontines, 0);
    await db.query(
      `insert into public.telechargements (utilisateur_id, document_id)
       select u, d.id from public.documents d, unnest(array[$1, $2]::uuid[]) u where d.theme_id = $3 and d.type = 'cahier_analyse'`,
      [afi, admin, THEMES.manioc],
    );
    await db.query("insert into public.favoris values ($1, $2)", [afi, THEMES.manioc]);
    await db.query("insert into public.signalements (theme_id, motif, statut) values ($1, 'erreur', 'ouvert'), ($1, 'erreur', 'traite')", [THEMES.manioc]);

    const stats = await lire(jour(6), "1 day");
    expect(stats).toMatchObject({ etudiants: 1, signalements_ouverts: 1, avant: { vues: 2, telechargements: 0, inscriptions: 0 } });
    expect(stats.serie.map(({ debut }) => debut)).toEqual([6, 5, 4, 3, 2, 1, 0].map(jour));
    expect(stats.serie.map(({ vues }) => vues)).toEqual([1, 0, 0, 1, 0, 0, 1]);
    expect(stats.serie.at(-1)).toMatchObject({ telechargements: 1, inscriptions: 1 });
    expect(stats.themes).toMatchObject([
      { id: THEMES.manioc, vues: 1, telechargements: 1, favoris: 1 },
      { id: THEMES.phishing, vues: 2, telechargements: 0, favoris: 0 },
    ]);
  });

  it("regroupe par semaine et par mois", async () => {
    await vue(afi, THEMES.manioc, 0);
    const semaines = await lire(jour(90), "7 days");
    expect(semaines.serie).toHaveLength(13);
    expect(semaines.serie.at(-1)).toMatchObject({ debut: jour(6), vues: 1 });
    const mois = `${new Date().getUTCFullYear() - 1}-${String(new Date().getUTCMonth() + 1).padStart(2, "0")}-01`;
    expect((await lire(mois, "1 month")).serie).toHaveLength(13);
  });
});

it("réserve le suivi aux admins (RG-16)", async () => {
  for (const appel of ["lister_utilisateurs()", `changer_statut_compte('${afi}', 'actif')`, "statistiques(current_date, '1 day')"]) {
    await expect(rpc(afi, appel)).rejects.toThrow(/ACCES_REFUSE/);
    await expect(rpc(null, appel)).rejects.toThrow(/permission denied/);
  }
});
