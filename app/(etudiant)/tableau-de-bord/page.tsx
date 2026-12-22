import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { TitrePage } from "@/components/memokit/titre-page";
import { buttonVariants } from "@/components/ui/button";
import { utilisateurCourant } from "@/lib/auth/utilisateur";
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

// Provisoire : favoris, téléchargements et nouveaux thèmes arrivent avec le lot L5.
export default function TableauDeBord() {
  return (
    <Suspense fallback={<TitrePage titre="Bonjour">Bienvenue dans ton espace MémoKit.</TitrePage>}>
      <Accueil />
    </Suspense>
  );
}
