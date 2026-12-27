import type { Metadata } from "next";
import { Suspense } from "react";

import { GrilleAttente, GrilleThemes } from "@/components/memokit/carte-theme";
import { FiltresCatalogue } from "@/components/memokit/filtres-catalogue";
import { Pagination } from "@/components/memokit/pagination";
import { TitrePage } from "@/components/memokit/titre-page";
import { utilisateurCourant } from "@/lib/auth/utilisateur";
import { adresseCatalogue, lireFiltres } from "@/lib/catalogue/filtres";
import { pluriel } from "@/lib/catalogue/textes";
import { lireCatalogue, lireDomaines, THEMES_PAR_PAGE } from "@/lib/queries/catalogue";
import { lireIdsFavoris } from "@/lib/queries/espace";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Catalogue" };

type Parametres = Pick<PageProps<"/catalogue">, "searchParams">;

async function Resultats({ searchParams }: Parametres) {
  const filtres = lireFiltres(await searchParams);
  const [supabase, { id }] = await Promise.all([createClient(), utilisateurCourant()]);
  const [{ themes, total, page }, favoris] = await Promise.all([lireCatalogue(supabase, filtres), lireIdsFavoris(supabase, id)]);
  return (
    <section aria-label="Résultats" className="flex flex-col gap-5">
      <p role="status" className="text-[15px] text-muted-foreground">
        <strong className="text-foreground">{pluriel(total, "thème")}</strong> {total > 1 ? "correspondent" : "correspond"}
      </p>
      {themes.length > 0 ? (
        <GrilleThemes themes={themes} favoris={favoris} />
      ) : (
        <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-input px-6 py-14 text-center">
          <h2 className="text-lg font-bold">Aucun thème trouvé</h2>
          <p className="max-w-md text-muted-foreground">Essaie avec moins de mots, ou retire un filtre.</p>
        </div>
      )}
      <Pagination lien={(n) => adresseCatalogue({ ...filtres, page: n })} page={page} nbPages={Math.ceil(total / THEMES_PAR_PAGE)} />
    </section>
  );
}

async function Catalogue({ searchParams }: Parametres) {
  await utilisateurCourant();
  const domaines = await lireDomaines(await createClient());
  return (
    <FiltresCatalogue domaines={domaines}>
      <Suspense fallback={<GrilleAttente />}>
        <Resultats searchParams={searchParams} />
      </Suspense>
    </FiltresCatalogue>
  );
}

export default function PageCatalogue({ searchParams }: PageProps<"/catalogue">) {
  return (
    <>
      <TitrePage titre="Catalogue des thèmes">Filtre, compare, puis ouvre une fiche.</TitrePage>
      <Suspense fallback={<GrilleAttente />}>
        <Catalogue searchParams={searchParams} />
      </Suspense>
    </>
  );
}
