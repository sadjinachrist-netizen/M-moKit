"use client";

import { Download, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { Alerte } from "./formulaire";

/**
 * Lien vers la route de téléchargement. Le fichier s'enregistre sans quitter la page : on ignore les clics
 * suivants pendant quelques secondes (chacun compterait dans le quota), puis on actualise les compteurs.
 */
export function LienTelechargement({
  id,
  titre,
  discret,
  children = "Télécharger",
}: {
  id: string;
  titre: string;
  discret?: boolean;
  children?: ReactNode;
}) {
  const router = useRouter();
  const [enCours, setEnCours] = useState(false);
  const Icone = enCours ? LoaderCircle : Download;
  return (
    // Balise <a> et non <Link> : un préchargement consommerait le quota.
    <a
      href={`/api/documents/${id}/telecharger`}
      aria-label={`${children} : ${titre}`}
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
        buttonVariants({ variant: discret ? "outline" : "default" }),
        "ml-auto h-11 gap-2 px-4 text-[15px]",
        discret ? "bg-white font-semibold" : "font-bold",
        enCours && "opacity-60",
      )}
    >
      <Icone aria-hidden="true" className={cn(enCours && "animate-spin")} />
      {children}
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
