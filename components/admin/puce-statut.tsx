import { STATUTS, type Statut } from "@/lib/queries/admin";
import { cn } from "@/lib/utils";

const COULEURS = {
  neutre: "bg-secondary text-encre-clair",
  positif: "bg-foret-pale text-foret-texte",
  negatif: "bg-laterite-pale text-laterite-texte",
};
export type Ton = keyof typeof COULEURS;

export function Puce({ ton, children }: { ton: Ton; children: React.ReactNode }) {
  return <span className={cn("w-fit rounded-full px-2.5 py-0.5 text-xs font-bold", COULEURS[ton])}>{children}</span>;
}

const TONS: Record<Statut, Ton> = { brouillon: "neutre", publie: "positif", depublie: "negatif" };

export function PuceStatut({ statut }: { statut: Statut }) {
  return <Puce ton={TONS[statut]}>{STATUTS.find(({ valeur }) => valeur === statut)?.libelle}</Puce>;
}
