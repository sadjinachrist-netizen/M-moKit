import type { Metadata } from "next";

import { Onglets } from "@/components/admin/onglets";
import { ListeSignalements } from "@/components/admin/signalements";
import { Pagination } from "@/components/memokit/pagination";
import { TitrePage } from "@/components/memokit/titre-page";
import { adminCourant } from "@/lib/auth/utilisateur";
import { bornerPage, CLASSEMENTS, compterSignalements, lireSignalements } from "@/lib/queries/suivi";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Signalements" };

const adresse = (statut: string, page = 1) => {
  const recherche = new URLSearchParams({ ...(statut !== "ouvert" && { statut }), ...(page > 1 && { page: String(page) }) }).toString();
  return `/admin/signalements${recherche && `?${recherche}`}`;
};

export default async function PageSignalements({ searchParams }: PageProps<"/admin/signalements">) {
  const [parametres] = await Promise.all([searchParams, adminCourant()]);
  const statut = CLASSEMENTS.find(({ valeur }) => valeur === parametres.statut)?.valeur ?? "ouvert";
  const supabase = await createClient();
  const nombres = await compterSignalements(supabase);
  const { page, nbPages } = bornerPage(parametres.page, nombres[statut]);
  const signalements = await lireSignalements(supabase, statut, page);
  return (
    <>
      <TitrePage titre="Signalements">Corrige la fiche, puis marque le signalement comme traité. Rejette-le s’il n’y a rien à corriger.</TitrePage>
      <Onglets
        titre="Filtrer par statut"
        onglets={CLASSEMENTS.map(({ valeur, pluriel }) => ({ href: adresse(valeur), libelle: pluriel, nb: nombres[valeur], actif: valeur === statut }))}
      />
      <ListeSignalements key={`${statut}-${page}`} signalements={signalements} maintenant={new Date()} />
      <Pagination lien={(n) => adresse(statut, n)} page={page} nbPages={nbPages} />
    </>
  );
}
