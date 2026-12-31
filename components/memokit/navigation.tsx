"use client";

import { Download, Heart, House, LibraryBig, Settings, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { adresseCatalogue } from "@/lib/catalogue/filtres";
import type { Domaine } from "@/lib/queries/catalogue";
import { cn } from "@/lib/utils";

import { Pastille } from "./couverture";
import { ligneMenu, TEXTE_MENU } from "./style-menu";

export function LienMenu({ href, actif, Icone, children }: { href: string; actif: boolean; Icone: LucideIcon; children: string }) {
  return (
    <Link href={href} title={children} aria-current={actif ? "page" : undefined} className={ligneMenu(actif)}>
      <Icone aria-hidden="true" />
      <span className={TEXTE_MENU}>{children}</span>
    </Link>
  );
}

function Liens({ chemin, domaines }: { chemin: string; domaines: ReactNode }) {
  return (
    <nav aria-label="Navigation principale" className="flex flex-col gap-1">
      <LienMenu href="/tableau-de-bord" actif={chemin === "/tableau-de-bord"} Icone={House}>
        Tableau de bord
      </LienMenu>
      <LienMenu href="/catalogue" actif={chemin === "/catalogue" || chemin.startsWith("/themes/")} Icone={LibraryBig}>
        Catalogue
      </LienMenu>
      {domaines}
      <LienMenu href="/favoris" actif={chemin === "/favoris"} Icone={Heart}>
        Favoris
      </LienMenu>
      <LienMenu href="/telechargements" actif={chemin === "/telechargements"} Icone={Download}>
        Téléchargements
      </LienMenu>
    </nav>
  );
}

function LiensActifs({ domaines }: { domaines: ReactNode }) {
  return <Liens chemin={usePathname()} domaines={domaines} />;
}

/** L'adresse d'une fiche n'est connue qu'à la requête : le menu s'affiche d'abord sans lien actif. */
export function Navigation({ domaines }: { domaines: ReactNode }) {
  return (
    <Suspense fallback={<Liens chemin="" domaines={<DomainesAttente />} />}>
      <LiensActifs domaines={domaines} />
    </Suspense>
  );
}

/** Dans le bas du menu, pour l'étudiant comme pour l'admin. */
function LienParametresActif() {
  return <LienParametres actif={usePathname() === "/parametres"} />;
}

const LienParametres = ({ actif }: { actif: boolean }) => (
  <LienMenu href="/parametres" actif={actif} Icone={Settings}>
    Paramètres
  </LienMenu>
);

export const Parametres = () => (
  <Suspense fallback={<LienParametres actif={false} />}>
    <LienParametresActif />
  </Suspense>
);

/** Garde la place des six domaines pendant leur lecture : « Favoris » ne descend pas sous le doigt. */
export const DomainesAttente = () => <div aria-hidden="true" className="h-54 court:h-45 plie:hidden" />;

export function LiensDomaines({ domaines }: { domaines: Domaine[] }) {
  const choisis = useSearchParams().getAll("domaine");
  const surCatalogue = usePathname() === "/catalogue";
  return (
    <ul aria-label="Domaines" className="plie:hidden">
      {domaines.map(({ nom, slug }) => {
        const actif = surCatalogue && choisis.includes(slug);
        return (
          <li key={slug}>
            <Link
              href={adresseCatalogue({ domaine: [slug] })}
              aria-current={actif ? "true" : undefined}
              className={cn(
                "flex min-h-9 court:min-h-7.5 items-center gap-2.5 rounded-[10px] pl-3.5 text-[14.5px] font-medium whitespace-nowrap text-encre-clair outline-none hover:bg-voile focus-visible:ring-3 focus-visible:ring-ring/50",
                actif && "bg-voile font-semibold text-encre",
              )}
            >
              <Pastille domaine={slug} className="h-4.75 w-2.25" />
              {nom}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
