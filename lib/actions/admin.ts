"use server";

import { randomUUID } from "node:crypto";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { adminCourant } from "@/lib/auth/utilisateur";
import { refusPdf, TYPES_DOCUMENT } from "@/lib/catalogue/documents";
import { enAdresse } from "@/lib/catalogue/textes";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { valider, type EtatFormulaire } from "@/lib/validation/compte";
import { schemaDomaine, schemaTheme, type FicheSaisie } from "@/lib/validation/theme";

/*
 * Écritures du back-office. Chaque action vérifie le rôle, puis écrit avec les droits de l'admin connecté :
 * RLS refuse donc aussi un étudiant. La clé de service ne sert qu'aux fichiers, fermés à tous les comptes.
 */

export type Resultat = { erreur?: string };
type ErreurBase = { code?: string; message: string; details?: string | null };

const identifiant = z.uuid();
const typeDocument = z.enum(TYPES_DOCUMENT.map(({ type }) => type));
const fichiers = () => createServiceClient().storage.from("documents");

/** Traduit les refus prévus par la base ; les autres sont journalisés. */
function expliquer(erreur: ErreurBase, defaut: string) {
  if (erreur.message.includes("THEME_INCOMPLET")) {
    return `Un thème publié doit rester complet. Il manquerait : ${erreur.details}. Dépublie-le d’abord.`;
  }
  if (erreur.message.includes("THEME_PUBLIE")) return "Ce thème est publié. Dépublie-le avant de le supprimer.";
  if (erreur.message.includes("THEME_INTROUVABLE")) return "Ce thème n’existe plus.";
  console.error(`${defaut} (${erreur.code}) :`, erreur.message);
  return defaut;
}

// ---------------------------------------------------------------- Thèmes (CU-15)

export type ResultatTheme = { id: string } | { erreur: string; champs?: Record<string, string> };

/** Crée (id nul) ou met à jour toute la fiche en une transaction. Les erreurs sont rangées par champ : « approches.0.titre ». */
export async function enregistrerTheme(id: string | null, fiche: FicheSaisie): Promise<ResultatTheme> {
  await adminCourant();
  const saisie = schemaTheme.safeParse(fiche);
  if (!saisie.success) {
    const champs: Record<string, string> = {};
    for (const { path, message } of saisie.error.issues) champs[path.join(".")] ??= message;
    return { erreur: "La fiche n’est pas enregistrée : corrige les champs en rouge.", champs };
  }
  const { data, error } = await (await createClient()).rpc("enregistrer_theme", {
    p_theme: id && identifiant.parse(id),
    p_fiche: saisie.data,
  });
  if (error) return { erreur: expliquer(error, "La fiche n’a pas pu être enregistrée. Réessaie.") };
  refresh();
  return { id: data as string };
}

export async function publierTheme(id: string): Promise<Resultat> {
  await adminCourant();
  const { data, error } = await (await createClient()).rpc("publier_theme", { p_theme: identifiant.parse(id) });
  if (error) return { erreur: expliquer(error, "Le thème n’a pas pu être publié. Réessaie.") };
  if (data?.length) return { erreur: `Fiche incomplète. Il manque : ${(data as string[]).join(", ")}.` };
  refresh();
  return {};
}

/** Le thème sort du catalogue ; ses favoris et son historique sont conservés. */
export async function depublierTheme(id: string): Promise<Resultat> {
  await adminCourant();
  const { error } = await (await createClient()).from("themes").update({ statut: "depublie" }).eq("id", identifiant.parse(id));
  if (error) return { erreur: expliquer(error, "Le thème n’a pas pu être dépublié. Réessaie.") };
  refresh();
  return {};
}

export async function supprimerTheme(id: string): Promise<Resultat> {
  await adminCourant();
  const theme = identifiant.parse(id);
  const supabase = await createClient();
  const documents = await supabase.from("documents").select("chemin").eq("theme_id", theme);
  const { error } = await supabase.from("themes").delete().eq("id", theme);
  if (error) return { erreur: expliquer(error, "Le thème n’a pas pu être supprimé. Réessaie.") };
  await effacerFichiers(documents.data?.map(({ chemin }) => chemin as string) ?? []);
  redirect("/admin/themes");
}

// ---------------------------------------------------------------- Documents PDF (CU-16)

/** Un fichier orphelin ne gêne personne : un échec ici est noté, sans annuler ce qui est déjà enregistré. */
async function effacerFichiers(chemins: string[]) {
  if (!chemins.length) return;
  const { error } = await fichiers().remove(chemins);
  if (error) console.error("Fichiers non effacés :", chemins.join(", "), error.message);
}

/**
 * Étape 1 : prépare une adresse d'envoi. Le navigateur envoie le PDF directement à Supabase, car l'hébergeur
 * limite la taille des requêtes. Chaque envoi a son nom : l'ancien fichier reste en place jusqu'à la validation.
 */
export async function preparerEnvoi(idTheme: string, type: string): Promise<{ url: string; chemin: string } | { erreur: string }> {
  await adminCourant();
  const chemin = `themes/${identifiant.parse(idTheme)}/${typeDocument.parse(type)}-${randomUUID()}.pdf`;
  const { data, error } = await fichiers().createSignedUploadUrl(chemin);
  if (error) {
    console.error("Envoi non préparé :", error.message);
    return { erreur: "L’envoi n’a pas pu démarrer. Réessaie." };
  }
  return { url: data.signedUrl, chemin };
}

