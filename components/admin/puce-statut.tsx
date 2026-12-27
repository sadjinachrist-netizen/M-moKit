import { STATUTS, type Statut } from "@/lib/queries/admin";
import { cn } from "@/lib/utils";

const COULEURS: Record<Statut, string> = {
  brouillon: "bg-secondary text-slate-700",
  publie: "bg-sarcelle-pale text-sarcelle-texte",
  depublie: "bg-brique-pale text-[#8e3520]",
};

export function PuceStatut({ statut }: { statut: Statut }) {
  return (
    <span className={cn("w-fit rounded-full px-2.5 py-0.5 text-xs font-bold", COULEURS[statut])}>
      {STATUTS.find(({ valeur }) => valeur === statut)?.libelle}
    </span>
  );
}
