import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { GrilleAttente, GrilleThemes } from "@/components/memokit/carte-theme";
import { TitrePage } from "@/components/memokit/titre-page";
import { buttonVariants } from "@/components/ui/button";
import { utilisateurCourant } from "@/lib/auth/utilisateur";
import { lireFavoris } from "@/lib/queries/espace";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Mes favoris" };

async function Favoris() {
  const { id } = await utilisateurCourant();
  const themes = await lireFavoris(await createClient(), id);
  if (themes.length > 0) return <GrilleThemes themes={themes} favoris={themes.map((theme) => theme.id)} />;
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-input px-6 py-14 text-center">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-lg font-bold">Aucun favori pour l’instant</h2>
        <p className="max-w-md text-muted-foreground">Touche le cœur d’un thème pour le retrouver ici.</p>
      </div>
      <Link href="/catalogue" className={cn(buttonVariants(), "h-11 px-5 text-base font-bold")}>
        Explorer le catalogue
      </Link>
    </div>
  );
}

export default function PageFavoris() {
  return (
    <>
      <TitrePage titre="Mes favoris">Les thèmes que tu gardes sous la main.</TitrePage>
      <Suspense fallback={<GrilleAttente nombre={3} />}>
        <Favoris />
      </Suspense>
    </>
  );
}
