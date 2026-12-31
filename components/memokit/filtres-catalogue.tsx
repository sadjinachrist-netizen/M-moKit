"use client";

import { LoaderCircle, SlidersHorizontal, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useOptimistic, useState, useTransition, type ReactNode } from "react";

import { adresseCatalogue, DUREES, filtresDeLAdresse, NIVEAUX, TRIS, type Filtres } from "@/lib/catalogue/filtres";
import type { Domaine } from "@/lib/queries/catalogue";
import { cn } from "@/lib/utils";

import { Pastille } from "./couverture";
import { TitrePage } from "./titre-page";

type Liste = "domaine" | "niveau" | "duree";

const champ = "h-11 rounded-full bg-voile px-4 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-encre";

function Bascule({ actif, domaine, onClick, children }: { actif: boolean; domaine?: string; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={actif}
      onClick={onClick}
      className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-voile px-4 text-[15px] font-semibold whitespace-nowrap outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-encre aria-pressed:text-background"
    >
      {domaine && <Pastille domaine={domaine} className="h-4 w-2" />}
      {children}
    </button>
  );
}

/** Titre, filtres et résultats. Un domaine se choisit dans le menu ; ses boutons ne sortent que lorsque le menu ne les montre pas. */
export function FiltresCatalogue({ domaines, children }: { domaines: Domaine[]; children: ReactNode }) {
  const router = useRouter();
  const parametres = useSearchParams();
  const [enCours, demarrer] = useTransition();
  const [ouvert, setOuvert] = useState(false);
  const actuels = filtresDeLAdresse(new URLSearchParams(parametres));
  // Un filtre touché réagit tout de suite, sans attendre la réponse du serveur.
  const [filtres, setFiltres] = useOptimistic(actuels);

  const changer = (modification: Partial<Filtres>) =>
    demarrer(() => {
      const suivants = { ...filtres, page: 1, ...modification };
      setFiltres(suivants);
      router.push(adresseCatalogue(suivants), { scroll: false });
    });
  const basculer = (cle: Liste, valeur: string) =>
    changer({ [cle]: filtres[cle].includes(valeur) ? filtres[cle].filter((v) => v !== valeur) : [...filtres[cle], valeur] });

  const nomDomaine = (slug: string) => domaines.find((d) => d.slug === slug)?.nom ?? slug;
  const nbReglages = filtres.niveau.length + filtres.duree.length + (filtres.techno ? 1 : 0);
  // Les autres filtres se retirent sur leur propre bouton.
  const puces = [
    ...(filtres.q ? [{ libelle: `« ${filtres.q} »`, retirer: () => changer({ q: "" }) }] : []),
    ...filtres.domaine.map((slug) => ({ libelle: nomDomaine(slug), retirer: () => basculer("domaine", slug) })),
    ...(filtres.techno ? [{ libelle: filtres.techno, retirer: () => changer({ techno: "" }) }] : []),
  ];

  return (
    <>
      <TitrePage titre={filtres.domaine.length === 1 ? nomDomaine(filtres.domaine[0]) : "Tous les sujets"} />
      <div role="group" aria-label="Filtres" className="flex flex-col gap-3">
        <div className="pleine-largeur flex gap-2 overflow-x-auto py-1 [scrollbar-width:none] lg:hidden plie:flex">
          {domaines.map(({ nom, slug }) => (
            <Bascule key={slug} actif={filtres.domaine.includes(slug)} domaine={slug} onClick={() => basculer("domaine", slug)}>
              {nom}
            </Bascule>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3 sm:hidden">
          <button
            type="button"
            aria-expanded={ouvert}
            aria-controls="reglages"
            onClick={() => setOuvert((o) => !o)}
            className="flex h-11 items-center gap-2 rounded-full bg-voile px-4 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <SlidersHorizontal aria-hidden="true" className="size-4.5" />
            {ouvert ? "Masquer les filtres" : "Filtres"}
            {nbReglages > 0 && <span className="rounded-full bg-encre px-2 text-xs leading-5 text-background">{nbReglages}</span>}
          </button>
        </div>
        <div id="reglages" className={cn("flex-wrap items-center gap-2 sm:flex", ouvert ? "flex" : "hidden")}>
          {NIVEAUX.map(({ valeur, libelle }) => (
            <Bascule key={valeur} actif={filtres.niveau.includes(valeur)} onClick={() => basculer("niveau", valeur)}>
              {libelle}
            </Bascule>
          ))}
          <span aria-hidden="true" className="mx-1 h-6 w-px bg-border max-sm:hidden" />
          {DUREES.map(({ valeur, libelle }) => (
            <Bascule key={valeur} actif={filtres.duree.includes(valeur)} onClick={() => basculer("duree", valeur)}>
              {libelle}
            </Bascule>
          ))}
          <form
            className="max-sm:w-full"
            onSubmit={(e) => {
              e.preventDefault();
              changer({ techno: String(new FormData(e.currentTarget).get("techno")).trim() });
            }}
          >
            {/* La clé recrée le champ quand le filtre change ailleurs (croix, bouton « Réinitialiser », retour). */}
            <input
              key={actuels.techno}
              name="techno"
              defaultValue={actuels.techno}
              aria-label="Technologie"
              placeholder="Technologie : Python, Flutter…"
              maxLength={80}
              enterKeyHint="search"
              className={cn(champ, "w-full sm:w-68")}
            />
          </form>
          <select aria-label="Trier" value={filtres.tri} onChange={(e) => changer({ tri: e.target.value })} className={cn(champ, "font-semibold max-sm:w-full")}>
            {TRIS.map(({ valeur, libelle }) => (
              <option key={valeur} value={valeur}>
                {libelle}
              </option>
            ))}
          </select>
        </div>
        {(puces.length > 0 || nbReglages > 0) && (
          <div className="flex flex-wrap items-center gap-2">
            {puces.map(({ libelle, retirer }) => (
              <span key={libelle} className="flex items-center gap-1 rounded-full bg-soleil-pale py-0.5 pr-0.5 pl-3.5 text-[15px] font-semibold">
                {libelle}
                <button
                  type="button"
                  onClick={retirer}
                  aria-label={`Retirer le filtre ${libelle}`}
                  className="flex size-8 items-center justify-center rounded-full outline-none hover:bg-soleil hover:text-nuit focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={() => changer({ q: "", domaine: [], niveau: [], duree: [], techno: "" })}
              className="min-h-9 rounded-md px-2 text-[15px] font-semibold underline underline-offset-4 outline-none hover:decoration-2 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              Réinitialiser
            </button>
          </div>
        )}
      </div>
      <div aria-busy={enCours} className="relative mt-5">
        {enCours && <LoaderCircle aria-label="Mise à jour" className="absolute top-0 right-0 size-6 animate-spin text-muted-foreground" />}
        <div className={cn("transition-opacity", enCours && "opacity-60")}>{children}</div>
      </div>
    </>
  );
}
