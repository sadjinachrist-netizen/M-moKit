import type { Metadata } from "next";
import { Plus } from "lucide-react";
import Link from "next/link";

import { PuceStatut } from "@/components/admin/puce-statut";
import { Pagination } from "@/components/memokit/pagination";
import { TitrePage } from "@/components/memokit/titre-page";
import { buttonVariants } from "@/components/ui/button";
import { adminCourant } from "@/lib/auth/utilisateur";
import { formaterJour, pluriel } from "@/lib/catalogue/textes";
import { lireThemesAdmin, STATUTS } from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Thèmes" };

const PAR_PAGE = 12;
const adresse = (statut: string | undefined, page = 1) => {
  const recherche = new URLSearchParams({ ...(statut && { statut }), ...(page > 1 && { page: String(page) }) }).toString();
  return `/admin/themes${recherche && `?${recherche}`}`;
};

export default async function PageThemes({ searchParams }: PageProps<"/admin/themes">) {
  const [{ statut, page: demandee }] = await Promise.all([searchParams, adminCourant()]);
  const tous = await lireThemesAdmin(await createClient());
  const choisi = STATUTS.find(({ valeur }) => valeur === statut)?.valeur;
  const retenus = choisi ? tous.filter((theme) => theme.statut === choisi) : tous;
  const nbPages = Math.max(1, Math.ceil(retenus.length / PAR_PAGE));
  const page = Math.min(nbPages, Math.max(1, Math.trunc(Number(demandee)) || 1));
  const themes = retenus.slice((page - 1) * PAR_PAGE, page * PAR_PAGE);
  const maintenant = new Date();
  const onglets = [
    { href: adresse(undefined), libelle: "Tous", nb: tous.length, actif: !choisi },
    ...STATUTS.map(({ valeur, pluriel: libelle }) => ({
      href: adresse(valeur),
      libelle,
      nb: tous.filter((theme) => theme.statut === valeur).length,
      actif: valeur === choisi,
    })),
  ];
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        <TitrePage titre="Thèmes">Rédige un brouillon, ajoute ses PDF, puis publie-le.</TitrePage>
        <Link href="/admin/themes/nouveau" className={cn(buttonVariants(), "mb-6 h-11 gap-2 px-4 text-base font-bold")}>
          <Plus aria-hidden="true" />
          Nouveau thème
        </Link>
      </div>
      <nav aria-label="Filtrer par statut" className="mb-4 flex flex-wrap gap-2">
        {onglets.map(({ href, libelle, nb, actif }) => (
          <Link
            key={href}
            href={href}
            aria-current={actif ? "page" : undefined}
            className={cn(
              "rounded-full border px-3.5 py-2 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              actif ? "border-marine bg-marine text-white" : "bg-white text-slate-700 hover:bg-muted",
            )}
          >
            {libelle} ({nb})
          </Link>
        ))}
      </nav>
      {themes.length > 0 ? (
        <ul className="divide-y rounded-xl border bg-white">
          {themes.map(({ id, titre, statut, modifie_le, domaine, approches, documents }) => (
            <li key={id}>
              <Link
                href={`/admin/themes/${id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 outline-none hover:bg-fond focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
              >
                <span className="min-w-0 flex-[1_1_18rem]">
                  <span className="block font-bold">{titre}</span>
                  <span className="text-sm text-muted-foreground">
                    {domaine.nom} · {pluriel(approches.length, "approche")} · {documents.length} PDF sur 4
                  </span>
                </span>
                <time dateTime={modifie_le} className="text-sm text-muted-foreground">
                  Modifié : {formaterJour(modifie_le, maintenant).replace(/^[AH]/, (c) => c.toLowerCase())}
                </time>
                <PuceStatut statut={statut} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-input px-6 py-14 text-center text-muted-foreground">Aucun thème ici.</p>
      )}
      <Pagination lien={(n) => adresse(choisi, n)} page={page} nbPages={nbPages} />
    </>
  );
}
