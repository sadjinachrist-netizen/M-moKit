import type { SupabaseClient } from "@supabase/supabase-js";

/** RG-17 : après 5 échecs de suite en 15 minutes, la connexion à ce compte est bloquée. */
export const ECHECS_MAX = 5;
export const FENETRE_MINUTES = 15;

/** Les 5 dernières tentatives récentes sont-elles toutes des échecs ? Une connexion réussie remet donc le compteur à zéro. */
export async function estBloque(service: SupabaseClient, email: string, maintenant = Date.now()) {
  const { data, error } = await service
    .from("tentatives_connexion")
    .select("reussie")
    .eq("email", email)
    .gte("tentee_le", new Date(maintenant - FENETRE_MINUTES * 60_000).toISOString())
    .order("tentee_le", { ascending: false })
    .limit(ECHECS_MAX);
  if (error) {
    // Le compteur est indisponible : on laisse Supabase Auth décider, il a ses propres limites par adresse IP.
    console.error("Lecture des tentatives de connexion impossible :", error.message);
    return false;
  }
  return data.length === ECHECS_MAX && data.every((t) => !t.reussie);
}

export async function noterTentative(service: SupabaseClient, email: string, reussie: boolean) {
  const { error } = await service.from("tentatives_connexion").insert({ email, reussie });
  if (error) console.error("Enregistrement de la tentative impossible :", error.message);
}
