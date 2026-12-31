import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Vide } from "@/components/memokit/etiquettes";
import { ListeTelechargements } from "@/components/memokit/liste-telechargements";
import { TitrePage } from "@/components/memokit/titre-page";
import { buttonVariants } from "@/components/ui/button";
import { idCourant, utilisateurCourant } from "@/lib/auth/utilisateur";
import { lireTelechargements } from "@/lib/queries/espace";
import { createClient } from "@/lib/supabase/server";
import { quotaDuJour } from "@/lib/telechargement/regles";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Mes téléchargements" };

async function Telechargements() {
  const id = await idCourant();
  const [telechargements] = await Promise.all([lireTelechargements(await createClient(), id), utilisateurCourant()]);
  if (telechargements.length === 0) {
    return (
      <Vide
        titre="Aucun téléchargement pour l’instant"
        action={
          <Link href="/catalogue" className={cn(buttonVariants(), "h-12 px-5 text-base font-semibold")}>
            Parcourir les sujets
          </Link>
        }
      >
        Ouvre un sujet et télécharge ses documents : tu les retrouveras ici.
      </Vide>
    );
  }
  // Déjà triés du plus récent au plus ancien : le sujet du dernier document téléchargé vient en premier.
  const parSujet = Map.groupBy(telechargements, ({ theme }) => theme.slug);
  return (
    <div className="flex flex-col gap-10">
      {[...parSujet].map(([slug, documents]) => (
        <section key={slug} aria-labelledby={slug} className="flex flex-col gap-5">
          <h2 id={slug} className="text-xl font-bold sm:text-2xl">
            <Link
              href={`/themes/${slug}`}
              className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {documents[0].theme.titre}
            </Link>
          </h2>
          <ListeTelechargements telechargements={documents} />
        </section>
      ))}
    </div>
  );
}

export default function PageTelechargements() {
  return (
    <div className="max-w-3xl">
      <TitrePage titre="Mes téléchargements">
        Reprends un document quand tu veux. Tu as droit à {quotaDuJour()} téléchargements par jour, y compris les documents repris.
      </TitrePage>
      <Suspense fallback={<div aria-hidden="true" className="h-80 animate-pulse rounded-2xl bg-voile" />}>
        <Telechargements />
      </Suspense>
    </div>
  );
}
