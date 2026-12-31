import Link from "next/link";

import { cn } from "@/lib/utils";

const bouton = "flex h-11 min-w-11 items-center justify-center rounded-lg px-3 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

/** `lien` donne l'adresse d'une page à partir de son numéro. */
export function Pagination({ lien, page, nbPages }: { lien: (page: number) => string; page: number; nbPages: number }) {
  if (nbPages <= 1) return null;
  // La première, la dernière et les voisines de la page ouverte.
  const visibles = Array.from({ length: nbPages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === nbPages || Math.abs(n - page) <= 1,
  );
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
      {page > 1 && (
        <Link href={lien(page - 1)} className={cn(bouton, "underline underline-offset-4 hover:decoration-2")}>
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
            className={cn(bouton, n === page ? "bg-encre text-background" : "bg-voile hover:bg-secondary")}
          >
            {n}
          </Link>
        </span>
      ))}
      {page < nbPages && (
        <Link href={lien(page + 1)} className={cn(bouton, "underline underline-offset-4 hover:decoration-2")}>
          Suivant
        </Link>
      )}
    </nav>
  );
}
