import Link from "next/link";

import { jourDansPhrase } from "@/lib/catalogue/textes";
import type { Telechargement } from "@/lib/queries/espace";

import { Feuille } from "./couverture";
import { LienTelechargement } from "./telechargement";

/** Documents déjà téléchargés, à reprendre d'un clic. `avecSujet` rappelle le sujet quand la liste en mélange plusieurs. */
export function ListeTelechargements({ telechargements, avecSujet = false }: { telechargements: Telechargement[]; avecSujet?: boolean }) {
  const maintenant = new Date();
  return (
    <ul className="-mt-3 divide-y">
      {telechargements.map(({ id, titre, theme, date }) => (
        <li key={id} className="flex items-center gap-3.5 py-3.5">
          <Feuille domaine={theme.domaine.slug} graine={theme.slug} />
          <div className="min-w-0 flex-1">
            <p className="leading-snug font-semibold">{titre}</p>
            <p className="text-sm text-muted-foreground">
              {avecSujet ? (
                <>
                  <Link href={`/themes/${theme.slug}`} className="underline-offset-4 hover:underline">
                    {theme.titre}
                  </Link>
                  ,{" "}
                </>
              ) : (
                "Téléchargé "
              )}
              <time dateTime={date}>{jourDansPhrase(date, maintenant)}</time>
            </p>
          </div>
          <LienTelechargement id={id} titre={avecSujet ? titre : `${titre}, ${theme.titre}`} action="Retélécharger" />
        </li>
      ))}
    </ul>
  );
}
