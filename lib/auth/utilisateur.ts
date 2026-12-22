import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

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

/**
 * L'utilisateur connecté, lu une seule fois par requête. À appeler sous un <Suspense>.
 * Le proxy a déjà filtré la route ; cette vérification, au plus près des données, est celle qui fait foi.
 */
export const utilisateurCourant = cache(async (): Promise<Utilisateur> => {
  await connection(); // la session se vérifie à l'heure de la requête, jamais au prérendu
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) redirect("/connexion");

  const { data: profil, error } = await supabase
    .from("profils")
    .select("id, prenom, nom, role, statut, etablissement, filiere, ville")
    .eq("id", data.claims.sub)
    .maybeSingle();
  if (error) throw new Error(`Lecture du profil impossible : ${error.message}`);
  if (!profil || profil.statut !== "actif") redirect("/connexion?erreur=suspendu");

  return {
    id: profil.id,
    email: data.claims.email ?? "",
    prenom: profil.prenom,
    nom: profil.nom,
    role: profil.role,
    etablissement: profil.etablissement,
    filiere: profil.filiere,
    ville: profil.ville,
  };
});
