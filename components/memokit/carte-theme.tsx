import { Heart } from "lucide-react";
import Link from "next/link";

import { pluriel } from "@/lib/catalogue/textes";
import type { ThemeCarte } from "@/lib/queries/catalogue";

import { libelleNiveau, PuceDomaine, Repere } from "./etiquettes";

export function CarteTheme({ theme }: { theme: ThemeCarte }) {
  return (
    <Link
      href={`/themes/${theme.slug}`}
      className="group flex h-full flex-col gap-3 rounded-xl border bg-white p-5 outline-none transition-shadow hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <PuceDomaine nom={theme.domaine_nom} slug={theme.domaine_slug} />
      <h3 className="text-[17px] leading-snug font-bold">{theme.titre}</h3>
      <p className="line-clamp-3 flex-1 text-sm text-muted-foreground">{theme.resume}</p>
      <div className="flex flex-wrap gap-1.5">
        <Repere>{libelleNiveau(theme.niveau)}</Repere>
        <Repere>{theme.duree_mois} mois</Repere>
      </div>
      <div className="flex items-center justify-between gap-2 border-t pt-3 text-sm">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <Heart aria-hidden="true" className="size-4" />
          {pluriel(theme.nb_favoris, "intéressé")}
        </span>
        <span className="font-semibold text-sarcelle-texte group-hover:underline">Voir la fiche →</span>
      </div>
    </Link>
  );
}

export function GrilleThemes({ themes }: { themes: ThemeCarte[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4">
      {themes.map((theme) => (
        <li key={theme.id}>
          <CarteTheme theme={theme} />
        </li>
      ))}
    </ul>
  );
}

export function GrilleAttente({ nombre = 6 }: { nombre?: number }) {
  return (
    <div aria-hidden="true" className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4">
      {Array.from({ length: nombre }, (_, i) => (
        <div key={i} className="h-64 animate-pulse rounded-xl border bg-white" />
      ))}
    </div>
  );
}
