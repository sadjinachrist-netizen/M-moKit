"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { utilisateurCourant } from "@/lib/auth/utilisateur";
import { createClient } from "@/lib/supabase/server";
import { valider, type EtatFormulaire } from "@/lib/validation/compte";
import { schemaSignalement } from "@/lib/validation/espace";

const identifiant = z.uuid();
const DEJA_PRESENT = "23505";

/** CU-11 : ajoute ou retire un favori. RLS limite l'écriture à ses propres favoris, sur des thèmes publiés (RG-12). */
export async function definirFavori(idTheme: string, ajouter: boolean): Promise<{ erreur?: string }> {
  const { id } = await utilisateurCourant();
  const theme = identifiant.parse(idTheme);
  const favoris = (await createClient()).from("favoris");
  const { error } = ajouter
    ? await favoris.insert({ utilisateur_id: id, theme_id: theme })
    : await favoris.delete().eq("utilisateur_id", id).eq("theme_id", theme);
  if (error && error.code !== DEJA_PRESENT) {
    console.error("Favori non enregistré :", error.message);
    return { erreur: "Ton favori n’a pas pu être enregistré. Réessaie." };
  }
  refresh();
  return {};
}

/** CU-13 : signale un problème sur une fiche. Le statut « ouvert » est posé par la base (RG-18). */
export async function signaler(idTheme: string, _etat: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const saisie = valider(schemaSignalement, formulaire);
  if (!saisie.ok) return saisie.etat;

  const { id } = await utilisateurCourant();
  const { error } = await (await createClient())
    .from("signalements")
    .insert({ ...saisie.donnees, theme_id: identifiant.parse(idTheme), utilisateur_id: id });
  if (error) {
    console.error("Signalement non enregistré :", error.message);
    return { message: "Ton signalement n’a pas pu être envoyé. Réessaie.", valeurs: saisie.valeurs };
  }
  return { succes: "Merci, ton signalement est envoyé. Nous allons vérifier la fiche." };
}
