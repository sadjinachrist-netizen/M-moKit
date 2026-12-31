import type { SupabaseClient } from "@supabase/supabase-js";

import { debutDuJour } from "@/lib/telechargement/regles";

import type { ThemeCarte } from "./catalogue";

/*
 * Espace personnel. Les politiques RLS laissent un admin lire les lignes de tous les étudiants :
 * chaque lecture filtre donc aussi sur l'utilisateur.
 */

export type Telechargement = { id: string; titre: string; theme: { titre: string; slug: string; domaine: { slug: string } }; date: string };

/** Identifiants des thèmes en favori, du plus récent au plus ancien. */
export async function lireIdsFavoris(supabase: SupabaseClient, utilisateur: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("favoris")
    .select("theme_id")
    .eq("utilisateur_id", utilisateur)
    .order("ajoute_le", { ascending: false });
  if (error) throw new Error(`Lecture des favoris impossible : ${error.message}`);
  return data.map(({ theme_id }) => theme_id as string);
}

/** Les favoris affichables, le plus récent d'abord : un thème dépublié est masqué, et revient s'il est republié. */
export const choisirFavoris = (themes: ThemeCarte[], favoris: string[]) =>
  favoris.flatMap((id) => themes.find((theme) => theme.id === id) ?? []);

export async function compterTelechargementsDuJour(supabase: SupabaseClient, utilisateur: string) {
  const { count, error } = await supabase
    .from("telechargements")
    .select("id", { count: "exact", head: true })
    .eq("utilisateur_id", utilisateur)
    .gte("telecharge_le", debutDuJour(new Date()));
  if (error) throw new Error(`Comptage des téléchargements impossible : ${error.message}`);
  return count ?? 0;
}

/** Documents téléchargés, le plus récent d'abord, sans doublon et encore publiés. `lignes` borne l'historique relu. */
export async function lireTelechargements(supabase: SupabaseClient, utilisateur: string, lignes = 1000): Promise<Telechargement[]> {
  const { data, error } = await supabase
    .from("telechargements")
    .select("telecharge_le, document:documents(id, titre, theme:themes(titre, slug, domaine:domaines(slug)))")
    .eq("utilisateur_id", utilisateur)
    .order("telecharge_le", { ascending: false })
    .limit(lignes);
  if (error) throw new Error(`Lecture des téléchargements impossible : ${error.message}`);

  const historique = data as unknown as { telecharge_le: string; document: Omit<Telechargement, "date"> | null }[];
  const parDocument = new Map<string, Telechargement>();
  for (const { telecharge_le, document } of historique) {
    if (document?.theme && !parDocument.has(document.id)) parDocument.set(document.id, { ...document, date: telecharge_le });
  }
  return [...parDocument.values()];
}
