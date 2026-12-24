"use client";

import { LoaderCircle, Search, SlidersHorizontal, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useOptimistic, useState, useTransition, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adresseCatalogue, DUREES, lireFiltres, NIVEAUX, TRIS, type Filtres } from "@/lib/catalogue/filtres";
import type { DomaineCompte } from "@/lib/queries/catalogue";
import { cn } from "@/lib/utils";

type Liste = "domaine" | "niveau" | "duree";

const titreGroupe = "mb-2.5 text-[13px] font-bold tracking-wide text-muted-foreground uppercase";
const caseACocher = "size-4.5 shrink-0 accent-marine";

/**
 * Champ de recherche : garde ce qui est tapé pendant le chargement, et ne se remplace que si
 * l'adresse change autrement (puce retirée, bouton « Réinitialiser », retour du navigateur).
 */
function ChampRecherche({
  valeur,
  onValider,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "value"> & { valeur: string; onValider: (texte: string) => void }) {
  const [texte, setTexte] = useState(valeur);
  const [vue, setVue] = useState(valeur);
  const [envoye, setEnvoye] = useState(valeur);
  if (vue !== valeur) {
    setVue(valeur);
    if (valeur !== envoye) {
      setTexte(valeur);
      setEnvoye(valeur);
    }
  }
  return (
    <form
      role="search"
      className="contents"
      onSubmit={(e) => {
        e.preventDefault();
        const propre = texte.trim();
        setEnvoye(propre);
        onValider(propre);
      }}
    >
      <Input value={texte} onChange={(e) => setTexte(e.target.value)} maxLength={80} enterKeyHint="search" {...props} />
    </form>
  );
}

export function FiltresCatalogue({ domaines, children }: { domaines: DomaineCompte[]; children: ReactNode }) {
  const router = useRouter();
  const parametres = useSearchParams();
  const [enCours, demarrer] = useTransition();
  const [ouvert, setOuvert] = useState(false);
  const actuels = lireFiltres(Object.fromEntries([...new Set(parametres.keys())].map((cle) => [cle, parametres.getAll(cle)])));
  // Une case cochée réagit tout de suite, sans attendre la réponse du serveur.
  const [filtres, setFiltres] = useOptimistic(actuels);

  const changer = (modification: Partial<Filtres>) =>
    demarrer(() => {
      const suivants = { ...filtres, page: 1, ...modification };
      setFiltres(suivants);
      router.push(adresseCatalogue(suivants), { scroll: false });
    });
  const basculer = (cle: Liste, valeur: string) =>
    changer({ [cle]: filtres[cle].includes(valeur) ? filtres[cle].filter((v) => v !== valeur) : [...filtres[cle], valeur] });

  const puces: { cle: string; libelle: string; retirer: () => void }[] = [
    ...(filtres.q ? [{ cle: "q", libelle: `« ${filtres.q} »`, retirer: () => changer({ q: "" }) }] : []),
    ...(["domaine", "niveau", "duree"] as const).flatMap((cle) =>
      filtres[cle].map((valeur) => ({
        cle: `${cle}-${valeur}`,
        libelle:
          (cle === "domaine"
            ? domaines.find((d) => d.slug === valeur)?.nom
            : (cle === "niveau" ? NIVEAUX : DUREES).find((o) => o.valeur === valeur)?.libelle) ?? valeur,
        retirer: () => basculer(cle, valeur),
      })),
    ),
    ...(filtres.techno ? [{ cle: "techno", libelle: filtres.techno, retirer: () => changer({ techno: "" }) }] : []),
  ];
  const nbFiltres = puces.length - (filtres.q ? 1 : 0);

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <Button
        type="button"
        variant="outline"
        className="h-12 border-input bg-white text-base font-semibold lg:hidden"
        aria-expanded={ouvert}
        aria-controls="filtres"
        onClick={() => setOuvert((o) => !o)}
      >
        <SlidersHorizontal aria-hidden="true" />
        {ouvert ? "Masquer les filtres" : "Filtres"}
        {nbFiltres > 0 && <span className="rounded-full bg-marine px-2 py-0.5 text-xs text-white">{nbFiltres}</span>}
      </Button>

      <aside
        id="filtres"
        aria-label="Filtres"
        className={cn("flex-col gap-6 rounded-xl border bg-white p-5 lg:flex lg:w-64 lg:shrink-0", ouvert ? "flex" : "hidden")}
      >
        <div className="flex items-baseline justify-between">
          <h2 className="text-[17px] font-bold">Filtres</h2>
          <button
            type="button"
            disabled={puces.length === 0}
            onClick={() => changer({ q: "", domaine: [], niveau: [], duree: [], techno: "" })}
            className="text-sm font-semibold text-sarcelle-texte underline-offset-4 enabled:hover:underline disabled:text-muted-foreground"
          >
            Réinitialiser
          </button>
        </div>

        <fieldset>
          <legend className={titreGroupe}>Domaine</legend>
          <div className="flex flex-col">
            {domaines.map(({ nom, slug, nb }) => (
              <label key={slug} className="flex min-h-9 cursor-pointer items-center gap-2.5 text-[15px]">
                <input
                  type="checkbox"
                  className={caseACocher}
                  checked={filtres.domaine.includes(slug)}
                  onChange={() => basculer("domaine", slug)}
                />
                <span className="flex-1">{nom}</span>
                <span className="text-[13px] text-muted-foreground">
                  {nb}
                  <span className="sr-only"> {nb > 1 ? "thèmes" : "thème"}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={titreGroupe}>Niveau</legend>
          <div className="flex flex-wrap gap-2">
            {NIVEAUX.map(({ valeur, libelle }) => (
              <button
                key={valeur}
                type="button"
                aria-pressed={filtres.niveau.includes(valeur)}
                onClick={() => basculer("niveau", valeur)}
                className="h-9 rounded-full border border-input bg-white px-3.5 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-marine aria-pressed:bg-marine aria-pressed:text-white"
              >
                {libelle}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={titreGroupe}>Durée</legend>
          {DUREES.map(({ valeur, libelle }) => (
            <label key={valeur} className="flex min-h-9 cursor-pointer items-center gap-2.5 text-[15px]">
              <input
                type="checkbox"
                className={caseACocher}
                checked={filtres.duree.includes(valeur)}
                onChange={() => basculer("duree", valeur)}
              />
              {libelle}
            </label>
          ))}
        </fieldset>

        <div>
          <label htmlFor="techno" className={cn(titreGroupe, "block")}>
            Technologie
          </label>
          <ChampRecherche
            id="techno"
            placeholder="Python, Flutter…"
            className="h-11 bg-white px-3 md:text-[15px]"
            valeur={actuels.techno}
            onValider={(techno) => changer({ techno })}
          />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-5">
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-0 flex-[1_1_16rem]">
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" />
            <ChampRecherche
              type="search"
              aria-label="Rechercher un thème"
              placeholder="Rechercher un thème, une technologie…"
              className="h-12 bg-white pr-3 pl-11 md:text-base"
              valeur={actuels.q}
              onValider={(q) => changer({ q })}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Trier
            <select
              value={filtres.tri}
              onChange={(e) => changer({ tri: e.target.value })}
              className="h-12 rounded-lg border border-input bg-white px-3 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {TRIS.map(({ valeur, libelle }) => (
                <option key={valeur} value={valeur}>
                  {libelle}
                </option>
              ))}
            </select>
          </label>
        </div>

        {(puces.length > 0 || enCours) && (
          <div className="flex min-h-8 flex-wrap items-center gap-2">
            {puces.map(({ cle, libelle, retirer }) => (
              <span key={cle} className="flex items-center gap-1 rounded-full bg-marine py-0.5 pr-0.5 pl-3 text-[13px] font-semibold text-white">
                {libelle}
                <button
                  type="button"
                  onClick={retirer}
                  aria-label={`Retirer le filtre ${libelle}`}
                  className="flex size-7 items-center justify-center rounded-full outline-none hover:bg-marine-clair focus-visible:ring-3 focus-visible:ring-ring"
                >
                  <X aria-hidden="true" className="size-3.5" />
                </button>
              </span>
            ))}
            {enCours && <LoaderCircle aria-label="Mise à jour" className="size-5 animate-spin text-muted-foreground" />}
          </div>
        )}

        <div aria-busy={enCours} className={cn("transition-opacity", enCours && "opacity-60")}>
          {children}
        </div>
      </div>
    </div>
  );
}
