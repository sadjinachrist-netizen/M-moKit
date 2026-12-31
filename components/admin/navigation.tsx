"use client";

import { ChartColumn, FileText, Flag, Layers, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { cn } from "@/lib/utils";

const LIENS = [
  { href: "/admin", libelle: "Statistiques", Icone: ChartColumn },
  { href: "/admin/themes", libelle: "Thèmes", Icone: FileText },
  { href: "/admin/domaines", libelle: "Domaines", Icone: Layers },
  { href: "/admin/utilisateurs", libelle: "Utilisateurs", Icone: Users },
  { href: "/admin/signalements", libelle: "Signalements", Icone: Flag },
];

function Liens({ chemin }: { chemin: string }) {
  return (
    <nav aria-label="Administration" className="flex flex-wrap gap-1 lg:flex-col">
      {LIENS.map(({ href, libelle, Icone }) => {
        const actif = href === "/admin" ? chemin === href : chemin.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={actif ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[15px] outline-none focus-visible:ring-3 focus-visible:ring-white/60",
              actif ? "bg-[#2e3b5e] font-bold text-white" : "font-medium text-[#c9d1e0] hover:text-white",
            )}
          >
            <Icone aria-hidden="true" className="hidden size-4.5 sm:block" />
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

export function NavigationAdmin() {
  return (
    <Suspense fallback={<Liens chemin="" />}>
      <LiensActifs />
    </Suspense>
  );
}
