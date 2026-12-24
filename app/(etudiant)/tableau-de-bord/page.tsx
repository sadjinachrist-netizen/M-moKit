import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { GrilleAttente, GrilleThemes } from "@/components/memokit/carte-theme";
import { TitrePage } from "@/components/memokit/titre-page";
import { buttonVariants } from "@/components/ui/button";
import { utilisateurCourant } from "@/lib/auth/utilisateur";
import { lireNouveauxThemes } from "@/lib/queries/catalogue";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Tableau de bord" };

async function Accueil() {
  const { prenom, etablissement } = await utilisateurCourant();
  return (
    <>
      <TitrePage titre={prenom ? `Bonjour ${prenom}` : "Bonjour"}>Bienvenue dans ton espace MémoKit.</TitrePage>
      {(!prenom || !etablissement) && (
        <section className="flex flex-col items-start gap-4 rounded-xl border bg-white p-6">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-bold">Complète ton profil</h2>
            <p className="text-muted-foreground">Ton établissement et ta filière nous aident à choisir les prochains thèmes.</p>
          </div>
          <Link href="/profil" className={cn(buttonVariants(), "h-11 px-5 text-base font-bold")}>
            Compléter mon profil
          </Link>
        </section>
      )}
    </>
  );
}

async function NouveauxThemes() {
  await utilisateurCourant();
  return <GrilleThemes themes={await lireNouveauxThemes(await createClient(), 3)} />;
}

// Favoris et derniers téléchargements arrivent avec le lot L5.
export default function TableauDeBord() {
  return (
    <div className="flex flex-col gap-9">
      <div>
        <Suspense fallback={<TitrePage titre="Bonjour">Bienvenue dans ton espace MémoKit.</TitrePage>}>
          <Accueil />
        </Suspense>
      </div>
      <section aria-labelledby="nouveaux" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="nouveaux" className="text-xl font-bold">
            Nouveaux thèmes
          </h2>
          <Link href="/catalogue" className="font-semibold text-sarcelle-texte underline-offset-4 hover:underline">
            Voir tout le catalogue →
          </Link>
        </div>
        <Suspense fallback={<GrilleAttente nombre={3} />}>
          <NouveauxThemes />
        </Suspense>
      </section>
    </div>
  );
}
