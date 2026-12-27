import type { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { commeUtilisateur, construireBase, creerAdmin, creerBase, creerUtilisateur, THEMES } from "./base";

let db: PGlite;

beforeEach(async () => {
  db = await creerBase();
});

afterEach(async () => {
  await db.close();
});

/** Crée un thème en brouillon avec `nbApproches` approches et `nbDocuments` documents. */
async function creerBrouillon(nbApproches: number, nbDocuments: number) {
  const { rows } = await db.query<{ id: string }>(
    `insert into public.themes (domaine_id, titre, slug, resume, contexte, problematique, objectifs, niveau, duree_mois)
     values ((select id from public.domaines where slug = 'reseaux'), 'Supervision du réseau d''un campus', 'supervision-reseau-campus',
             'Résumé', 'Contexte', 'Problématique', 'Objectifs', 'intermediaire', 4)
     returning id`,
  );
  const id = rows[0].id;
  for (let i = 1; i <= nbApproches; i++) {
    await db.query("insert into public.approches (theme_id, ordre, titre) values ($1, $2, $3)", [id, i, `Approche ${i}`]);
  }
  const types = ["cahier_des_charges", "cahier_analyse", "cahier_conception", "document_strategique"];
  for (let i = 0; i < nbDocuments; i++) {
    await db.query("insert into public.documents (theme_id, type, titre, chemin, taille_ko) values ($1, $2, 'Doc', $3, 100)", [
      id,
      types[i],
      `themes/${id}/${types[i]}.pdf`,
    ]);
  }
  return id;
}

describe("Schéma et données de démonstration", () => {
  it("applique les migrations et le jeu de démonstration", async () => {
    const { rows } = await db.query<{ domaines: number; publies: number; approches: number }>(
      `select (select count(*) from public.domaines)::int as domaines,
              (select count(*) from public.themes where statut = 'publie')::int as publies,
              (select count(*) from public.approches)::int as approches`,
    );
    expect(rows[0]).toEqual({ domaines: 6, publies: 3, approches: 7 });
  });

  it("trouve un thème par recherche plein texte, même sans accents", async () => {
    const recherche = (texte: string) =>
      db.query<{ slug: string }>(
        "select slug from public.themes where recherche @@ websearch_to_tsquery('french', public.f_unaccent($1))",
        [texte],
      );
    expect((await recherche("maladies manioc")).rows.map((r) => r.slug)).toEqual(["detection-maladies-manioc-vision-ia"]);
    expect((await recherche("hameconnage")).rows.map((r) => r.slug)).toEqual(["plateforme-sensibilisation-phishing"]);
  });
});

describe("Comptes", () => {
  it("crée le profil à l'inscription, y compris depuis Google (RG-04)", async () => {
    const id = await creerUtilisateur(db, "afi@exemple.tg", { meta: { full_name: "Afi Koffi" } });
    const { rows } = await db.query("select prenom, nom, role, statut from public.profils where id = $1", [id]);
    expect(rows[0]).toEqual({ prenom: "Afi", nom: "Koffi", role: "etudiant", statut: "actif" });
  });

  it("donne aussi un profil étudiant aux comptes créés avant les migrations", async () => {
    const base = await construireBase("insert into auth.users (email, email_confirmed_at) values ('ancien@exemple.tg', now())");
    const { rows } = await base.query(
      "select p.role, p.statut from public.profils p join auth.users u on u.id = p.id where u.email = 'ancien@exemple.tg'",
    );
    await base.close();
    expect(rows).toEqual([{ role: "etudiant", statut: "actif" }]);
  });

  it("ne laisse personne appeler creer_profil() depuis l'API", async () => {
    const { rows } = await db.query<{ visiteur: boolean; etudiant: boolean }>(
      `select has_function_privilege('anon', 'public.creer_profil()', 'execute') as visiteur,
              has_function_privilege('authenticated', 'public.creer_profil()', 'execute') as etudiant`,
    );
    expect(rows[0]).toEqual({ visiteur: false, etudiant: false });
  });

  it("refuse une deuxième inscription avec la même adresse (RG-02)", async () => {
    await creerUtilisateur(db, "afi@exemple.tg");
    await expect(creerUtilisateur(db, "afi@exemple.tg")).rejects.toThrow(/duplicate key/);
  });

  it("laisse un étudiant modifier son nom mais pas son rôle (T-11, RG-16)", async () => {
    const id = await creerUtilisateur(db, "komi@exemple.tg");
    await commeUtilisateur(db, id, "authenticated", (tx) =>
      tx.query("update public.profils set ville = 'Kara' where id = $1", [id]),
    );
    await expect(
      commeUtilisateur(db, id, "authenticated", (tx) =>
        tx.query("update public.profils set role = 'admin' where id = $1", [id]),
      ),
    ).rejects.toThrow(/permission denied/);
    const { rows } = await db.query("select role, ville from public.profils where id = $1", [id]);
    expect(rows[0]).toEqual({ role: "etudiant", ville: "Kara" });
  });
});

describe("Accès au catalogue (RLS)", () => {
  it("montre les thèmes publiés à un étudiant vérifié, jamais un brouillon (T-05, RG-06)", async () => {
    await creerBrouillon(1, 0);
    const id = await creerUtilisateur(db, "afi@exemple.tg");
    const slugs = await commeUtilisateur(db, id, "authenticated", async (tx) => {
      const { rows } = await tx.query<{ slug: string }>("select slug from public.themes order by slug");
      return rows.map((r) => r.slug);
    });
    expect(slugs).toHaveLength(3);
    expect(slugs).not.toContain("supervision-reseau-campus");
  });

  it("ne montre aucun thème tant que l'e-mail n'est pas vérifié (RG-03)", async () => {
    const id = await creerUtilisateur(db, "afi@exemple.tg", { verifie: false });
    const nb = await commeUtilisateur(db, id, "authenticated", async (tx) =>
      (await tx.query("select 1 from public.themes")).rows.length,
    );
    expect(nb).toBe(0);
  });

  it("ne montre plus rien à un compte suspendu (RG-14)", async () => {
    const id = await creerUtilisateur(db, "afi@exemple.tg");
    await db.query("update public.profils set statut = 'suspendu' where id = $1", [id]);
    const nb = await commeUtilisateur(db, id, "authenticated", async (tx) =>
      (await tx.query("select 1 from public.vue_catalogue")).rows.length,
    );
    expect(nb).toBe(0);
  });

  it("montre les domaines à un visiteur, mais aucun thème", async () => {
    const lire = (table: string) =>
      commeUtilisateur(db, null, "anon", async (tx) => (await tx.query(`select 1 from public.${table}`)).rows.length);
    expect(await lire("domaines")).toBe(6);
    await expect(lire("themes")).rejects.toThrow(/permission denied/);
    await expect(lire("vue_catalogue")).rejects.toThrow(/permission denied/);
  });

  it("compte les favoris de tous les étudiants dans le catalogue, mais chacun ne voit que les siens (RG-12)", async () => {
    const afi = await creerUtilisateur(db, "afi@exemple.tg");
    const komi = await creerUtilisateur(db, "komi@exemple.tg");
    for (const id of [afi, komi]) {
      await commeUtilisateur(db, id, "authenticated", (tx) =>
        tx.query("insert into public.favoris (utilisateur_id, theme_id) values ($1, $2)", [id, THEMES.manioc]),
      );
    }
    const vu = await commeUtilisateur(db, afi, "authenticated", async (tx) => ({
      compteur: (await tx.query<{ nb: number }>("select nb_favoris::int as nb from public.vue_catalogue where id = $1", [THEMES.manioc])).rows[0].nb,
      mesFavoris: (await tx.query("select 1 from public.favoris")).rows.length,
    }));
    expect(vu).toEqual({ compteur: 2, mesFavoris: 1 });
  });

  it("empêche d'ajouter un favori au nom d'un autre étudiant", async () => {
    const afi = await creerUtilisateur(db, "afi@exemple.tg");
    const komi = await creerUtilisateur(db, "komi@exemple.tg");
    await expect(
      commeUtilisateur(db, afi, "authenticated", (tx) =>
        tx.query("insert into public.favoris (utilisateur_id, theme_id) values ($1, $2)", [komi, THEMES.manioc]),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("cache les tentatives de connexion à tous les clients (RG-17)", async () => {
    await db.query("insert into public.tentatives_connexion (email, reussie) values ('afi@exemple.tg', false)");
    const id = await creerUtilisateur(db, "afi@exemple.tg");
    await expect(
      commeUtilisateur(db, id, "authenticated", (tx) => tx.query("select 1 from public.tentatives_connexion")),
    ).rejects.toThrow(/permission denied/);
  });

  it("laisse l'admin modifier le contenu, mais pas un étudiant", async () => {
    const admin = await creerAdmin(db);
    const etudiant = await creerUtilisateur(db, "afi@exemple.tg");
    const renommer = (uid: string) =>
      commeUtilisateur(db, uid, "authenticated", async (tx) =>
        (await tx.query("update public.domaines set description = 'Modifié' where slug = 'reseaux' returning id")).rows.length,
      );
    expect(await renommer(admin)).toBe(1);
    expect(await renommer(etudiant)).toBe(0);
  });

  it("ne révèle pas à un étudiant ce qui manque à un brouillon", async () => {
    const etudiant = await creerUtilisateur(db, "afi@exemple.tg");
    const theme = await creerBrouillon(1, 0);
    const manques = await commeUtilisateur(db, etudiant, "authenticated", async (tx) =>
      (await tx.query<{ m: string[] | null }>("select public.manques_publication($1) as m", [theme])).rows[0]?.m ?? null,
    );
    expect(manques).toBeNull();
  });
});

describe("Publication et cycle de vie des thèmes (RG-05)", () => {
  it("renvoie la liste des manques au lieu de publier une fiche incomplète (T-06)", async () => {
    const admin = await creerAdmin(db);
    const theme = await creerBrouillon(1, 0);
    const manques = await commeUtilisateur(db, admin, "authenticated", async (tx) =>
      (await tx.query<{ m: string[] }>("select public.publier_theme($1) as m", [theme])).rows[0].m,
    );
    expect(manques).toEqual(["au moins 2 approches", "au moins 1 document"]);
  });

  it("refuse aussi une publication forcée par une requête directe", async () => {
    const admin = await creerAdmin(db);
    const theme = await creerBrouillon(1, 1);
    await expect(
      commeUtilisateur(db, admin, "authenticated", (tx) =>
        tx.query("update public.themes set statut = 'publie' where id = $1", [theme]),
      ),
    ).rejects.toThrow(/THEME_INCOMPLET/);
  });

  it("publie une fiche complète et date la publication", async () => {
    const admin = await creerAdmin(db);
    const theme = await creerBrouillon(2, 1);
    const manques = await commeUtilisateur(db, admin, "authenticated", async (tx) =>
      (await tx.query<{ m: string[] }>("select public.publier_theme($1) as m", [theme])).rows[0].m,
    );
    expect(manques).toEqual([]);
    const { rows } = await db.query<{ statut: string; date: boolean }>(
      "select statut, publie_le is not null as date from public.themes where id = $1",
      [theme],
    );
    expect(rows[0]).toEqual({ statut: "publie", date: true });
  });

  it("interdit la publication à un étudiant", async () => {
    const id = await creerUtilisateur(db, "afi@exemple.tg");
    const theme = await creerBrouillon(2, 1);
    await expect(
      commeUtilisateur(db, id, "authenticated", (tx) => tx.query("select public.publier_theme($1)", [theme])),
    ).rejects.toThrow(/ACCES_REFUSE/);
  });

  it("exige de dépublier un thème avant de le supprimer", async () => {
    await expect(db.query("delete from public.themes where id = $1", [THEMES.tontines])).rejects.toThrow(/THEME_PUBLIE/);
    await db.query("update public.themes set statut = 'depublie' where id = $1", [THEMES.tontines]);
    await db.query("delete from public.themes where id = $1", [THEMES.tontines]);
    const { rows } = await db.query("select 1 from public.themes where id = $1", [THEMES.tontines]);
    expect(rows).toHaveLength(0);
  });

  it("refuse de supprimer un domaine qui contient des thèmes (T-12, RG-13)", async () => {
    await expect(db.query("delete from public.domaines where slug = 'cybersecurite'")).rejects.toThrow(/foreign key/);
  });
});

describe("Documents et téléchargements", () => {
  it("refuse un PDF de plus de 5 Mo et un deuxième document du même type (RG-10, RG-11)", async () => {
    await expect(
      db.query(
        "insert into public.documents (theme_id, type, titre, chemin, taille_ko) values ($1, 'cahier_analyse', 'Gros', 'x.pdf', 7000)",
        [THEMES.tontines],
      ),
    ).rejects.toThrow(/check constraint/);
    await expect(
      db.query(
        "insert into public.documents (theme_id, type, titre, chemin, taille_ko) values ($1, 'cahier_des_charges', 'Doublon', 'y.pdf', 100)",
        [THEMES.tontines],
      ),
    ).rejects.toThrow(/duplicate key/);
  });

  it("bloque le 21e téléchargement de la journée (T-07, RG-08)", async () => {
    const id = await creerUtilisateur(db, "afi@exemple.tg");
    const { rows } = await db.query<{ id: string }>("select id from public.documents where theme_id = $1 limit 1", [THEMES.manioc]);
    const telecharger = () =>
      commeUtilisateur(db, null, "service_role", (tx) =>
        tx.query<{ chemin: string }>("select public.enregistrer_telechargement($1, $2, 20) as chemin", [id, rows[0].id]),
      );
    for (let i = 0; i < 20; i++) {
      const resultat = await telecharger();
      expect(resultat.rows[0].chemin).toMatch(/^themes\//);
    }
    await expect(telecharger()).rejects.toThrow(/QUOTA_ATTEINT/);
    const { rows: compte } = await db.query<{ nb: number }>("select count(*)::int as nb from public.telechargements");
    expect(compte[0].nb).toBe(20);
  });

  it("réserve l'enregistrement des téléchargements au serveur", async () => {
    const id = await creerUtilisateur(db, "afi@exemple.tg");
    const { rows } = await db.query<{ id: string }>("select id from public.documents limit 1");
    await expect(
      commeUtilisateur(db, id, "authenticated", (tx) =>
        tx.query("select public.enregistrer_telechargement($1, $2, 20)", [id, rows[0].id]),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it("refuse un document dont le thème n'est pas publié", async () => {
    const id = await creerUtilisateur(db, "afi@exemple.tg");
    const theme = await creerBrouillon(2, 1);
    const { rows } = await db.query<{ id: string }>("select id from public.documents where theme_id = $1", [theme]);
    await expect(
      commeUtilisateur(db, null, "service_role", (tx) =>
        tx.query("select public.enregistrer_telechargement($1, $2, 20)", [id, rows[0].id]),
      ),
    ).rejects.toThrow(/DOCUMENT_INDISPONIBLE/);
  });
});

describe("Signalements (RG-18)", () => {
  const signaler = (acteur: string, auteur: string, statut: string) =>
    commeUtilisateur(db, acteur, "authenticated", (tx) =>
      tx.query("insert into public.signalements (theme_id, utilisateur_id, motif, statut) values ($1, $2, 'erreur', $3)", [
        THEMES.manioc,
        auteur,
        statut,
      ]),
    );

  it("n'accepte qu'un signalement ouvert, à son propre nom, visible de son auteur et de l'admin", async () => {
    const afi = await creerUtilisateur(db, "afi@exemple.tg");
    const komi = await creerUtilisateur(db, "komi@exemple.tg");
    const admin = await creerAdmin(db);
    await signaler(afi, afi, "ouvert");
    await expect(signaler(afi, komi, "ouvert")).rejects.toThrow(/row-level security/);
    await expect(signaler(afi, afi, "traite")).rejects.toThrow(/row-level security/);
    const vus = (id: string) =>
      commeUtilisateur(db, id, "authenticated", async (tx) => (await tx.query("select 1 from public.signalements")).rows.length);
    expect([await vus(afi), await vus(komi), await vus(admin)]).toEqual([1, 0, 1]);
  });
});

describe("Back-office : enregistrement d'une fiche (CU-15)", () => {
  const approche = (titre: string, technologies: string[] = []) => ({ titre, description: "D", technologies, livrables: "L", points_forts: "P" });
  const fiche = (surcharge: Record<string, unknown> = {}) => ({
    titre: "Œuvres & Réseaux : l'été à Lomé",
    domaine_id: 4,
    niveau: null,
    duree_mois: null,
    tags: ["Mobile", "nouveau tag"],
    resume: " ",
    contexte: "",
    problematique: "",
    objectifs: "",
    prerequis: "",
    plan_type: "",
    pistes_extension: "",
    approches: [approche("Première", ["Zabbix", "SNMP, v3"]), approche("Deuxième")],
    ressources: [{ titre: "Doc", url: "https://exemple.tg", type: "documentation" }],
    ...surcharge,
  });
  const enregistrer = (acteur: string, id: string | null, contenu: object) =>
    commeUtilisateur(db, acteur, "authenticated", async (tx) =>
      (await tx.query<{ id: string }>("select public.enregistrer_theme($1, $2) as id", [id, JSON.stringify(contenu)])).rows[0].id,
    );
  const lire = async (id: string) =>
    (
      await db.query<Record<string, unknown>>(
        `select t.slug, t.statut, t.resume,
                (select array_agg(a.titre order by a.ordre) from public.approches a where a.theme_id = t.id) as approches,
                (select a.technologies from public.approches a where a.theme_id = t.id and a.ordre = 1) as technologies,
                (select count(*)::int from public.ressources r where r.theme_id = t.id) as ressources,
                (select array_agg(g.libelle order by g.libelle) from public.theme_tags tt join public.tags g on g.id = tt.tag_id where tt.theme_id = t.id) as tags
         from public.themes t where t.id = $1`,
        [id],
      )
    ).rows[0];

  it("crée un brouillon, puis remplace tout son contenu", async () => {
    const admin = await creerAdmin(db);
    const id = await enregistrer(admin, null, fiche());
    expect(await lire(id)).toEqual({
      slug: "oeuvres-reseaux-l-ete-a-lome",
      statut: "brouillon",
      resume: null,
      approches: ["Première", "Deuxième"],
      technologies: ["Zabbix", "SNMP, v3"],
      ressources: 1,
      tags: ["mobile", "nouveau tag"],
    });
    await enregistrer(admin, id, fiche({ titre: "Un tout autre titre", tags: ["mobile"], approches: [approche("Deuxième")], ressources: [] }));
    expect(await lire(id)).toMatchObject({ slug: "un-tout-autre-titre", approches: ["Deuxième"], ressources: 0, tags: ["mobile"] });
    const jumeau = await enregistrer(admin, null, fiche({ titre: "Un tout autre titre" }));
    expect((await lire(jumeau)).slug).toBe("un-tout-autre-titre-2");
  });

  it("refuse un étudiant et un thème inexistant", async () => {
    const afi = await creerUtilisateur(db, "afi@exemple.tg");
    const admin = await creerAdmin(db);
    await expect(enregistrer(afi, null, fiche())).rejects.toThrow(/ACCES_REFUSE/);
    await expect(enregistrer(afi, THEMES.manioc, fiche())).rejects.toThrow(/ACCES_REFUSE/);
    await expect(enregistrer(admin, "99999999-9999-4999-8999-999999999999", fiche())).rejects.toThrow(/THEME_INTROUVABLE/);
  });

  it("garde l'adresse et l'intégrité d'un thème publié (RG-05)", async () => {
    const admin = await creerAdmin(db);
    const complete = fiche({ niveau: "debutant", duree_mois: 3, resume: "R", contexte: "C", problematique: "P", objectifs: "O" });
    await enregistrer(admin, THEMES.manioc, complete);
    expect(await lire(THEMES.manioc)).toMatchObject({ slug: "detection-maladies-manioc-vision-ia", statut: "publie", approches: ["Première", "Deuxième"] });

    await expect(enregistrer(admin, THEMES.manioc, { ...complete, approches: [approche("Seule")] })).rejects.toThrow(/THEME_INCOMPLET/);
    await expect(enregistrer(admin, THEMES.manioc, { ...complete, contexte: " " })).rejects.toThrow(/THEME_INCOMPLET/);
    expect(await lire(THEMES.manioc)).toMatchObject({ approches: ["Première", "Deuxième"] }); // rien n'est à moitié enregistré

    const supprimer = (condition: string) =>
      commeUtilisateur(db, admin, "authenticated", (tx) => tx.query(`delete from public.documents where theme_id = $1 ${condition}`, [THEMES.manioc]));
    await supprimer("and type <> 'cahier_analyse'");
    await expect(supprimer("")).rejects.toThrow(/THEME_INCOMPLET/);
    await db.query("update public.themes set statut = 'depublie' where id = $1", [THEMES.manioc]);
    await supprimer("");
    await commeUtilisateur(db, admin, "authenticated", (tx) => tx.query("delete from public.themes where id = $1", [THEMES.manioc]));
  });
});
