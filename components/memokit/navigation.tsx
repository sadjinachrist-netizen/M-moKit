"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

// Catalogue et Favoris s'ajouteront ici avec les lots L4 et L5.
const LIENS = [
  { href: "/tableau-de-bord", libelle: "Tableau de bord" },
  { href: "/profil", libelle: "Profil" },
];

export function Navigation() {
  const chemin = usePathname();
  return (
    <nav aria-label="Navigation principale" className="flex w-full gap-1.5 sm:w-auto">
      {LIENS.map(({ href, libelle }) => {
        const actif = chemin === href;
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
