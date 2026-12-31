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

  const coeur = <Heart aria-hidden="true" className={cn("size-5", actif && (compact ? "fill-laterite text-laterite" : "fill-[#c93f22] text-[#c93f22]"))} />;
  return (
    <form action={basculer} className={className}>
      {compact ? (
        <Button
          type="submit"
          variant="ghost"
          size="icon"
          className="size-11 rounded-full text-muted-foreground"
          aria-label={actif ? `Retirer des favoris : ${theme.titre}` : `Ajouter aux favoris : ${theme.titre}`}
        >
          {coeur}
        </Button>
      ) : (
        <Button type="submit" variant="outline" className="h-12 gap-2 rounded-xl border-white bg-white px-5 text-base font-semibold text-nuit hover:bg-white/90 hover:text-nuit dark:border-white dark:bg-white dark:hover:bg-white/90">
          {coeur}
          {actif ? "Retirer des favoris" : "Ajouter aux favoris"}
        </Button>
      )}
      {erreur && (
        <p role="alert" className={cn("rounded-md bg-laterite-pale px-2 py-1 text-sm font-medium text-laterite-texte", compact ? "absolute right-0 z-10 w-44" : "mt-1.5")}>
          {erreur}
        </p>
      )}
    </form>
  );
}
