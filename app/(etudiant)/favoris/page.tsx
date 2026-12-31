import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { GrilleAttente, GrilleThemes } from "@/components/memokit/carte-theme";
import { Vide } from "@/components/memokit/etiquettes";
import { TitrePage } from "@/components/memokit/titre-page";
import { buttonVariants } from "@/components/ui/button";
import { idCourant, utilisateurCourant } from "@/lib/auth/utilisateur";
import { lireThemesPublies } from "@/lib/queries/catalogue";
import { choisirFavoris, lireIdsFavoris } from "@/lib/queries/espace";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Mes favoris" };

async function Favoris() {
  const id = await idCourant();
  const supabase = await createClient();
  const [publies, favoris] = await Promise.all([lireThemesPublies(supabase), lireIdsFavoris(supabase, id), utilisateurCourant()]);
  const themes = choisirFavoris(publies, favoris);
  if (themes.length > 0) return <GrilleThemes themes={themes} favoris={favoris} />;
  return (
    <Vide
      titre="Aucun favori pour l’instant"
      action={
        <Link href="/catalogue" className={cn(buttonVariants(), "h-12 px-5 text-base font-semibold")}>
          Parcourir les sujets
        </Link>
      }
    >
      Touche le cœur d’un sujet pour le retrouver ici.
    </Vide>
  );
}

export default function PageFavoris() {
  return (
    <>
      <TitrePage titre="Mes favoris" />
      <Suspense fallback={<GrilleAttente nombre={4} />}>
        <Favoris />
      </Suspense>
    </>
  );
}
