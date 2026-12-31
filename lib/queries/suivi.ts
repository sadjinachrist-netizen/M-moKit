import type { SupabaseClient } from "@supabase/supabase-js";

import type { MOTIFS } from "@/lib/validation/espace";
import { debutPeriode, type Periode } from "@/lib/statistiques";

/* Lectures du suivi (lot L7). La base vérifie elle-même le rôle de l'appelant. */

export const PAR_PAGE = 12;
const echec = (quoi: string, erreur: { message: string }) => new Error(`${quoi} : ${erreur.message}`);

/** Page demandée dans l'URL, ramenée entre 1 et la dernière. */
export function bornerPage(demandee: string | string[] | undefined, total: number) {
  const nbPages = Math.max(1, Math.ceil(total / PAR_PAGE));
  return { nbPages, page: Math.min(nbPages, Math.max(1, Math.trunc(Number(demandee)) || 1)) };
}

// ---------------------------------------------------------------- Utilisateurs (CU-17)

export const ETATS = [
  { valeur: "actif", libelle: "Actif", pluriel: "Actifs" },
  { valeur: "non_verifie", libelle: "E-mail non vérifié", pluriel: "Non vérifiés" },
  { valeur: "suspendu", libelle: "Suspendu", pluriel: "Suspendus" },
] as const;
export type Etat = (typeof ETATS)[number]["valeur"];

export type Compte = {
  id: string;
  prenom: string;
  nom: string;
  email: string;
  role: "etudiant" | "admin";
  etat: Etat;
  etablissement: string | null;
  filiere: string | null;
  ville: string | null;
  cree_le: string;
  nb_telechargements: number;
};

export async function lireUtilisateurs(supabase: SupabaseClient, recherche: string, etat: Etat | null, page: number) {
  const { data, error } = await supabase.rpc("lister_utilisateurs", {
    p_recherche: recherche,
    p_etat: etat,
    p_page: page,
    p_par_page: PAR_PAGE,
  });
  if (error) throw echec("Lecture des comptes impossible", error);
  return data as { etats: Partial<Record<Etat, number>>; lignes: Compte[] };
}

// ---------------------------------------------------------------- Signalements (CU-19)

export const CLASSEMENTS = [
  { valeur: "ouvert", libelle: "Ouvert", pluriel: "Ouverts" },
  { valeur: "traite", libelle: "Traité", pluriel: "Traités" },
  { valeur: "rejete", libelle: "Rejeté", pluriel: "Rejetés" },
] as const;
export type Classement = (typeof CLASSEMENTS)[number]["valeur"];

export type LigneSignalement = {
  id: string;
  motif: (typeof MOTIFS)[number]["valeur"];
  message: string;
  statut: Classement;
  cree_le: string;
  traite_le: string | null;
  theme: { id: string; titre: string };
  utilisateur: { prenom: string; nom: string } | null; // nul si le compte a été supprimé
};

export async function compterSignalements(supabase: SupabaseClient): Promise<Record<Classement, number>> {
  const comptes = await Promise.all(
    CLASSEMENTS.map(async ({ valeur }) => {
      const { count, error } = await supabase.from("signalements").select("id", { count: "exact", head: true }).eq("statut", valeur);
      if (error) throw echec("Comptage des signalements impossible", error);
      return [valeur, count ?? 0];
    }),
  );
  return Object.fromEntries(comptes);
}

/** Les ouverts par ordre d'arrivée, pour traiter d'abord le plus ancien ; les autres du plus récent au plus ancien. */
export async function lireSignalements(supabase: SupabaseClient, statut: Classement, page: number): Promise<LigneSignalement[]> {
  const { data, error } = await supabase
    .from("signalements")
    .select("id, motif, message, statut, cree_le, traite_le, theme:themes(id, titre), utilisateur:profils(prenom, nom)")
    .eq("statut", statut)
    .order(statut === "ouvert" ? "cree_le" : "traite_le", { ascending: statut === "ouvert" })
    .range((page - 1) * PAR_PAGE, page * PAR_PAGE - 1);
  if (error) throw echec("Lecture des signalements impossible", error);
  return data as unknown as LigneSignalement[];
}

// ---------------------------------------------------------------- Statistiques (CU-18)

export type Mesure = "inscriptions" | "vues" | "telechargements";
export type Statistiques = {
  etudiants: number;
  signalements_ouverts: number;
  avant: Record<Mesure, number>;
  serie: ({ debut: string } & Record<Mesure, number>)[];
  themes: { id: string; titre: string; domaine: string; vues: number; telechargements: number; favoris: number }[];
};

export async function lireStatistiques(supabase: SupabaseClient, periode: Periode, maintenant: Date) {
  const { data, error } = await supabase.rpc("statistiques", { p_debut: debutPeriode(periode, maintenant), p_pas: periode.pas });
  if (error) throw echec("Lecture des statistiques impossible", error);
  return data as Statistiques;
}