/** Taille et premiers octets du fichier reçu, sans le télécharger en entier. */
async function inspecter(chemin: string) {
  const { data, error } = await fichiers().createSignedUrl(chemin, 60);
  if (error) return null;
  const reponse = await fetch(data.signedUrl, { headers: { Range: "bytes=0-7" }, cache: "no-store" });
  if (!reponse.ok) return null;
  const debut = new Uint8Array(await reponse.arrayBuffer());
  // Sans réponse partielle, tout le fichier est arrivé : sa longueur est la bonne.
  const taille = reponse.status === 206 ? Number(reponse.headers.get("content-range")?.split("/")[1]) : debut.length;
  return taille > 0 ? { taille, debut } : null;
}

/** Étape 2 : contrôle le fichier reçu (RG-10), l'associe au thème, puis efface celui qu'il remplace (RG-11). */
export async function confirmerEnvoi(idTheme: string, type: string, chemin: string): Promise<Resultat> {
  await adminCourant();
  const theme = identifiant.parse(idTheme);
  const modele = TYPES_DOCUMENT.find((t) => t.type === typeDocument.parse(type))!;
  if (!new RegExp(`^themes/${theme}/${modele.type}-[0-9a-f-]{36}\\.pdf$`).test(chemin)) return { erreur: "Fichier inattendu." };

  const recu = await inspecter(chemin);
  if (!recu) return { erreur: "Le fichier n’est pas arrivé. Réessaie." };
  const refus = refusPdf(recu.taille, recu.debut);
  if (refus) {
    await effacerFichiers([chemin]);
    return { erreur: refus };
  }

  const supabase = await createClient();
  const ancien = await supabase.from("documents").select("chemin").eq("theme_id", theme).eq("type", modele.type).maybeSingle();
  const { error } = await supabase.from("documents").upsert(
    { theme_id: theme, type: modele.type, titre: modele.titre, chemin, taille_ko: Math.ceil(recu.taille / 1024) },
    { onConflict: "theme_id,type" },
  );
  if (error) {
    await effacerFichiers([chemin]);
    return { erreur: expliquer(error, "Le document n’a pas pu être enregistré. Réessaie.") };
  }
  if (ancien.data && ancien.data.chemin !== chemin) await effacerFichiers([ancien.data.chemin]);
  refresh();
  return {};
}

export async function supprimerDocument(idTheme: string, type: string): Promise<Resultat> {
  await adminCourant();
  const cible = { theme_id: identifiant.parse(idTheme), type: typeDocument.parse(type) };
  const supabase = await createClient();
  const { data } = await supabase.from("documents").select("chemin").match(cible).maybeSingle();
  const { error } = await supabase.from("documents").delete().match(cible);
  if (error) return { erreur: expliquer(error, "Le document n’a pas pu être supprimé. Réessaie.") };
  if (data) await effacerFichiers([data.chemin]);
  refresh();
  return {};
}

// ---------------------------------------------------------------- Domaines (CU-14)

/** L'adresse d'un domaine est fixée à sa création : des liens partagés l'utilisent. */
export async function enregistrerDomaine(id: number | null, _etat: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  await adminCourant();
  const saisie = valider(schemaDomaine, formulaire);
  if (!saisie.ok) return saisie.etat;

  const domaines = (await createClient()).from("domaines");
  const { error } = id
    ? await domaines.update(saisie.donnees).eq("id", id)
    : await domaines.insert({ ...saisie.donnees, slug: enAdresse(saisie.donnees.nom) });
  if (error?.code === "23505") return { erreurs: { nom: "Un domaine porte déjà ce nom." }, valeurs: saisie.valeurs };
  if (error) return { message: expliquer(error, "Le domaine n’a pas pu être enregistré. Réessaie."), valeurs: saisie.valeurs };
  refresh();
  return id ? { succes: "Domaine enregistré.", valeurs: saisie.valeurs } : { succes: "Domaine ajouté." };
}

export async function supprimerDomaine(id: number): Promise<Resultat> {
  await adminCourant();
  const { error } = await (await createClient()).from("domaines").delete().eq("id", id);
  // RG-13, appliquée par la clé étrangère.
  if (error?.code === "23503") return { erreur: "Ce domaine contient des thèmes : déplace-les d’abord." };
  if (error) return { erreur: expliquer(error, "Le domaine n’a pas pu être supprimé. Réessaie.") };
  refresh();
  return {};
}

// ---------------------------------------------------------------- Comptes (CU-17)

/** RG-14 : un compte suspendu est déconnecté à sa prochaine page. La base refuse de toucher à un admin. */
export async function changerStatutCompte(id: string, statut: "actif" | "suspendu"): Promise<Resultat> {
  await adminCourant();
  const { error } = await (await createClient()).rpc("changer_statut_compte", {
    p_utilisateur: identifiant.parse(id),
    p_statut: z.enum(["actif", "suspendu"]).parse(statut),
  });
  if (error?.message.includes("COMPTE_PROTEGE")) return { erreur: "Ce compte n’existe plus, ou c’est celui d’un administrateur." };
  if (error) return { erreur: expliquer(error, "Le compte n’a pas pu être modifié. Réessaie.") };
  refresh();
  return {};
}

// ---------------------------------------------------------------- Signalements (CU-19)

/** RG-18 : ouvert, traité ou rejeté. Rouvrir efface la date de traitement. */
export async function classerSignalement(id: string, statut: "ouvert" | "traite" | "rejete"): Promise<Resultat> {
  await adminCourant();
  const choisi = z.enum(["ouvert", "traite", "rejete"]).parse(statut);
  const { error } = await (await createClient())
    .from("signalements")
    .update({ statut: choisi, traite_le: choisi === "ouvert" ? null : new Date().toISOString() })
    .eq("id", identifiant.parse(id));
  if (error) return { erreur: expliquer(error, "Le signalement n’a pas pu être classé. Réessaie.") };
  refresh();
  return {};
}
