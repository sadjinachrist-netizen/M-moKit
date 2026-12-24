import { NIVEAUX, type Niveau } from "@/lib/catalogue/filtres";
import { cn } from "@/lib/utils";

const COULEURS: Record<string, string> = {
  "intelligence-artificielle": "bg-[#e8f0fb] text-[#1d4e89]",
  "developpement-applications": "bg-ambre-pale text-[#8a5a00]",
  cybersecurite: "bg-brique-pale text-[#9a3a23]",
  reseaux: "bg-sarcelle-pale text-sarcelle-texte",
  "genie-logiciel": "bg-[#eceaf8] text-[#4b3f9a]",
  "big-data": "bg-secondary text-marine",
};

export function PuceDomaine({ nom, slug, className }: { nom: string; slug: string; className?: string }) {
  return (
    <span className={cn("w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold", COULEURS[slug] ?? COULEURS["big-data"], className)}>
      {nom}
    </span>
  );
}

export function Technologie({ children }: { children: string }) {
  return <span className="rounded-md bg-sarcelle-pale px-2 py-0.5 text-xs font-semibold text-sarcelle-texte">{children}</span>;
}

export function Repere({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("rounded-md bg-fond px-2.5 py-0.5 text-xs font-semibold text-slate-700", className)}>{children}</span>;
}

export const libelleNiveau = (niveau: Niveau) => NIVEAUX.find((n) => n.valeur === niveau)?.libelle ?? niveau;
