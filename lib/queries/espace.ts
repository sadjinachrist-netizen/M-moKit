import type { SupabaseClient } from "@supabase/supabase-js";

import { debutDuJour } from "@/lib/telechargement/regles";

import { lireCartes, type ThemeCarte } from "./catalogue";

/*
 * Espace personnel. Les politiques RLS laissent un admin lire les lignes de tous les étudiants :
 * chaque lecture filtre donc aussi sur l'utilisateur.
 */

export type Telechargement = { id: string; titre: string; theme: { titre: string; slug: string }; date: string };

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

/** Favoris affichables : un thème dépublié est masqué, et revient s'il est republié. */
export async function lireFavoris(supabase: SupabaseClient, utilisateur: string): Promise<ThemeCarte[]> {
  const ids = await lireIdsFavoris(supabase, utilisateur);
  if (!ids.length) return [];
  const themes = await lireCartes(supabase, ids);
  return themes.toSorted((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}

export async function lireCompteurs(supabase: SupabaseClient, utilisateur: string) {
  const compter = () =>
    supabase.from("telechargements").select("id", { count: "exact", head: true }).eq("utilisateur_id", utilisateur);
  const [total, aujourdhui] = await Promise.all([compter(), compter().gte("telecharge_le", debutDuJour(new Date()))]);
  const erreur = total.error ?? aujourdhui.error;
  if (erreur) throw new Error(`Lecture des compteurs impossible : ${erreur.message}`);
  return { total: total.count ?? 0, aujourdhui: aujourdhui.count ?? 0 };
}

/** Derniers documents téléchargés, sans doublon et encore publiés. */
export async function lireDerniersTelechargements(
  supabase: SupabaseClient,
  utilisateur: string,
  nombre: number,
): Promise<Telechargement[]> {
  const { data, error } = await supabase
    .from("telechargements")
    .select("telecharge_le, document:documents(id, titre, theme:themes(titre, slug))")
    .eq("utilisateur_id", utilisateur)
    .order("telecharge_le", { ascending: false })
    .limit(50);
  if (error) throw new Error(`Lecture des téléchargements impossible : ${error.message}`);

  const lignes = data as unknown as { telecharge_le: string; document: Omit<Telechargement, "date"> | null }[];
  const parDocument = new Map<string, Telechargement>();
  for (const { telecharge_le, document } of lignes) {
    if (document?.theme && !parDocument.has(document.id)) parDocument.set(document.id, { ...document, date: telecharge_le });
  }
  return [...parDocument.values()].slice(0, nombre);
}
