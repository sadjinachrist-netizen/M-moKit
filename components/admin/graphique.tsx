"use client";

import { useState } from "react";

import { graduer } from "@/lib/statistiques";
import { cn } from "@/lib/utils";

/**
 * Colonnes d'une seule mesure dans le temps. Survoler ou toucher une colonne affiche sa valeur ;
 * au clavier et au lecteur d'écran, le tableau « Voir les chiffres » de la page les donne toutes.
 */
export function Graphique({ points }: { points: { libelle: string; valeur: number }[] }) {
  const [choisi, setChoisi] = useState<number>();
  const graduations = graduer(Math.max(...points.map(({ valeur }) => valeur)));
  const sommet = graduations.at(-1)!;
  const centre = choisi === undefined ? 0 : ((choisi + 0.5) / points.length) * 100;
  return (
    <div aria-hidden="true" className="grid grid-cols-[auto_1fr] gap-x-2 text-xs text-muted-foreground tabular-nums">
      <div className="relative h-32">
        <span className="invisible">{sommet.toLocaleString("fr-FR")}</span>
        {graduations.map((g) => (
          <span key={g} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(g / sommet) * 100}%` }}>
            {g.toLocaleString("fr-FR")}
          </span>
        ))}
      </div>
      <div className="relative h-32" onPointerLeave={() => setChoisi(undefined)}>
        {graduations.map((g) => (
          <span key={g} className="absolute inset-x-0 border-t" style={{ bottom: `${(g / sommet) * 100}%` }} />
        ))}
        <div className="absolute inset-0 flex">
          {points.map(({ libelle, valeur }, i) => (
            <span
              key={libelle}
              onPointerEnter={() => setChoisi(i)}
              onPointerDown={() => setChoisi(i)}
              className="flex h-full flex-1 items-end justify-center px-px"
            >
              <span
                className={cn("w-full max-w-6 rounded-t-[4px]", i === choisi ? "bg-sarcelle-texte" : "bg-sarcelle")}
                style={{ height: `${(valeur / sommet) * 100}%` }}
              />
            </span>
          ))}
        </div>
        {choisi !== undefined && points[choisi] && (
          <p
            className="pointer-events-none absolute bottom-full mb-1 rounded-md bg-marine px-2.5 py-1.5 whitespace-nowrap text-white shadow-md"
            style={{ left: `${centre}%`, transform: `translateX(-${centre}%)` }}
          >
            <span className="text-sm font-bold">{points[choisi].valeur.toLocaleString("fr-FR")}</span> · {points[choisi].libelle}
          </p>
        )}
      </div>
      <p className="col-start-2 flex justify-between gap-2 pt-1.5">
        <span>{points[0].libelle}</span>
        <span>{points.at(-1)!.libelle}</span>
      </p>
    </div>
  );
}
