import Link from "next/link";

import { adresseCatalogue, type Filtres } from "@/lib/catalogue/filtres";
import { cn } from "@/lib/utils";

const bouton = "flex h-11 min-w-11 items-center justify-center rounded-lg px-3 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

export function Pagination({ filtres, page, nbPages }: { filtres: Filtres; page: number; nbPages: number }) {
  if (nbPages <= 1) return null;
  const lien = (cible: number) => adresseCatalogue({ ...filtres, page: cible });
  // La première, la dernière et les voisines de la page ouverte.
  const visibles = Array.from({ length: nbPages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === nbPages || Math.abs(n - page) <= 1,
  );
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
      {page > 1 && (
        <Link href={lien(page - 1)} className={cn(bouton, "text-sarcelle-texte hover:underline")}>
          Précédent
        </Link>
      )}
      {visibles.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - visibles[i - 1] > 1 && <span aria-hidden="true">…</span>}
          <Link
            href={lien(n)}
            aria-label={`Page ${n}`}
            aria-current={n === page ? "page" : undefined}
            className={cn(bouton, n === page ? "bg-marine text-white" : "border bg-white hover:bg-muted")}
          >
            {n}
          </Link>
        </span>
      ))}
      {page < nbPages && (
        <Link href={lien(page + 1)} className={cn(bouton, "text-sarcelle-texte hover:underline")}>
          Suivant
        </Link>
      )}
    </nav>
  );
}
