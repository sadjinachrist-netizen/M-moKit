import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

import { ACCUEIL_CONNECTE } from "./chemins";

export type Utilisateur = {
  id: string;
  email: string;
  prenom: string;
  nom: string;
  role: "etudiant" | "admin";
  etablissement: string | null;
  filiere: string | null;
  ville: string | null;
};

/** Le jeton de session, vérifié sur place avec la clé publique de Supabase : aucun aller-retour jusqu'à la base. */
const session = cache(async () => {
  await connection(); // la session se vérifie à l'heure de la requête, jamais au prérendu
  const { data } = await (await createClient()).auth.getClaims();
  if (!data) redirect("/connexion");
  return data.claims;
});

/**
 * Identifiant de l'utilisateur connecté, disponible tout de suite : les lectures d'une page partent en même temps que
 * celle du profil, au lieu de l'attendre. Ne dit pas si le compte est actif : RLS ne donne rien à un compte suspendu, et
 * la page doit attendre aussi `utilisateurCourant`, qui le renvoie à la connexion.
 */
export const idCourant = async () => (await session()).sub;

/**
 * L'utilisateur connecté, lu une seule fois par requête. À appeler sous un <Suspense>.
 * Cette vérification, au plus près des données, est celle qui fait foi.
 */
export const utilisateurCourant = cache(async (): Promise<Utilisateur> => {
  const claims = await session();
  const { data: profil, error } = await (await createClient())
    .from("profils")
    .select("id, prenom, nom, role, statut, etablissement, filiere, ville")
    .eq("id", claims.sub)
    .maybeSingle();
  if (error) throw new Error(`Lecture du profil impossible : ${error.message}`);
  if (!profil || profil.statut !== "actif") redirect("/connexion?erreur=suspendu");

  return {
    id: profil.id,
    email: claims.email ?? "",
    prenom: profil.prenom,
    nom: profil.nom,
    role: profil.role,
    etablissement: profil.etablissement,
    filiere: profil.filiere,
    ville: profil.ville,
  };
});

/** RG-16 : l'admin connecté. Un étudiant est renvoyé vers son tableau de bord. */
export async function adminCourant() {
  const utilisateur = await utilisateurCourant();
  if (utilisateur.role !== "admin") redirect(ACCUEIL_CONNECTE);
  return utilisateur;
}
