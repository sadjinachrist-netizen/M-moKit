"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";

import { utilisateurCourant } from "@/lib/auth/utilisateur";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { schemaProfil, valider, type EtatFormulaire } from "@/lib/validation/compte";

/** CU-05 : modification du profil. RLS et les droits par colonne limitent l'écriture à ses propres informations. */
export async function enregistrerProfil(_etat: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const saisie = valider(schemaProfil, formulaire);
  if (!saisie.ok) return saisie.etat;

  const { id } = await utilisateurCourant();
  const supabase = await createClient();
  const { error } = await supabase.from("profils").update(saisie.donnees).eq("id", id);
  if (error) {
    console.error("Mise à jour du profil impossible :", error.message);
    return { message: "Ton profil n'a pas pu être enregistré. Réessaie.", valeurs: saisie.valeurs };
  }
  refresh();
  return { succes: "Profil enregistré.", valeurs: { ...saisie.valeurs, etablissement: saisie.donnees.etablissement ?? "" } };
}

/** RG-15 : suppression du compte. Le profil et les favoris disparaissent, les téléchargements deviennent anonymes. */
export async function supprimerCompte(_etat: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const { id, role } = await utilisateurCourant();
  // Le compte admin est partagé avec d'autres services : il ne se supprime pas depuis MémoKit.
  if (role === "admin") return { message: "Un compte administrateur ne peut pas être supprimé ici." };
  if (formulaire.get("confirmation")?.toString().trim().toUpperCase() !== "SUPPRIMER") {
    return { erreurs: { confirmation: "Écris SUPPRIMER pour confirmer." } };
  }

  const { error } = await createServiceClient().auth.admin.deleteUser(id);
  if (error) {
    console.error("Suppression du compte impossible :", error.message);
    return { message: "Ton compte n'a pas pu être supprimé. Réessaie." };
  }
  await (await createClient()).auth.signOut({ scope: "local" });
  redirect("/connexion?info=supprime");
}
