"use client";

import { ChartColumn, FileText, Flag, Layers, Users } from "lucide-react";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { LienMenu } from "@/components/memokit/navigation";

const LIENS = [
  { href: "/admin", libelle: "Statistiques", Icone: ChartColumn },
  { href: "/admin/themes", libelle: "Thèmes", Icone: FileText },
  { href: "/admin/domaines", libelle: "Domaines", Icone: Layers },
  { href: "/admin/utilisateurs", libelle: "Utilisateurs", Icone: Users },
  { href: "/admin/signalements", libelle: "Signalements", Icone: Flag },
];

function Liens({ chemin }: { chemin: string }) {
  return (
    <nav aria-label="Administration" className="flex flex-col gap-1">
      {LIENS.map(({ href, libelle, Icone }) => (
        <LienMenu key={href} href={href} actif={href === "/admin" ? chemin === href : chemin.startsWith(href)} Icone={Icone}>
          {libelle}
        </LienMenu>
      ))}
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
