import { NIVEAUX, type Niveau } from "@/lib/catalogue/filtres";

export const libelleNiveau = (niveau: Niveau) => NIVEAUX.find((n) => n.valeur === niveau)?.libelle ?? niveau;

/** Page ou rubrique sans contenu : dit quoi faire. */
export function Vide({ titre, children, action }: { titre?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl bg-voile px-6 py-10 text-center">
      {titre && <h2 className="text-xl font-bold">{titre}</h2>}
      <p className="max-w-md text-muted-foreground">{children}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
