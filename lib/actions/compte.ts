"use server";

import { redirect } from "next/navigation";

import { estBloque, FENETRE_MINUTES, noterTentative } from "@/lib/auth/blocage";
import { suiteSure } from "@/lib/auth/chemins";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import {
  schemaConnexion,
  schemaEmail,
  schemaInscription,
  schemaNouveauMotDePasse,
  valider,
  type EtatFormulaire,
} from "@/lib/validation/compte";

const ERREUR_GENERALE = "Un problème est survenu. Réessaie dans quelques minutes.";

const MESSAGES: Record<string, string> = {
  over_email_send_rate_limit: "Trop d'e-mails envoyés. Patiente quelques minutes avant de réessayer.",
  over_request_rate_limit: "Trop de demandes. Patiente quelques minutes avant de réessayer.",
  signup_disabled: "Les inscriptions ne sont pas encore ouvertes. Reviens bientôt !",
  email_provider_disabled: "Les inscriptions ne sont pas encore ouvertes. Reviens bientôt !",
  weak_password: "Ce mot de passe est trop facile à deviner. Choisis-en un autre.",
  same_password: "Choisis un mot de passe différent de l'actuel.",
};

function traduire(erreur: { code?: string; message: string }) {
  const message = MESSAGES[erreur.code ?? ""];
  if (!message) console.error("Erreur Supabase Auth :", erreur.code, erreur.message);
  return message ?? ERREUR_GENERALE;
}

const retour = (suite: string) =>
  `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?suite=${encodeURIComponent(suite)}`;

/** CU-01 : inscription par e-mail. Le compte ne s'ouvre qu'après le clic sur le lien reçu (RG-03). */
export async function inscrire(_etat: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const saisie = valider(schemaInscription, formulaire);
  if (!saisie.ok) return saisie.etat;
  const { email, motDePasse, prenom, nom } = saisie.donnees;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: motDePasse,
    options: { data: { prenom, nom }, emailRedirectTo: retour(suiteSure(null)) },
  });

  // RG-02 : pour une adresse déjà confirmée, Supabase répond sans erreur mais sans identité.
  if (error?.code === "user_already_exists" || (!error && data.user?.identities?.length === 0)) {
    return { message: "Un compte existe déjà avec cette adresse.", proposer: "connexion", valeurs: saisie.valeurs };
  }
  if (error) return { message: traduire(error), valeurs: saisie.valeurs };
  return { succes: email };
}

/** CU-02 : connexion par e-mail, avec blocage après 5 échecs (RG-17). */
export async function seConnecter(_etat: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const saisie = valider(schemaConnexion, formulaire);
  if (!saisie.ok) return saisie.etat;
  const { email, motDePasse } = saisie.donnees;
  const { valeurs } = saisie;

  const service = createServiceClient();
  if (await estBloque(service, email)) {
    return {
      message: `Trop d'essais. Réessaie dans ${FENETRE_MINUTES} minutes, ou réinitialise ton mot de passe.`,
      valeurs,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: motDePasse });

  if (error?.code === "invalid_credentials") {
    await noterTentative(service, email, false);
    return { message: "E-mail ou mot de passe incorrect.", valeurs };
  }
  if (error?.code === "email_not_confirmed") {
    return { message: "Confirme d'abord ton adresse avec le lien reçu par e-mail.", proposer: "renvoi", valeurs };
  }
  if (error) return { message: traduire(error), valeurs };

  await noterTentative(service, email, true);

  const { data: profil } = await supabase.from("profils").select("statut").eq("id", data.user.id).maybeSingle();
  if (profil?.statut === "suspendu") {
    await supabase.auth.signOut({ scope: "local" });
    return { message: "Ce compte est suspendu. Contacte l'équipe MémoKit.", valeurs };
  }

  redirect(suiteSure(formulaire.get("suite")?.toString()));
}

/** CU-03 : connexion avec Google. */
export async function continuerAvecGoogle(formulaire: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: retour(suiteSure(formulaire.get("suite")?.toString())) },
  });
  redirect(error ? "/connexion?erreur=google" : data.url);
}

/** Renvoie le lien de vérification. La réponse est la même que le compte existe ou non. */
export async function renvoyerLien(_etat: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const saisie = valider(schemaEmail, formulaire);
  if (!saisie.ok) return saisie.etat;

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: saisie.donnees.email,
    options: { emailRedirectTo: retour(suiteSure(null)) },
  });
  return error ? { message: traduire(error) } : { succes: "Lien renvoyé. Regarde aussi dans tes courriers indésirables." };
}

/** CU-04 : demande de réinitialisation. On ne révèle pas si l'adresse a un compte. */
export async function demanderReinitialisation(_etat: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const saisie = valider(schemaEmail, formulaire);
  if (!saisie.ok) return saisie.etat;

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(saisie.donnees.email, {
    redirectTo: retour("/nouveau-mot-de-passe"),
  });
  return error ? { message: traduire(error), valeurs: saisie.valeurs } : { succes: saisie.donnees.email };
}

/** CU-04 : choix du nouveau mot de passe. Les autres appareils sont déconnectés. */
export async function changerMotDePasse(_etat: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const saisie = valider(schemaNouveauMotDePasse, formulaire);
  if (!saisie.ok) return saisie.etat;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.updateUser({ password: saisie.donnees.motDePasse });
  if (error) return { message: traduire(error) };

  await supabase.auth.signOut({ scope: "others" });
  // Un compte bloqué après 5 échecs peut repartir de zéro avec son nouveau mot de passe.
  if (data.user.email) await noterTentative(createServiceClient(), data.user.email, true);
  redirect("/tableau-de-bord");
}

/** CU-06 : déconnexion de cet appareil. */
export async function seDeconnecter() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/connexion");
}
