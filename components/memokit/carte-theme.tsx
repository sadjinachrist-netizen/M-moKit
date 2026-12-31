import Link from "next/link";

import type { ThemeCarte } from "@/lib/queries/catalogue";
import { cn } from "@/lib/utils";

import { Couverture } from "./couverture";
import { libelleNiveau } from "./etiquettes";
import { BoutonFavori } from "./favori";

export function CarteTheme({ theme, favori }: { theme: ThemeCarte; favori: boolean }) {
  return (
    <>
      <Link href={`/themes/${theme.slug}`} className="group block rounded-l-[3px] rounded-r-[9px] outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-3">
        <Couverture theme={theme} className="transition-transform duration-200 group-hover:-translate-y-1.5 group-hover:-rotate-1" />
      </Link>
      <div className="relative flex min-h-11 items-center justify-between pt-2">
        <p className="text-sm leading-snug text-muted-foreground sm:text-[14.5px]">
          {libelleNiveau(theme.niveau)}, {theme.duree_mois}&nbsp;mois
        </p>
        <BoutonFavori compact theme={theme} favori={favori} className="-mr-2.5" />
      </div>
    </>
  );
}

const grille = "grid grid-cols-2 gap-x-3.5 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(196px,1fr))] sm:gap-x-6 sm:gap-y-7";

/** `favoris` : identifiants des thèmes que l'étudiant a mis en favori. */
export function GrilleThemes({ themes, favoris, className }: { themes: ThemeCarte[]; favoris: string[]; className?: string }) {
  return (
    <ul className={cn(grille, className)}>
      {themes.map((theme) => (
        <li key={theme.id}>
          <CarteTheme theme={theme} favori={favoris.includes(theme.id)} />
        </li>
      ))}
    </ul>
  );
}

export function GrilleAttente({ nombre = 8, className }: { nombre?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn(grille, className)}>
      {Array.from({ length: nombre }, (_, i) => (
        <div key={i} className="mb-11 aspect-3/4 animate-pulse rounded-l-[3px] rounded-r-[9px] bg-secondary" />
      ))}
    </div>
  );
}
