"use client";

import { Heart } from "lucide-react";
import { useOptimistic, useState } from "react";

import { Button } from "@/components/ui/button";
import { definirFavori } from "@/lib/actions/espace";
import { cn } from "@/lib/utils";

type Props = { theme: { id: string; titre: string }; favori: boolean; compact?: boolean; className?: string };

/** Ajoute ou retire un favori. Le cœur change tout de suite, puis revient en arrière si l'enregistrement échoue. */
export function BoutonFavori({ theme, favori, compact, className }: Props) {
  const [actif, setActif] = useOptimistic(favori);
  const [erreur, setErreur] = useState<string>();

  async function basculer() {
    setActif(!actif);
    setErreur((await definirFavori(theme.id, !actif)).erreur);
  }

  const coeur = <Heart aria-hidden="true" className={cn("size-5", actif && "fill-ambre text-ambre")} />;
  return (
    <form action={basculer} className={className}>
      {compact ? (
        <Button
          type="submit"
          variant="ghost"
          size="icon"
          className="size-11 text-muted-foreground"
          aria-label={actif ? `Retirer des favoris : ${theme.titre}` : `Ajouter aux favoris : ${theme.titre}`}
        >
          {coeur}
        </Button>
      ) : (
        <Button type="submit" variant="outline" className="h-12 w-full gap-2 border-marine bg-white text-base font-bold">
          {coeur}
          {actif ? "Retirer des favoris" : "Ajouter aux favoris"}
        </Button>
      )}
      {erreur && (
        <p role="alert" className="mt-1.5 rounded-md bg-brique-pale px-2 py-1 text-sm font-medium text-[#8e3520]">
          {erreur}
        </p>
      )}
    </form>
  );
}
