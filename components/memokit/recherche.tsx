"use client";

import { LoaderCircle, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useEffectEvent, useRef, useTransition } from "react";

import { adresseCatalogue, filtresDeLAdresse } from "@/lib/catalogue/filtres";

/** À part, sous <Suspense> : l'adresse n'est connue qu'à la requête, et le champ, lui, ne doit jamais être remplacé. */
function SuivreAdresse({ suivre }: { suivre: (q: string) => void }) {
  const parametres = useSearchParams();
  const q = usePathname() === "/catalogue" ? (parametres.get("q") ?? "") : "";
  const surChangement = useEffectEvent(suivre);
  useEffect(() => surChangement(q), [q]);
  return null;
}

/** Recherche de la barre du haut. Sur le catalogue, elle s'ajoute aux filtres déjà choisis. */
export function Recherche() {
  const router = useRouter();
  const champ = useRef<HTMLInputElement>(null);
  const envoye = useRef("");
  const [enCours, demarrer] = useTransition();
  // La recherche de l'adresse revient dans le champ, sauf si c'est celle qu'on vient d'envoyer : on peut déjà taper la suite.
  const suivre = (q: string) => {
    if (q === envoye.current) return;
    envoye.current = q;
    champ.current!.value = q;
  };
  const Icone = enCours ? LoaderCircle : Search;
  return (
    <form
      role="search"
      action="/catalogue"
      className="relative min-w-0 flex-1 sm:max-w-120"
      onSubmit={(e) => {
        e.preventDefault();
        const q = champ.current!.value.trim();
        const filtres = window.location.pathname === "/catalogue" ? filtresDeLAdresse(new URLSearchParams(window.location.search)) : {};
        envoye.current = q;
        demarrer(() => router.push(adresseCatalogue({ ...filtres, q, page: 1 })));
      }}
    >
      <Suspense>
        <SuivreAdresse suivre={suivre} />
      </Suspense>
      <Icone
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 left-3 size-5 sm:left-3.5 -translate-y-1/2 text-muted-foreground ${enCours ? "animate-spin" : ""}`}
      />
      <input
        ref={champ}
        name="q"
        type="search"
        aria-label="Chercher un sujet"
        placeholder="Chercher un sujet"
        maxLength={80}
        enterKeyHint="search"
        className="h-11.5 w-full rounded-xl bg-voile pr-2 pl-10.5 sm:pl-11 text-base outline-none placeholder:text-muted-foreground max-sm:[&::-webkit-search-cancel-button]:hidden focus-visible:ring-2 focus-visible:ring-encre"
      />
    </form>
  );
}
