import Link from "next/link";

import { cn } from "@/lib/utils";

/** Filtres portés par l'URL, avec le nombre d'éléments quand il est connu. */
export function Onglets({ titre, onglets }: { titre: string; onglets: { href: string; libelle: string; nb?: number; actif: boolean }[] }) {
  return (
    <nav aria-label={titre} className="mb-4 flex flex-wrap gap-2">
      {onglets.map(({ href, libelle, nb, actif }) => (
        <Link
          key={href}
          href={href}
          aria-current={actif ? "page" : undefined}
          className={cn(
            "rounded-full border px-3.5 py-2 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            actif ? "border-encre bg-encre text-background" : "bg-background text-encre-clair hover:bg-muted",
          )}
        >
          {libelle}
          {nb !== undefined && ` (${nb})`}
        </Link>
      ))}
    </nav>
  );
}
