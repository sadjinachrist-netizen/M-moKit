import { cn } from "@/lib/utils";

/** Ligne du menu de gauche : lien ou bouton. Menu replié, seule l'icône reste visible. */
export const ligneMenu = (actif = false) =>
  cn(
    "flex min-h-11 court:min-h-9 w-full items-center gap-3 rounded-[10px] px-3 text-left font-semibold text-encre-clair outline-none focus-visible:ring-3 focus-visible:ring-ring/50 plie:justify-center plie:px-0 [&>svg]:size-5 [&>svg]:shrink-0",
    actif ? "bg-soleil text-nuit" : "hover:bg-voile",
  );

export const TEXTE_MENU = "plie:sr-only";
