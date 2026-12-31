"use client";

import { Download, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { Alerte } from "./formulaire";

/**
 * Lien vers la route de téléchargement. Le fichier s'enregistre sans quitter la page : on ignore les clics
 * suivants pendant quelques secondes (chacun compterait dans le quota), puis on actualise les compteurs.
 */
export function LienTelechargement({
  id,
  titre,
  action = "Télécharger",
}: {
  id: string;
  titre: string;
  action?: string;
}) {
  const router = useRouter();
  const [enCours, setEnCours] = useState(false);
  const Icone = enCours ? LoaderCircle : Download;
  return (
    // Balise <a> et non <Link> : un préchargement consommerait le quota.
    <a
      href={`/api/documents/${id}/telecharger`}
      aria-label={`${action} : ${titre}`}
      title={action}
      aria-disabled={enCours || undefined}
      onClick={(evenement) => {
        if (enCours) return evenement.preventDefault();
        setEnCours(true);
        setTimeout(() => {
          setEnCours(false);
          router.refresh();
        }, 3000);
      }}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full bg-voile outline-none hover:bg-soleil hover:text-nuit focus-visible:ring-3 focus-visible:ring-ring/50",
        enCours && "opacity-60",
      )}
    >
      <Icone aria-hidden="true" className={cn("size-5", enCours && "animate-spin")} />
    </a>
  );
}

/** Explique un refus et s'amène à l'écran : la fiche arrive par morceaux, l'ancre de l'adresse ne suffit pas toujours. */
export function RefusTelechargement({ children }: { children: string }) {
  const boite = useRef<HTMLDivElement>(null);
  useEffect(() => boite.current?.scrollIntoView({ block: "center" }), []);
  return (
    <div ref={boite}>
      <Alerte>{children}</Alerte>
    </div>
  );
}
