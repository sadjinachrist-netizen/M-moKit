import type { SupabaseClient } from "@supabase/supabase-js";

import { DUREES, normaliser, requetePleinTexte, type Filtres, type Niveau } from "@/lib/catalogue/filtres";

/*
 * Lectures du catalogue. Elles passent par le client de l'utilisateur : les politiques RLS décident
 * de ce qui est visible (thèmes publiés, compte actif), jamais le code ci-dessous.
 */

export const THEMES_PAR_PAGE = 12;

export type ThemeCarte = {
  id: string;
  slug: string;
  titre: string;
  resume: string;
  niveau: Niveau;
  duree_mois: number;
  domaine_nom: string;
  domaine_slug: string;
  nb_favoris: number;
};

export type DomaineCompte = { nom: string; slug: string; nb: number };

const COLONNES_CARTE = "id, slug, titre, resume, niveau, duree_mois, domaine_nom, domaine_slug, nb_favoris";

const echec = (quoi: string, erreur: { message: string }) => new Error(`${quoi} : ${erreur.message}`);

/** Thèmes trouvés par leurs mots-clés (technologies des approches, tags), absents de l'index plein texte. */
async function themesParMotCle(supabase: SupabaseClient, { q, techno }: Pick<Filtres, "q" | "techno">) {
  const [approches, etiquettes] = await Promise.all([
    supabase.from("approches").select("theme_id, technologies"),
    supabase.from("vue_catalogue").select("id, tags"),
  ]);
  if (approches.error) throw echec("Lecture des technologies impossible", approches.error);
  if (etiquettes.error) throw echec("Lecture des tags impossible", etiquettes.error);

  const technologies = approches.data.flatMap((a) =>
    (a.technologies as string[]).map((nom) => ({ theme: a.theme_id as string, nom: normaliser(nom) })),
  );
  const tags = etiquettes.data.flatMap((t) => (t.tags as string[]).map((nom) => ({ theme: t.id as string, nom: normaliser(nom) })));

  const garder = (mots: { theme: string; nom: string }[], test: (nom: string) => boolean) => [
    ...new Set(mots.filter(({ nom }) => test(nom)).map(({ theme }) => theme)),
  ];
  const cherche = normaliser(q);
  return {
    // Début de mot seulement : « ia » ne doit pas trouver « multimedia ».
    pourRecherche: cherche ? garder([...technologies, ...tags], (nom) => ` ${nom}`.includes(` ${cherche}`)) : [],
    pourTechno: garder(technologies, (nom) => nom.includes(normaliser(techno))),
  };
}

export async function lireCatalogue(
  supabase: SupabaseClient,
  filtres: Filtres,
): Promise<{ themes: ThemeCarte[]; total: number; page: number }> {
  const { q, domaine, niveau, duree, techno, tri, page } = filtres;
  const pleinTexte = requetePleinTexte(q);
  const motsCles = pleinTexte || techno ? await themesParMotCle(supabase, filtres) : null;

  let requete = supabase.from("vue_catalogue").select(COLONNES_CARTE, { count: "exact" });
  if (domaine.length) requete = requete.in("domaine_slug", domaine);
  if (niveau.length) requete = requete.in("niveau", niveau);
  if (duree.length) {
    requete = requete.in("duree_mois", DUREES.filter((d) => duree.includes(d.valeur)).flatMap((d) => [...d.mois]));
  }
  if (techno) requete = requete.in("id", motsCles!.pourTechno);
  if (pleinTexte) {
    const parTexte = `recherche.fts(french)."${pleinTexte}"`;
    const ids = motsCles!.pourRecherche;
    requete = requete.or(ids.length ? `${parTexte},id.in.(${ids.join(",")})` : parTexte);
  }
  if (tri === "populaires") {
    requete = requete.order("nb_favoris", { ascending: false }).order("nb_telechargements", { ascending: false });
  }

  const debut = (page - 1) * THEMES_PAR_PAGE;
  const { data, count, error } = await requete
    .order("publie_le", { ascending: false })
    .order("id")
    .range(debut, debut + THEMES_PAR_PAGE - 1);

  // Page au-delà de la dernière (vieux lien, filtre ajouté) : on revient au début au lieu d'échouer.
  if (page > 1 && (error?.code === "PGRST103" || data?.length === 0)) return lireCatalogue(supabase, { ...filtres, page: 1 });
  if (error) throw echec("Lecture du catalogue impossible", error);
  return { themes: data as ThemeCarte[], total: count ?? 0, page };
}

/** Domaines dans l'ordre d'affichage, avec leur nombre de thèmes publiés. */
export async function lireDomaines(supabase: SupabaseClient): Promise<DomaineCompte[]> {
  const [domaines, themes] = await Promise.all([
    supabase.from("domaines").select("nom, slug").order("ordre"),
    supabase.from("vue_catalogue").select("domaine_slug"),
  ]);
  if (domaines.error) throw echec("Lecture des domaines impossible", domaines.error);
  if (themes.error) throw echec("Comptage des thèmes impossible", themes.error);
  return domaines.data.map(({ nom, slug }) => ({
    nom,
    slug,
    nb: themes.data.filter((t) => t.domaine_slug === slug).length,
  }));
}

/** Cartes des thèmes demandés, s'ils sont publiés. L'ordre n'est pas garanti. */
export async function lireCartes(supabase: SupabaseClient, ids: string[]): Promise<ThemeCarte[]> {
  const { data, error } = await supabase.from("vue_catalogue").select(COLONNES_CARTE).in("id", ids);
  if (error) throw echec("Lecture des thèmes impossible", error);
  return data as ThemeCarte[];
}

export async function lireNouveauxThemes(supabase: SupabaseClient, nombre: number): Promise<ThemeCarte[]> {
  const { data, error } = await supabase
    .from("vue_catalogue")
    .select(COLONNES_CARTE)
    .order("publie_le", { ascending: false })
    .order("id")
    .limit(nombre);
  if (error) throw echec("Lecture des nouveaux thèmes impossible", error);
  return data as ThemeCarte[];
}
