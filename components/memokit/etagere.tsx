import Link from "next/link";
import { Fragment } from "react";

import { habillage, hauteurDos } from "@/lib/catalogue/couvertures";
import { typographier } from "@/lib/catalogue/textes";
import type { ThemeCarte } from "@/lib/queries/catalogue";
import { cn } from "@/lib/utils";

import { Motif } from "./couverture";

export type Dos = Pick<ThemeCarte, "slug" | "titre" | "domaine_slug">;

/** Les thèmes rangés par domaine. Défile de côté quand la place manque. */
export function Etagere({ themes }: { themes: Dos[] }) {
  const domaines = [...new Set(themes.map((theme) => theme.domaine_slug))].toSorted();
  return (
    <nav
      aria-label="Étagère des sujets"
      className="pleine-largeur flex h-86 items-end gap-0.75 overflow-x-auto overflow-y-hidden border-b-16 border-planche [scrollbar-width:none]"
    >
      {domaines.map((domaine, i) => (
        <Fragment key={domaine}>
          {i > 0 && <span className="w-2.5 shrink-0" />}
          {themes
            .filter((theme) => theme.domaine_slug === domaine)
            .map((theme) => (
              <Link
                key={theme.slug}
                href={`/themes/${theme.slug}`}
                prefetch={false}
                title={theme.titre}
                style={{ backgroundColor: habillage(domaine).fond, height: hauteurDos(theme.slug) }}
                className={cn(
                  "flex max-w-11.5 flex-[1_0_36px] flex-col items-center overflow-hidden rounded-t-sm text-white lg:flex-[1_0_28px]",
                  "shadow-[inset_5px_0_0_#ffffff24,inset_-5px_0_0_#0000002b] transition-transform outline-none hover:-translate-y-4 focus-visible:-translate-y-4 focus-visible:ring-3 focus-visible:ring-white focus-visible:ring-inset",
                )}
              >
                <Motif domaine={domaine} graine={theme.slug} colonnes={1} lignes={1} className="h-8 w-full" />
                <span className="min-h-0 flex-1 rotate-180 truncate pt-2.5 pb-3 font-heading text-[13.5px] font-medium [writing-mode:vertical-rl]">
                  {typographier(theme.titre)}
                </span>
              </Link>
            ))}
        </Fragment>
      ))}
    </nav>
  );
}
