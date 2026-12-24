"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { cn } from "@/lib/utils";

// Le profil s'ouvre par la pastille d'initiales. Favoris s'ajoutera ici avec le lot L5.
const LIENS = [
  { href: "/tableau-de-bord", libelle: "Tableau de bord", pages: ["/tableau-de-bord"] },
  { href: "/catalogue", libelle: "Catalogue", pages: ["/catalogue", "/themes/"] },
];

function Liens({ chemin }: { chemin: string }) {
  return (
    <nav aria-label="Navigation principale" className="flex w-full gap-1.5 sm:w-auto">
      {LIENS.map(({ href, libelle, pages }) => {
        const actif = pages.some((page) => chemin.startsWith(page));
        return (
          <Link
            key={href}
            href={href}
            aria-current={actif ? "page" : undefined}
            className={cn(
              "rounded-lg px-3.5 py-2.5 text-[15px] font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              actif ? "bg-marine text-white" : "text-slate-700 hover:bg-muted",
            )}
          >
            {libelle}
          </Link>
        );
      })}
    </nav>
  );
}

function LiensActifs() {
  return <Liens chemin={usePathname()} />;
}

/** L'adresse d'une fiche n'est connue qu'à la requête : le menu s'affiche d'abord sans lien actif. */
export function Navigation() {
  return (
    <Suspense fallback={<Liens chemin="" />}>
      <LiensActifs />
    </Suspense>
  );
}
