import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { utilisateurCourant } from "@/lib/auth/utilisateur";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { dureeLien, nomFichier, quotaDuJour } from "@/lib/telechargement/regles";

/**
 * CU-12 : télécharge un PDF. Contrôle le quota (RG-08), puis redirige vers un lien signé temporaire (RG-09).
 * En cas de refus, l'étudiant arrive sur une page qui explique pourquoi.
 */
export async function GET(requete: NextRequest, { params }: RouteContext<"/api/documents/[id]/telecharger">) {
  const utilisateur = await utilisateurCourant();
  const aller = (adresse: string) =>
    NextResponse.redirect(new URL(adresse, requete.url), { status: 303, headers: { "Cache-Control": "no-store" } });

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return aller("/tableau-de-bord?telechargement=retire");

  // Lecture avec les droits de l'étudiant : un document de brouillon reste introuvable.
  const { data, error } = await (await createClient())
    .from("documents")
    .select("type, chemin, theme:themes(slug)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Lecture du document impossible : ${error.message}`);
  const document = data as unknown as { type: string; chemin: string; theme: { slug: string } | null } | null;
  if (!document?.theme) return aller("/tableau-de-bord?telechargement=retire");

  const { slug } = document.theme;
  const refuser = (code: string) => aller(`/themes/${slug}?telechargement=${code}#documents`);

  // Un autre site ne peut pas consommer le quota d'un étudiant : il ne mène qu'à la fiche.
  if (requete.headers.get("sec-fetch-site") === "cross-site") return aller(`/themes/${slug}#documents`);

  // Le lien est préparé d'abord : si le fichier manque, rien n'est décompté. Il ne sort d'ici qu'une fois le quota validé.
  const service = createServiceClient();
  const lien = await service.storage
    .from("documents")
    .createSignedUrl(document.chemin, dureeLien(), { download: nomFichier(document.type, slug) });
  if (lien.error) {
    console.error(`Fichier ${document.chemin} indisponible :`, lien.error.message);
    return refuser("indisponible");
  }

  const enregistrement = await service.rpc("enregistrer_telechargement", {
    p_utilisateur: utilisateur.id,
    p_document: id,
    p_quota: quotaDuJour(),
  });
  if (enregistrement.error) {
    if (enregistrement.error.message.includes("QUOTA_ATTEINT")) return refuser("quota");
    console.error("Téléchargement non enregistré :", enregistrement.error.message);
    return refuser("indisponible");
  }
  return aller(lien.data.signedUrl);
}
