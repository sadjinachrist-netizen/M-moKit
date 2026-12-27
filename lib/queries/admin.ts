import type { SupabaseClient } from "@supabase/supabase-js";

import type { TypeDocument } from "@/lib/catalogue/documents";
import type { FicheSaisie } from "@/lib/validation/theme";

/* Lectures du back-office, avec les droits de l'admin connecté : RLS lui ouvre les brouillons. */

export const STATUTS = [
  { valeur: "brouillon", libelle: "Brouillon", pluriel: "Brouillons" },
  { valeur: "publie", libelle: "Publié", pluriel: "Publiés" },
  { valeur: "depublie", libelle: "Dépublié", pluriel: "Dépubliés" },
] as const;
export type Statut = (typeof STATUTS)[number]["valeur"];

export type LigneTheme = {
  id: string;
  titre: string;
  statut: Statut;
  modifie_le: string;
  domaine: { nom: string };
  approches: { id: string }[];
  documents: { id: string }[];
};
export type DomaineAdmin = { id: number; nom: string; slug: string; description: string; ordre: number; nb: number };
export type DocumentAdmin = { type: TypeDocument; taille_ko: number; chemin: string };
export type ThemeAdmin = { id: string; slug: string; statut: Statut; fiche: FicheSaisie; documents: DocumentAdmin[] };

const echec = (quoi: string, erreur: { message: string }) => new Error(`${quoi} : ${erreur.message}`);

export async function lireThemesAdmin(supabase: SupabaseClient): Promise<LigneTheme[]> {
  const { data, error } = await supabase
    .from("themes")
    .select("id, titre, statut, modifie_le, domaine:domaines(nom), approches(id), documents(id)")
    .order("modifie_le", { ascending: false });
  if (error) throw echec("Lecture des thèmes impossible", error);
  return data as unknown as LigneTheme[];
}

/** Domaines avec leur nombre de thèmes, tous statuts confondus. */
export async function lireDomainesAdmin(supabase: SupabaseClient): Promise<DomaineAdmin[]> {
  const [domaines, themes] = await Promise.all([
    supabase.from("domaines").select("id, nom, slug, description, ordre").order("ordre").order("nom"),
    supabase.from("themes").select("domaine_id"),
  ]);
  if (domaines.error) throw echec("Lecture des domaines impossible", domaines.error);
  if (themes.error) throw echec("Comptage des thèmes impossible", themes.error);
  return domaines.data.map((d) => ({ ...d, nb: themes.data.filter((t) => t.domaine_id === d.id).length }));
}

export async function lireTags(supabase: SupabaseClient): Promise<string[]> {
  const { data, error } = await supabase.from("tags").select("libelle").order("libelle");
  if (error) throw echec("Lecture des tags impossible", error);
  return data.map(({ libelle }) => libelle as string);
}

type LigneBrute = Record<
  "titre" | "resume" | "contexte" | "problematique" | "objectifs" | "prerequis" | "plan_type" | "pistes_extension" | "niveau",
  string | null
> & {
  id: string;
  slug: string;
  statut: Statut;
  domaine_id: number;
  duree_mois: number | null;
  approches: (FicheSaisie["approches"][number] & { ordre: number })[];
  ressources: FicheSaisie["ressources"];
  documents: DocumentAdmin[];
  theme_tags: { tag: { libelle: string } }[];
};

export async function lireThemeAdmin(supabase: SupabaseClient, id: string): Promise<ThemeAdmin | null> {
  const { data, error } = await supabase
    .from("themes")
    .select(
      `id, slug, statut, titre, domaine_id, niveau, duree_mois, resume, contexte, problematique, objectifs, prerequis, plan_type, pistes_extension,
       approches(ordre, titre, description, technologies, livrables, points_forts), ressources(titre, url, type),
       documents(type, taille_ko, chemin), theme_tags(tag:tags(libelle))`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw echec("Lecture du thème impossible", error);
  if (!data) return null;
  const t = data as unknown as LigneBrute;
  return {
    id: t.id,
    slug: t.slug,
    statut: t.statut,
    documents: t.documents,
    fiche: {
      titre: t.titre ?? "",
      domaine_id: String(t.domaine_id),
      niveau: t.niveau ?? "",
      duree_mois: t.duree_mois === null ? "" : String(t.duree_mois),
      tags: t.theme_tags.map(({ tag }) => tag.libelle).toSorted((a, b) => a.localeCompare(b, "fr")),
      resume: t.resume ?? "",
      contexte: t.contexte ?? "",
      problematique: t.problematique ?? "",
      objectifs: t.objectifs ?? "",
      prerequis: t.prerequis ?? "",
      plan_type: t.plan_type ?? "",
      pistes_extension: t.pistes_extension ?? "",
      approches: t.approches
        .toSorted((a, b) => a.ordre - b.ordre)
        .map(({ titre, description, technologies, livrables, points_forts }) => ({
          titre,
          description,
          technologies,
          livrables,
          points_forts,
        })),
      ressources: t.ressources,
    },
  };
}

/** Chemins des PDF réellement stockés pour un thème : une fiche peut annoncer un fichier jamais envoyé. */
export async function lireFichiers(service: SupabaseClient, idTheme: string): Promise<string[]> {
  const dossier = `themes/${idTheme}`;
  const { data, error } = await service.storage.from("documents").list(dossier);
  if (error) throw echec("Lecture des fichiers impossible", error);
  return data.map(({ name }) => `${dossier}/${name}`);
}
