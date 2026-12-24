import type { SupabaseClient } from "@supabase/supabase-js";

import type { ThemeCarte } from "./catalogue";

export type TypeDocument = "cahier_des_charges" | "cahier_analyse" | "cahier_conception" | "document_strategique";

export type Approche = {
  id: string;
  ordre: number;
  titre: string;
  description: string;
  technologies: string[];
  livrables: string;
  points_forts: string;
};
export type DocumentModele = { id: string; type: TypeDocument; titre: string; taille_ko: number };
export type Ressource = { id: string; titre: string; url: string; type: "article" | "documentation" | "dataset" | "tutoriel" };

export type FicheTheme = ThemeCarte & {
  tags: string[];
  contexte: string;
  problematique: string;
  objectifs: string;
  prerequis: string | null;
  plan_type: string | null;
  pistes_extension: string | null;
  approches: Approche[];
  documents: DocumentModele[];
  ressources: Ressource[];
};

const ORDRE_DOCUMENTS: TypeDocument[] = ["cahier_des_charges", "cahier_analyse", "cahier_conception", "document_strategique"];

/** Fiche complète d'un thème publié, ou null s'il n'existe pas ou n'est pas visible. */
export async function lireTheme(supabase: SupabaseClient, slug: string): Promise<FicheTheme | null> {
  const [carte, contenu] = await Promise.all([
    supabase
      .from("vue_catalogue")
      .select("id, slug, titre, resume, niveau, duree_mois, domaine_nom, domaine_slug, tags, nb_favoris")
      .eq("slug", slug)
      .maybeSingle(),
    supabase
      .from("themes")
      .select(
        `contexte, problematique, objectifs, prerequis, plan_type, pistes_extension,
         approches(id, ordre, titre, description, technologies, livrables, points_forts),
         documents(id, type, titre, taille_ko),
         ressources(id, titre, url, type)`,
      )
      .eq("slug", slug)
      .maybeSingle(),
  ]);
  const erreur = carte.error ?? contenu.error;
  if (erreur) throw new Error(`Lecture du thème impossible : ${erreur.message}`);
  // La vue ne contient que les thèmes publiés : un brouillon reste introuvable ici, même pour un admin.
  if (!carte.data || !contenu.data) return null;

  const fiche = { ...contenu.data, ...carte.data } as unknown as FicheTheme;
  return {
    ...fiche,
    approches: fiche.approches.toSorted((a, b) => a.ordre - b.ordre),
    documents: fiche.documents.toSorted((a, b) => ORDRE_DOCUMENTS.indexOf(a.type) - ORDRE_DOCUMENTS.indexOf(b.type)),
  };
}
